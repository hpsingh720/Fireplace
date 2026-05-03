// ============================================================
// Root Index – Redirect entry point
// ============================================================
// Expo Router loads "/" first. This file redirects to the correct
// group based on auth state. The AuthGuard in _layout.tsx handles
// the actual logic; this just needs to exist as a valid route so
// Expo Router doesn't show "page not found" on launch.

import { Redirect } from 'expo-router';

export default function Index() {
  // Always redirect to (auth) — the AuthGuard in _layout.tsx will
  // bounce the user to (tabs) if they're already signed in.
  return <Redirect href="/(auth)/login" />;
}
