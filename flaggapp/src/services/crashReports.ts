import * as Sentry from '@sentry/react-native';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';

/**
 * Crash reports through Sentry (sentry.io), in the iPhone and Android apps. They're on only
 * when EXPO_PUBLIC_SENTRY_DSN is set in .env and the app isn't a development build, so
 * nothing is sent while you work on the app, or from builds made without a DSN.
 *
 * A report holds the error, where in the code it happened, the device model and OS version,
 * and the app version. Nothing that identifies the player: no account, email, IP address or
 * flags they've answered (sendDefaultPii is off). That's "Crash Data, not linked to you" in
 * the App Store's privacy details (docs/app-store.md).
 */
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const crashReportsEnabled = Boolean(dsn) && !__DEV__ && Platform.OS !== 'web';

/** Call once, as early as possible (the root layout's module). */
export function startCrashReports(): void {
  if (!crashReportsEnabled) return;
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    // Crashes and errors only: no performance tracing, no session replays.
    tracesSampleRate: 0,
    // Crash-free sessions in the Sentry dashboard, per release.
    enableAutoSessionTracking: true,
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === 'console' ? null : breadcrumb),
  });
}

/** Wraps the root component so errors while rendering are reported too. */
export function withCrashReports(component: ComponentType): ComponentType {
  return crashReportsEnabled ? Sentry.wrap(component as ComponentType<Record<string, unknown>>) : component;
}

/** Reports an error the app caught and carried on from, when it's worth knowing about. */
export function reportError(error: unknown, context?: string): void {
  if (!crashReportsEnabled) return;
  Sentry.captureException(error, context ? { tags: { context } } : undefined);
}
