// ============================================================
// Fire Visual Component – Advanced Reanimated Lottie Edition
// ============================================================

import LottieView from 'lottie-react-native';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { BorderRadius, Colors, FontSize, FontWeight, Spacing } from '../constants/theme';

interface FireVisualProps {
  intensity: number; // 0 = embers, scaling up to 10+ for roaring
}

export function FireVisual({ intensity }: FireVisualProps) {
  const animationRef = useRef<LottieView>(null);

  // Reanimated Shared Values for butter-smooth transitions
  const fireScale = useSharedValue(0.3);
  const fireOpacity = useSharedValue(0.5);

  useEffect(() => {
    // 1. Calculate dynamic states based on intensity
    // Cap the visual growth at an intensity of 10 for the math, but let the number keep going
    const normalizedIntensity = Math.min(Math.max(intensity, 0), 10);

    // Scale goes from 0.4 (tiny) to 1.5 (massive)
    const targetScale = 0.4 + (normalizedIntensity * 0.11);

    // Opacity goes from 0.5 (dim) to 1.0 (bright)
    const targetOpacity = 0.5 + (normalizedIntensity * 0.05);

    // Speed goes from 0.5x (slow smolder) to 1.8x (aggressive burn)
    const targetSpeed = 0.5 + (normalizedIntensity * 0.13);

    // 2. Animate the visual changes using spring physics
    fireScale.value = withSpring(targetScale, {
      damping: 12,
      stiffness: 90,
    });

    fireOpacity.value = withTiming(targetOpacity, {
      duration: 800,
      easing: Easing.out(Easing.ease),
    });

    // 3. Update Lottie playback speed
    if (animationRef.current) {
      animationRef.current.play();
      // Note: LottieView speed is set via prop, but playing it here ensures it loops correctly on mount
    }
  }, [intensity, fireScale, fireOpacity]);

  // Map Reanimated values to the container style
  const animatedFireStyles = useAnimatedStyle(() => {
    return {
      transform: [{ scale: fireScale.value }],
      opacity: fireOpacity.value,
    };
  });

  // Calculate speed for the Lottie prop
  const normalizedIntensity = Math.min(Math.max(intensity, 0), 10);
  const animationSpeed = 0.5 + (normalizedIntensity * 0.13);

  return (
    <View style={styles.container}>

      {/* Dynamic Lottie Wrapper */}
      <Animated.View style={[styles.animationWrapper, animatedFireStyles]}>
        <LottieView
          ref={animationRef}
          source={require('../../assets/Fire.json')} // Your massive JSON file
          style={styles.lottieFire}
          autoPlay
          loop
          speed={animationSpeed}
        />
      </Animated.View>

      {/* Intensity counter */}
      <View style={styles.intensityBadge}>
        <Text style={styles.intensityText}>{intensity}</Text>
        <Text style={styles.intensityLabel}>logs burned</Text>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    height: 400, // Fixed height so the scaling fire doesn't push UI around
  },
  animationWrapper: {
    width: 250,
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottieFire: {
    width: '100%',
    height: '100%',
  },
  intensityBadge: {
    position: 'absolute',
    bottom: 20,
    backgroundColor: Colors.dark.surfaceLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  intensityText: {
    color: Colors.fire.glow,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  intensityLabel: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});