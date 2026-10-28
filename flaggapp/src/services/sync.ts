import {
  collection, deleteDoc, doc, getDocs, query, setDoc, where, writeBatch,
  type DocumentData, type DocumentReference, type Firestore,
} from 'firebase/firestore';
import { create } from 'zustand';

import { regionKey } from '@/data/regions';
import type { Catch } from '@/lib/locker';
import type { FavouriteRecord, QuizResult, ReviewRecord } from '@/lib/records';
import { useAppStore } from '@/state/store';

import { firebase } from './firebase';

/**
 * Keeps progress, favourites, quiz history and achievements in Firestore under the
 * signed-in user, so they follow the player across devices.
 *
 * Layout: users/{uid}/reviews|favorites|results|achievements|catches/{docID}, with times in seconds
 * since 1970. Data is merged on sign-in and when the app comes to the foreground, and each
 * change is pushed as it happens (Firestore queues writes while offline). See firestore.rules.
 */
export type SyncStatus =
  | { kind: 'signedOut' }
  | { kind: 'syncing' }
  | { kind: 'synced'; at: number }
  | { kind: 'failed'; message: string };

export const useSyncStatus = create<{ status: SyncStatus }>(() => ({ status: { kind: 'signedOut' } }));

const setStatus = (status: SyncStatus) => useSyncStatus.setState({ status });

let uid: string | null = null;
let isSyncing = false;

function userDocument(): { db: Firestore; user: DocumentReference } | null {
  const services = firebase();
  if (!services || !uid) return null;
  return { db: services.db, user: doc(services.db, 'users', uid) };
}

/** Firestore document IDs can't contain "/". */
export const docID = (key: string) => key.replace(/\//g, '|');

const seconds = (ms: number) => ms / 1000;
const ms = (value: unknown): number | null => (typeof value === 'number' ? value * 1000 : null);

// MARK: - Lifecycle

/** Call when the signed-in account changes (including at launch). */
export async function accountChanged(newUid: string | null): Promise<void> {
  if (newUid === uid && useSyncStatus.getState().status.kind !== 'signedOut') return;
  uid = newUid;
  if (!uid || !firebase()) {
    setStatus({ kind: 'signedOut' });
    return;
  }
  await syncNow();
}

/** Two-way merge of everything. Safe to call often. */
export async function syncNow(): Promise<void> {
  const target = userDocument();
  if (!target || !uid || isSyncing) return;
  isSyncing = true;
  setStatus({ kind: 'syncing' });
  try {
    await mergeReviews(target.db, target.user);
    await mergeFavourites(target.db, target.user, uid);
    await mergeResults(target.db, target.user);
    await mergeAchievements(target.db, target.user);
    await mergeCatches(target.db, target.user, uid);
    await setDoc(target.user, { updatedAt: seconds(Date.now()) }, { merge: true });
    setStatus({ kind: 'synced', at: Date.now() });
  } catch (error) {
    setStatus({ kind: 'failed', message: error instanceof Error ? error.message : String(error) });
  } finally {
    isSyncing = false;
  }
}

/** Deletes everything stored for the user. Call before deleting the account. */
export async function deleteRemoteData(accountUid: string): Promise<void> {
  const services = firebase();
  if (!services) return;
  const user = doc(services.db, 'users', accountUid);
  const writes: Write[] = [];
  for (const name of ['reviews', 'favorites', 'results', 'achievements', 'catches']) {
    const snapshot = await getDocs(collection(user, name));
    snapshot.docs.forEach((document) => writes.push({ kind: 'delete', ref: document.ref }));
  }
  writes.push({ kind: 'delete', ref: user });
  await commit(services.db, writes);
  const { favouritesBase, catchesBase, merge } = useAppStore.getState();
  const rest = { ...favouritesBase };
  delete rest[accountUid];
  const restCatches = { ...catchesBase };
  delete restCatches[accountUid];
  merge({ favouritesBase: rest, catchesBase: restCatches });
}

// MARK: - Pushing local changes

export function pushReview(record: ReviewRecord): void {
  const target = userDocument();
  if (!target) return;
  void setDoc(doc(target.user, 'reviews', docID(regionKey(record.packID, record.regionID))), reviewData(record)).catch(() => {});
}

export function pushFavourite(packID: string, regionID: string, isFavourite: boolean): void {
  const target = userDocument();
  if (!target || !uid) return;
  const key = regionKey(packID, regionID);
  const ref = doc(target.user, 'favorites', docID(key));
  const base = new Set(useAppStore.getState().favouritesBase[uid] ?? []);
  if (isFavourite) {
    void setDoc(ref, { packID, regionID, createdAt: seconds(Date.now()) }).catch(() => {});
    base.add(key);
  } else {
    void deleteDoc(ref).catch(() => {});
    base.delete(key);
  }
  setFavouritesBase(uid, base);
}

export function pushReset(packID: string): void {
  const target = userDocument();
  if (!target) return;
  void (async () => {
    const snapshot = await getDocs(query(collection(target.user, 'reviews'), where('packID', '==', packID)));
    await commit(target.db, snapshot.docs.map((document) => ({ kind: 'delete', ref: document.ref })));
  })().catch(() => {});
}

export function pushResult(result: QuizResult): void {
  const target = userDocument();
  if (!target) return;
  void setDoc(doc(target.user, 'results', result.syncID), resultData(result)).catch(() => {});
}

export function pushAchievement(id: string, unlockedAt: number): void {
  const target = userDocument();
  if (!target) return;
  void setDoc(doc(target.user, 'achievements', id), { unlockedAt: seconds(unlockedAt) }).catch(() => {});
}

/** A new catch, or null to delete one. The photo and place stay on this device. */
export function pushCatch(id: string, item: Catch | null): void {
  const target = userDocument();
  if (!target || !uid) return;
  const ref = doc(target.user, 'catches', id);
  const base = new Set(useAppStore.getState().catchesBase[uid] ?? []);
  if (item) {
    void setDoc(ref, catchData(item)).catch(() => {});
    base.add(id);
  } else {
    void deleteDoc(ref).catch(() => {});
    base.delete(id);
  }
  const { catchesBase, merge } = useAppStore.getState();
  merge({ catchesBase: { ...catchesBase, [uid]: [...base] } });
}

// MARK: - Merging

async function mergeReviews(db: Firestore, user: DocumentReference): Promise<void> {
  const reviewsRef = collection(user, 'reviews');
  const remote = new Map<string, ReviewRecord>();
  for (const document of (await getDocs(reviewsRef)).docs) {
    const record = reviewFromData(document.data());
    if (record) remote.set(document.id, record);
  }
  const local = new Map<string, ReviewRecord>();
  for (const record of Object.values(useAppStore.getState().reviews)) {
    local.set(docID(regionKey(record.packID, record.regionID)), record);
  }
  const time = (record?: ReviewRecord) => record?.lastReviewed ?? -1;

  const writes: Write[] = [];
  for (const [id, record] of local) {
    if (time(record) > time(remote.get(id))) writes.push({ kind: 'set', ref: doc(reviewsRef, id), data: reviewData(record) });
  }
  const updated = { ...useAppStore.getState().reviews };
  for (const [id, record] of remote) {
    if (time(record) > time(local.get(id))) updated[regionKey(record.packID, record.regionID)] = record;
  }
  useAppStore.getState().merge({ reviews: updated });
  await commit(db, writes);
}

/**
 * Three-way merge against the set seen at the last sync, so a favourite removed on one
 * device is removed everywhere instead of coming back.
 */
async function mergeFavourites(db: Firestore, user: DocumentReference, accountUid: string): Promise<void> {
  const favouritesRef = collection(user, 'favorites');
  const remote = new Map<string, FavouriteRecord>();
  for (const document of (await getDocs(favouritesRef)).docs) {
    const data = document.data();
    if (typeof data.packID === 'string' && typeof data.regionID === 'string') {
      remote.set(regionKey(data.packID, data.regionID), {
        packID: data.packID, regionID: data.regionID, createdAt: ms(data.createdAt) ?? Date.now(),
      });
    }
  }
  const { favourites, favouritesBase } = useAppStore.getState();
  const local = new Map(Object.entries(favourites));
  const base = new Set(favouritesBase[accountUid] ?? []);
  const merged: Record<string, FavouriteRecord> = {};
  const writes: Write[] = [];

  for (const key of new Set([...local.keys(), ...remote.keys()])) {
    const mine = local.get(key);
    const theirs = remote.get(key);
    if (mine && theirs) {
      merged[key] = mine;
    } else if (mine) {
      // On this device only: removed on another device, or added here since the last sync.
      if (!base.has(key)) {
        writes.push({ kind: 'set', ref: doc(favouritesRef, docID(key)),
          data: { packID: mine.packID, regionID: mine.regionID, createdAt: seconds(mine.createdAt) } });
        merged[key] = mine;
      }
    } else if (theirs) {
      // In the account only: removed here, or added on another device.
      if (base.has(key)) writes.push({ kind: 'delete', ref: doc(favouritesRef, docID(key)) });
      else merged[key] = theirs;
    }
  }
  useAppStore.getState().merge({ favourites: merged });
  await commit(db, writes);
  setFavouritesBase(accountUid, new Set(Object.keys(merged)));
}

async function mergeResults(db: Firestore, user: DocumentReference): Promise<void> {
  const resultsRef = collection(user, 'results');
  const remoteDocs = (await getDocs(resultsRef)).docs;
  const locals = useAppStore.getState().results;
  const localIDs = new Set(locals.map((result) => result.syncID));
  const remoteIDs = new Set(remoteDocs.map((document) => document.id));
  const added = remoteDocs
    .filter((document) => !localIDs.has(document.id))
    .flatMap((document) => resultFromData(document.data(), document.id) ?? []);
  if (added.length > 0) useAppStore.getState().merge({ results: [...useAppStore.getState().results, ...added] });
  await commit(db, locals
    .filter((result) => !remoteIDs.has(result.syncID))
    .map((result) => ({ kind: 'set' as const, ref: doc(resultsRef, result.syncID), data: resultData(result) })));
}

async function mergeAchievements(db: Firestore, user: DocumentReference): Promise<void> {
  const achievementsRef = collection(user, 'achievements');
  const remote = new Map<string, number>();
  for (const document of (await getDocs(achievementsRef)).docs) {
    const unlockedAt = ms(document.data().unlockedAt);
    if (unlockedAt != null) remote.set(document.id, unlockedAt);
  }
  const local = useAppStore.getState().achievements;
  const writes: Write[] = Object.entries(local)
    .filter(([id]) => !remote.has(id))
    .map(([id, unlockedAt]) => ({ kind: 'set', ref: doc(achievementsRef, id), data: { unlockedAt: seconds(unlockedAt) } }));
  const merged = { ...local };
  for (const [id, unlockedAt] of remote) if (merged[id] == null) merged[id] = unlockedAt;
  useAppStore.getState().merge({ achievements: merged });
  await commit(db, writes);
}

/** Three-way merge like favourites, so a catch deleted on one device is deleted everywhere. */
async function mergeCatches(db: Firestore, user: DocumentReference, accountUid: string): Promise<void> {
  const catchesRef = collection(user, 'catches');
  const remote = new Map<string, Catch>();
  for (const document of (await getDocs(catchesRef)).docs) {
    const item = catchFromData(document.data(), document.id);
    if (item) remote.set(document.id, item);
  }
  const { catches, catchesBase } = useAppStore.getState();
  const base = new Set(catchesBase[accountUid] ?? []);
  const merged: Record<string, Catch> = {};
  const writes: Write[] = [];
  for (const id of new Set([...Object.keys(catches), ...remote.keys()])) {
    const mine = catches[id];
    const theirs = remote.get(id);
    if (mine && theirs) merged[id] = mine;
    else if (mine && !base.has(id)) {
      writes.push({ kind: 'set', ref: doc(catchesRef, id), data: catchData(mine) });
      merged[id] = mine;
    } else if (theirs) {
      if (base.has(id)) writes.push({ kind: 'delete', ref: doc(catchesRef, id) });
      else merged[id] = theirs;
    }
  }
  useAppStore.getState().merge({ catches: merged, catchesBase: { ...useAppStore.getState().catchesBase, [accountUid]: Object.keys(merged) } });
  await commit(db, writes);
}

function setFavouritesBase(accountUid: string, keys: Set<string>): void {
  const { favouritesBase, merge } = useAppStore.getState();
  merge({ favouritesBase: { ...favouritesBase, [accountUid]: [...keys] } });
}

// MARK: - Writing

type Write = { kind: 'set'; ref: DocumentReference; data: DocumentData } | { kind: 'delete'; ref: DocumentReference };

/** Commits in batches (Firestore allows 500 writes per batch). */
async function commit(db: Firestore, writes: Write[]): Promise<void> {
  for (let start = 0; start < writes.length; start += 400) {
    const batch = writeBatch(db);
    for (const write of writes.slice(start, start + 400)) {
      if (write.kind === 'set') batch.set(write.ref, write.data);
      else batch.delete(write.ref);
    }
    await batch.commit();
  }
}

// MARK: - Encoding

export function reviewData(record: ReviewRecord): DocumentData {
  const data: DocumentData = {
    packID: record.packID,
    regionID: record.regionID,
    ease: record.ease,
    intervalDays: record.intervalDays,
    repetitions: record.repetitions,
    lapses: record.lapses,
    due: seconds(record.due),
    correct: record.correct,
    incorrect: record.incorrect,
  };
  if (record.lastReviewed != null) data.lastReviewed = seconds(record.lastReviewed);
  return data;
}

export function reviewFromData(data: DocumentData): ReviewRecord | null {
  const due = ms(data.due);
  if (typeof data.packID !== 'string' || typeof data.regionID !== 'string' || typeof data.ease !== 'number'
    || typeof data.intervalDays !== 'number' || due == null) return null;
  return {
    packID: data.packID,
    regionID: data.regionID,
    ease: data.ease,
    intervalDays: data.intervalDays,
    repetitions: typeof data.repetitions === 'number' ? data.repetitions : 0,
    lapses: typeof data.lapses === 'number' ? data.lapses : 0,
    due,
    lastReviewed: ms(data.lastReviewed),
    correct: typeof data.correct === 'number' ? data.correct : 0,
    incorrect: typeof data.incorrect === 'number' ? data.incorrect : 0,
  };
}

export function catchData(item: Catch): DocumentData {
  return { asset: item.asset, packID: item.packID, regionID: item.regionID, caughtAt: seconds(item.caughtAt) };
}

export function catchFromData(data: DocumentData, id: string): Catch | null {
  const caughtAt = ms(data.caughtAt);
  if (typeof data.asset !== 'string' || typeof data.packID !== 'string' || typeof data.regionID !== 'string' || caughtAt == null) return null;
  return { id, asset: data.asset, packID: data.packID, regionID: data.regionID, caughtAt, photo: null, place: null };
}

export function resultData(result: QuizResult): DocumentData {
  return {
    packID: result.packID,
    mode: result.mode,
    correct: result.correct,
    total: result.total,
    bestStreak: result.bestStreak,
    date: seconds(result.date),
    isDaily: result.isDaily,
    isSprint: result.isSprint,
  };
}

export function resultFromData(data: DocumentData, syncID: string): QuizResult | null {
  const date = ms(data.date);
  if (typeof data.packID !== 'string' || typeof data.mode !== 'string' || date == null) return null;
  const number = (value: unknown) => (typeof value === 'number' ? value : 0);
  return {
    syncID,
    packID: data.packID,
    mode: data.mode as QuizResult['mode'],
    correct: number(data.correct),
    total: number(data.total),
    bestStreak: number(data.bestStreak),
    date,
    isDaily: data.isDaily === true,
    isSprint: data.isSprint === true,
  };
}
