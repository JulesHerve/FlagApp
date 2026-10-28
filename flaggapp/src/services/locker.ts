import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { decode as decodeJpeg } from 'jpeg-js';
import { Platform } from 'react-native';

import { SAMPLE_HEIGHT, SAMPLE_WIDTH, signatureFromPixels, type ColourSignature } from '@/lib/flagColours';
import type { Catch, DirectoryFlag } from '@/lib/locker';
import { makeSyncID } from '@/lib/records';
import { useAppStore } from '@/state/store';

import { checkAchievements } from './activity';
import { pushCatch } from './sync';

/**
 * Photos for the Shelf: taking or choosing one, reading its colours to suggest which flag it
 * shows, and keeping it in the app's documents. Photos never leave the device.
 */
const PHOTO_FOLDER = 'locker';
const PHOTO_WIDTH = 1200;

export type PhotoSource = 'camera' | 'library';

export class PermissionError extends Error {}

/** Opens the camera or photo library, cropped to a 3:2 flag. Resolves null if cancelled. */
export async function pickPhoto(source: PhotoSource): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [3, 2], quality: 0.8 };
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new PermissionError('Allow camera access for Niche Standard in Settings to take photos of flags.');
    const result = await ImagePicker.launchCameraAsync(options);
    return result.canceled ? null : result.assets[0]?.uri ?? null;
  }
  const result = await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : result.assets[0]?.uri ?? null;
}

/** A box in a photo, in pixels. */
export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/** A copy of part of a photo, e.g. the camera frame's viewfinder. */
export async function cropPhoto(uri: string, rect: CropRect): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.crop(rect);
  const image = await context.renderAsync();
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return result.uri;
}

/** 'data:image/jpeg;base64,…' or bare base64 → bytes. */
function base64Bytes(base64: string): Uint8Array {
  const data = base64.slice(base64.indexOf(',') + 1);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = data.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0, bits = 0, index = 0;
  for (const character of clean) {
    buffer = (buffer << 6) | alphabet.indexOf(character);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[index++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes.subarray(0, index);
}

/** The photo's colour signature, from a tiny copy of it. */
export async function photoSignature(uri: string): Promise<ColourSignature> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: SAMPLE_WIDTH, height: SAMPLE_HEIGHT });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 1 });
  if (!result.base64) throw new Error('Could not read the photo.');
  const decoded = decodeJpeg(base64Bytes(result.base64), { useTArray: true, formatAsRGBA: true });
  return signatureFromPixels(decoded.data, decoded.width, decoded.height);
}

/**
 * Keeps a copy of the photo for the locker. On phones it's a file in the app's documents,
 * stored as a path relative to them (the documents folder can move when the app updates);
 * on the web, a small data URI.
 */
async function storePhoto(uri: string, id: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: Platform.OS === 'web' ? 480 : PHOTO_WIDTH });
  const image = await context.renderAsync();
  if (Platform.OS === 'web') {
    const result = await image.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 0.7 });
    return `data:image/jpeg;base64,${result.base64}`;
  }
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const folder = new Directory(Paths.document, PHOTO_FOLDER);
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  const name = `${id}.jpg`;
  await new File(result.uri).copy(new File(folder, name));
  return `${PHOTO_FOLDER}/${name}`;
}

/** A displayable URI for a stored photo. */
export function photoURI(photo: string | null): string | null {
  if (!photo) return null;
  if (photo.startsWith('data:') || Platform.OS === 'web') return photo;
  return new File(Paths.document, photo).uri;
}

function deletePhoto(photo: string | null): void {
  if (!photo || photo.startsWith('data:') || Platform.OS === 'web') return;
  try {
    const file = new File(Paths.document, photo);
    if (file.exists) file.delete();
  } catch {
    // Already gone.
  }
}

/** "Lisbon, Portugal", if the player allows location; null otherwise. Never leaves the device. */
export async function currentPlace(): Promise<string | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return null;
    const position = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const [address] = await Location.reverseGeocodeAsync(position.coords);
    if (!address) return null;
    return [address.city ?? address.subregion ?? address.region, address.country].filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}

/** Saves a catch. Returns it, and whether the flag is new to the locker. */
export async function saveCatch(flag: DirectoryFlag, photo: string | null, place: string | null): Promise<{ item: Catch; isNew: boolean }> {
  const id = makeSyncID();
  const stored = photo ? await storePhoto(photo, id) : null;
  const { catches, addCatch } = useAppStore.getState();
  const isNew = !Object.values(catches).some((c) => c.asset === flag.a);
  const item: Catch = { id, asset: flag.a, packID: flag.p, regionID: flag.r, caughtAt: Date.now(), photo: stored, place };
  addCatch(item);
  pushCatch(id, item);
  checkAchievements();
  return { item, isNew };
}

export function deleteCatch(item: Catch): void {
  useAppStore.getState().deleteCatch(item.id);
  deletePhoto(item.photo);
  pushCatch(item.id, null);
}

