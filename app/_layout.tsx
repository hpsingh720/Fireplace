// ============================================================
// Root Layout – Auth guard + providers
// ============================================================

import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider, useAuth } from '@/src/hooks/useAuth';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: 'index',
};

// Hide the native splash screen immediately so Expo Go's icon
// doesn't linger — our Lottie flame handles the visual splash.
SplashScreen.hideAsync();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, initialized } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments[0] === '(auth)';
    const onSplash = segments.length === 0 || segments[0] === undefined || segments[0] === 'index';

    // Don't redirect if we're on the splash/index screen –
    // the Lottie animation handles its own navigation.
    if (onSplash) return;

    if (!user && !inAuthGroup) {
      // Not signed in → go to login
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      // Signed in but on auth screen → go to tabs
      router.replace('/(tabs)/fire');
    }
  }, [user, initialized, segments]);

  return <>{children}</>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  // Force dark theme
  const darkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: '#0D0D0D',
      card: '#1A1A1A',
      border: '#333333',
      primary: '#FF6B35',
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <ThemeProvider value={darkTheme}>
          <AuthGuard>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
            </Stack>
          </AuthGuard>
        </ThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
