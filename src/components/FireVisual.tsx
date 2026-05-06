// ============================================================
// Fire Visual Component – Advanced Reanimated Lottie Edition
// ============================================================
// Now with impact-reactive burst animation triggered when a
// log lands in the fire (Pokémon GO berry-hit style flare).
// ============================================================

import LottieView from 'lottie-react-native';
import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { StyleSheet, Text, View, Dimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BorderRadius, Colors, FontSize, FontWeight, Spacing } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// --- Impact burst particle config ---
const NUM_BURST_PARTICLES = 12;
const BURST_COLORS = ['#FF6B35', '#FF8C42', '#FFD166', '#FF4500', '#FFA500', '#FFEC99'];
const SPARK_COLORS = ['#FFFFFF', '#FFE4B5', '#FFD700', '#FF6347'];

interface FireVisualProps {
  intensity: number; // 0 = embers, scaling up to 10+ for roaring
}

export interface FireVisualHandle {
  /** Call this when a log successfully lands in the fire */
  triggerImpact: () => void;
}

export const FireVisual = forwardRef<FireVisualHandle, FireVisualProps>(
  function FireVisual({ intensity }, ref) {
    const animationRef = useRef<LottieView>(null);

    // Reanimated Shared Values for butter-smooth transitions
    const fireScale = useSharedValue(0.3);
    const fireOpacity = useSharedValue(0.5);

    // --- Impact burst shared values ---
    const burstScale = useSharedValue(0);
    const burstOpacity = useSharedValue(0);
    const flashOpacity = useSharedValue(0);
    const impactScale = useSharedValue(1); // wraps the whole fire for "pop"

    // Expose triggerImpact to parent via ref
    useImperativeHandle(ref, () => ({
      triggerImpact: () => {
        // 1. Fire "pop" — scale punch: 1.0 → 1.35 → 1.0
        impactScale.value = withSequence(
          withSpring(1.35, { damping: 6, stiffness: 300 }),
          withSpring(1, { damping: 10, stiffness: 120 }),
        );

        // 2. Brightness flash overlay
        flashOpacity.value = withSequence(
          withTiming(0.7, { duration: 80 }),
          withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
        );

        // 3. Particle burst — expand outward then fade
        burstScale.value = 0;
        burstOpacity.value = 1;
        burstScale.value = withTiming(2.5, {
          duration: 600,
          easing: Easing.out(Easing.cubic),
        });
        burstOpacity.value = withDelay(
          150,
          withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
        );

        // 4. Lottie speed spike: temporarily crank the speed
        //    (handled via the speed prop recalculation below won't work in real-time,
        //     so we do a scale "wobble" instead to simulate intensity)
        // The impactScale pop already handles this visually.
      },
    }));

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

    // Impact "pop" wrapper
    const impactPopStyle = useAnimatedStyle(() => ({
      transform: [{ scale: impactScale.value }],
    }));

    // Flash overlay style
    const flashStyle = useAnimatedStyle(() => ({
      opacity: flashOpacity.value,
    }));

    // Particle burst style
    const burstStyle = useAnimatedStyle(() => ({
      opacity: burstOpacity.value,
      transform: [{ scale: burstScale.value }],
    }));

    // Calculate speed for the Lottie prop
    const normalizedIntensity = Math.min(Math.max(intensity, 0), 10);
    const animationSpeed = 0.5 + (normalizedIntensity * 0.13);

    return (
      <View style={styles.container}>
        {/* Impact pop wrapper — wraps the fire so it "jumps" */}
        <Animated.View style={impactPopStyle}>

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

          {/* Flash overlay — bright flash on impact */}
          <Animated.View style={[styles.flashOverlay, flashStyle]} pointerEvents="none" />

          {/* Particle burst on impact */}
          <Animated.View style={[styles.burstContainer, burstStyle]} pointerEvents="none">
            {Array.from({ length: NUM_BURST_PARTICLES }).map((_, i) => {
              const angle = (i / NUM_BURST_PARTICLES) * Math.PI * 2;
              const radius = 30 + Math.random() * 25;
              const size = 5 + Math.random() * 7;
              const isSparkle = i % 3 === 0;
              return (
                <View
                  key={`burst-${i}`}
                  style={[
                    styles.burstParticle,
                    {
                      backgroundColor: isSparkle
                        ? SPARK_COLORS[i % SPARK_COLORS.length]
                        : BURST_COLORS[i % BURST_COLORS.length],
                      left: Math.cos(angle) * radius + 125 - size / 2,
                      top: Math.sin(angle) * radius + 125 - size / 2,
                      width: size,
                      height: size,
                      borderRadius: isSparkle ? 2 : size / 2,
                      transform: isSparkle
                        ? [{ rotate: `${angle}rad` }]
                        : [],
                    },
                  ]}
                />
              );
            })}
          </Animated.View>
        </Animated.View>

        {/* Intensity counter */}
        <View style={styles.intensityBadge}>
          <Text style={styles.intensityText}>{intensity}</Text>
          <Text style={styles.intensityLabel}>logs burned</Text>
        </View>

      </View>
    );
  }
);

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
  // --- Impact flash overlay ---
  flashOverlay: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: Colors.fire.glow,
    alignSelf: 'center',
    top: 0,
  },
  // --- Particle burst container ---
  burstContainer: {
    position: 'absolute',
    width: 250,
    height: 250,
    alignSelf: 'center',
    top: 0,
  },
  burstParticle: {
    position: 'absolute',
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