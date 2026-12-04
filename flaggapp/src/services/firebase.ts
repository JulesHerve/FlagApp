import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

/**
 * Firebase is optional: without the EXPO_PUBLIC_FIREBASE_* values (see .env.example) the
 * app runs as a guest and the Account tab explains how to turn sign-in on.
 */
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

/**
 * For development: the host of the Firebase emulators (Auth on 9099, Firestore on 8080), to
 * try sign-in and Friends without a real project. See .env.example.
 */
const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;

interface Services {
  app: FirebaseApp;
  auth: FirebaseAuth.Auth;
  db: Firestore;
}

let services: Services | null = null;

export function firebase(): Services | null {
  if (!isFirebaseConfigured) return null;
  if (services) return services;
  const existing = getApps()[0];
  const app = existing ?? initializeApp(config);
  let auth: FirebaseAuth.Auth;
  let db: Firestore;
  if (Platform.OS === 'web' || existing) {
    auth = FirebaseAuth.getAuth(app);
    db = getFirestore(app);
  } else {
    // getReactNativePersistence only exists in Firebase's React Native build, which Metro
    // picks on iOS and Android; it keeps the user signed in between launches.
    const { getReactNativePersistence } = FirebaseAuth as unknown as {
      getReactNativePersistence: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
    };
    auth = FirebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    // React Native has no WebChannel streaming; long polling keeps Firestore working.
    db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  }
  if (emulatorHost && !existing) {
    FirebaseAuth.connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
  }
  services = { app, auth, db };
  return services;
}
