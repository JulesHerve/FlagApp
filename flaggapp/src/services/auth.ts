import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  createUserWithEmailAndPassword, deleteUser, GoogleAuthProvider, OAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, revokeAccessToken, sendPasswordResetEmail, signInWithCredential,
  signInWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, type User,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { t } from '@/i18n';

import { useAppStore } from '@/state/store';

import { firebase, isFirebaseConfigured } from './firebase';
import { accountChanged, deleteRemoteData } from './sync';

export interface Account {
  uid: string;
  email: string | null;
  displayName: string | null;
  /** e.g. "password", "apple.com", "google.com" */
  providers: string[];
}

interface AuthState {
  isConfigured: boolean;
  account: Account | null;
  /** Whether Firebase has said who's signed in yet. At launch it asks its server first, which can be slow. */
  isKnown: boolean;
  isBusy: boolean;
  errorMessage: string | null;
}

export const useAuth = create<AuthState>(() => ({
  isConfigured: isFirebaseConfigured,
  account: null,
  isKnown: !isFirebaseConfigured,
  isBusy: false,
  errorMessage: null,
}));

export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const toAccount = (user: User): Account => ({
  uid: user.uid,
  email: user.email,
  displayName: user.displayName,
  providers: user.providerData.map((info) => info.providerId),
});

/**
 * Other services that keep data under the account (Friends) register here, so this file
 * doesn't import them: they're told about sign-ins and asked to clear up before a deletion.
 */
const accountHooks: { changed: (uid: string | null) => void; deleting: (uid: string) => Promise<void> }[] = [];
export const addAccountHooks = (hooks: (typeof accountHooks)[number]) => accountHooks.push(hooks);

/** Only once what's saved has loaded: a change before then would be saved over it. */
function rememberSignedIn(signedIn: boolean): void {
  if (useAppStore.getState().hasHydrated) useAppStore.setState({ signedIn });
  else {
    const stop = useAppStore.persist.onFinishHydration(() => {
      stop();
      rememberSignedIn(useAuth.getState().account != null);
    });
  }
}

/** Starts listening for sign-in changes. Call once at launch. */
export function startAuth(): () => void {
  const services = firebase();
  if (!services) return () => {};
  return onAuthStateChanged(services.auth, (user) => {
    useAuth.setState({ account: user ? toAccount(user) : null, isKnown: true });
    rememberSignedIn(user != null);
    void accountChanged(user?.uid ?? null);
    accountHooks.forEach((hooks) => hooks.changed(user?.uid ?? null));
  });
}

/**
 * Whether the app may open: everyone needs an account. Null until that's known. Someone who was
 * signed in last time gets in at once, so a slow connection never holds up the app. A build
 * without Firebase keys has no sign-in, so it opens for everyone.
 */
export function useSignedIn(): boolean | null {
  const { isConfigured, isKnown, account } = useAuth();
  const remembered = useAppStore((s) => s.signedIn);
  if (!isConfigured) return true;
  return isKnown ? account != null : remembered || null;
}

export const clearAuthError = () => useAuth.setState({ errorMessage: null });

type SignInMethod = 'email' | 'apple' | 'google';

/** Runs a sign-in step with a busy flag and a friendly error. */
async function run(task: () => Promise<void>, method: SignInMethod = 'email'): Promise<boolean> {
  if (!firebase()) {
    useAuth.setState({ errorMessage: t('Sign-in isn\'t set up yet. Add your Firebase keys to .env (see .env.example).') });
    return false;
  }
  useAuth.setState({ isBusy: true, errorMessage: null });
  try {
    await task();
    return true;
  } catch (error) {
    const message = friendlyMessage(error, method);
    if (message) useAuth.setState({ errorMessage: message });
    return false;
  } finally {
    useAuth.setState({ isBusy: false });
  }
}

/** null for cancellations, which need no message. */
function friendlyMessage(error: unknown, method: SignInMethod): string | null {
  const code = (error as { code?: string })?.code ?? '';
  // Firebase uses "invalid-credential" for a rejected Apple or Google sign-in too, which isn't
  // a wrong password: say which sign-in failed, and show the code so it can be traced.
  if (method !== 'email' && (code === 'auth/invalid-credential' || code === 'auth/invalid-id-token')) {
    return t('Sign in with {provider} didn\'t work ({code}). Try again, or use email instead.', { provider: method === 'apple' ? 'Apple' : 'Google', code });
  }
  switch (code) {
    case 'ERR_REQUEST_CANCELED':
    case 'SIGN_IN_CANCELLED':
      return null;
    case 'auth/invalid-email':
      return t('That email address doesn\'t look right.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t('Wrong email or password.');
    case 'auth/email-already-in-use':
      return t('An account with this email already exists. Sign in instead.');
    case 'auth/weak-password':
      return t('Choose a password of at least 6 characters.');
    case 'auth/network-request-failed':
      return t('No connection. Check your internet and try again.');
    case 'auth/requires-recent-login':
      return t('For your security, sign out and sign in again, then try once more.');
    case 'auth/operation-not-allowed':
      return t('This sign-in method is turned off in the Firebase console.');
    default:
      return error instanceof Error ? error.message : String(error);
  }
}

export const signInWithEmail = (email: string, password: string) =>
  run(async () => {
    await signInWithEmailAndPassword(firebase()!.auth, email.trim(), password);
  });

export const createAccount = (name: string, email: string, password: string) =>
  run(async () => {
    const { user } = await createUserWithEmailAndPassword(firebase()!.auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(user, { displayName: name.trim() });
      useAuth.setState({ account: toAccount(user) });
    }
  });

export const resetPassword = (email: string) =>
  run(async () => {
    await sendPasswordResetEmail(firebase()!.auth, email.trim());
  });

// MARK: - Apple

/** Off for builds signed with a free Apple account, which can't use Sign in with Apple (see .env.example). */
const appleSignInEnabled = process.env.EXPO_PUBLIC_APPLE_SIGN_IN !== 'off';

export async function isAppleSignInAvailable(): Promise<boolean> {
  return appleSignInEnabled && Platform.OS === 'ios' && (await AppleAuthentication.isAvailableAsync());
}

/** Signs in with Apple; returns Apple's one-time authorization code (for token revocation). */
async function appleCredential() {
  // Apple signs a hash of the nonce; Firebase checks it against the raw value.
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const apple = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    nonce: hashedNonce,
  });
  if (!apple.identityToken) throw new Error(t('Apple did not return an identity token.'));
  const credential = new OAuthProvider('apple.com').credential({ idToken: apple.identityToken, rawNonce });
  return { credential, apple };
}

export const signInWithApple = () =>
  run(async () => {
    const { credential, apple } = await appleCredential();
    const { user } = await signInWithCredential(firebase()!.auth, credential);
    // Apple only shares the name the first time; keep it.
    const name = [apple.fullName?.givenName, apple.fullName?.familyName].filter(Boolean).join(' ');
    if (name && !user.displayName) {
      await updateProfile(user, { displayName: name });
      useAuth.setState({ account: toAccount(user) });
    }
  }, 'apple');

// MARK: - Google

/** Google Sign-In is a native module, so it needs a development build (not Expo Go). */
function googleModule(): typeof import('@react-native-google-signin/google-signin') | null {
  if (isExpoGo || Platform.OS === 'web') return null;
  try {
    // Loaded lazily: the native module only exists in development and store builds.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

export const isGoogleSignInAvailable = () =>
  googleModule() != null && Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

export const signInWithGoogle = () =>
  run(async () => {
    const module = googleModule();
    if (!module) {
      throw new Error(isExpoGo
        ? t('Google sign-in needs a development build of the app; it isn’t available in Expo Go.')
        : t('Google sign-in isn’t set up. Add the Google client IDs to .env (see .env.example).'));
    }
    const { GoogleSignin } = module;
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    });
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response.type !== 'success') return;
    if (!response.data.idToken) throw new Error(t('Google did not return an ID token. Check the web client ID.'));
    await signInWithCredential(firebase()!.auth, GoogleAuthProvider.credential(response.data.idToken));
  }, 'google');

// MARK: - Signing out and deleting

export const signOut = () =>
  run(async () => {
    await googleModule()?.GoogleSignin.signOut().catch(() => null);
    await firebaseSignOut(firebase()!.auth);
  });

/**
 * Deletes the account and its synced data (App Store guideline 5.1.1(v)). For Sign in with
 * Apple it signs in again to get a fresh authorization code and revokes Apple's token.
 * Progress on this device is kept.
 */
export const deleteAccount = () =>
  run(async () => {
    const { auth } = firebase()!;
    const user = auth.currentUser;
    if (!user) return;
    if (user.providerData.some((info) => info.providerId === 'apple.com') && (await isAppleSignInAvailable())) {
      const { credential, apple } = await appleCredential();
      await reauthenticateWithCredential(user, credential);
      if (apple.authorizationCode) await revokeAccessToken(auth, apple.authorizationCode);
    }
    for (const hooks of accountHooks) await hooks.deleting(user.uid);
    await deleteRemoteData(user.uid);
    await deleteUser(user);
    await googleModule()?.GoogleSignin.signOut().catch(() => null);
  });
