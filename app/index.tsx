// ============================================================
// Root Index – Animated Splash → Redirect
// ============================================================
// Shows the flame.json Lottie animation once after the app has
// fully loaded (fonts, auth, etc.) to signal readiness, then
// redirects into the auth/tabs flow.

import { Colors } from '@/src/constants/theme';
import { useAuth } from '@/src/hooks/useAuth';
import { router } from 'expo-router';
import LottieView from 'lottie-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

export default function SplashIndex() {
  const lottieRef = useRef<LottieView>(null);
  const [animationDone, setAnimationDone] = useState(false);
  const { user, initialized } = useAuth();

  // Shared values for fade-in and fade-out
  const flameOpacity = useSharedValue(0);
  const containerOpacity = useSharedValue(1);

  // After 2s of looping flame, fade out and navigate away
  useEffect(() => {
    const timer = setTimeout(() => {
      containerOpacity.value = withTiming(0, {
        duration: 600,
        easing: Easing.out(Easing.ease),
      }, (finished) => {
        if (finished) {
          runOnJS(navigateAway)();
        }
      });
    }, 1800);

    return () => clearTimeout(timer);
  }, []);

  const navigateAway = useCallback(() => {
    setAnimationDone(true);
    if (user) {
      router.replace('/(tabs)/fire');
    } else {
      router.replace('/(auth)/login');
    }
  }, [user]);

  // Fade the flame in when the Lottie component mounts & is ready
  const handleLottieLayout = useCallback(() => {
    flameOpacity.value = withDelay(
      200, // slight delay so the screen is painted
      withTiming(1, { duration: 500, easing: Easing.out(Easing.ease) })
    );
  }, []);

  const animatedFlame = useAnimatedStyle(() => ({
    opacity: flameOpacity.value,
  }));

  const animatedContainer = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  if (animationDone) return null;

  return (
    <Animated.View style={[styles.container, animatedContainer]}>
      {/* Subtle radial glow behind the flame */}
      <View style={styles.glowCircle} />

      <Animated.View
        style={[styles.lottieWrapper, animatedFlame]}
        onLayout={handleLottieLayout}
      >
        <LottieView
          ref={lottieRef}
          source={require('../assets/flame.json')}
          style={styles.lottie}
          autoPlay
          loop
          speed={1}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowCircle: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.fire.ember,
    opacity: 0.08,
  },
  lottieWrapper: {
    width: 280,
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
});
