// ============================================================
// Throwable Log – Pokémon GO-style swipe-to-throw mechanic
// ============================================================
// The user drags/flicks the log upward toward the fire.
// On release we capture velocity + direction and animate
// along a curved trajectory with fake gravity + perspective.
//
// Enhanced with:
// - Drag shadow that shrinks with altitude
// - Larger, multi-layer ember burst on impact
// - Haptic feedback on release + impact
// - Faint motion trail during flight
// ============================================================

import React, { useCallback } from 'react';
import { Platform, StyleSheet, Text, View, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Colors, FontSize, FontWeight, Spacing, Shadows, BorderRadius } from '../constants/theme';

// Try to import haptics — optional dependency
let Haptics: any = null;
try {
  Haptics = require('expo-haptics');
} catch {}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// --- Config ---
const THROW_VELOCITY_THRESHOLD = -400; // Must flick upward faster than this (negative = up)
const LOG_SIZE = 72;
const FIRE_TARGET_Y = -(SCREEN_HEIGHT * 0.35); // How far up the fire is from the log's resting spot
const TRAJECTORY_DURATION = 600; // ms for the throw arc
const RESPAWN_DELAY = 800; // ms before log reappears

// Ember particle config — enhanced
const NUM_EMBERS = 14;
const EMBER_COLORS = ['#FF6B35', '#FF8C42', '#FFD166', '#FF4500', '#FFA500', '#FFEC99', '#FFF8DC'];

// Inner spark particles
const NUM_SPARKS = 6;
const SPARK_COLORS = ['#FFFFFF', '#FFE4B5', '#FFD700'];

interface ThrowableLogProps {
  unusedCount: number;
  onThrow: () => void;
  /** Called at the moment the log "hits" the fire — use for fire impact VFX */
  onImpact?: () => void;
  disabled?: boolean;
}

export function ThrowableLog({ unusedCount, onThrow, onImpact, disabled }: ThrowableLogProps) {
  // Position tracking
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);
  const isDragging = useSharedValue(false);

  // Drag shadow
  const shadowScale = useSharedValue(1);
  const shadowOpacity = useSharedValue(0.3);

  // Ember burst (main)
  const emberOpacity = useSharedValue(0);
  const emberScale = useSharedValue(0);

  // Inner spark burst
  const sparkOpacity = useSharedValue(0);
  const sparkScale = useSharedValue(0);

  // Hint pulse
  const hintOpacity = useSharedValue(0.6);

  // Start hint pulse animation
  React.useEffect(() => {
    const pulse = () => {
      hintOpacity.value = withSequence(
        withTiming(1, { duration: 1000 }),
        withTiming(0.4, { duration: 1000 }),
      );
    };
    pulse();
    const interval = setInterval(pulse, 2000);
    return () => clearInterval(interval);
  }, [hintOpacity]);

  const isDisabled = disabled || unusedCount <= 0;

  const triggerHapticRelease = useCallback(() => {
    if (Haptics) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, []);

  const triggerHapticImpact = useCallback(() => {
    if (Haptics) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onImpact?.();
  }, [onImpact]);

  const triggerThrow = useCallback(() => {
    onThrow();
  }, [onThrow]);

  const scheduleImpact = useCallback(() => {
    const impactDelay = TRAJECTORY_DURATION * 0.85;
    setTimeout(() => {
      triggerHapticImpact();
    }, impactDelay);
  }, [triggerHapticImpact]);

  // --- Pan Gesture ---
  const panGesture = Gesture.Pan()
    .enabled(!isDisabled)
    .activeOffsetY(-10) // Only activate on upward drag past 10px
    .failOffsetY(30)    // Fail if dragging down (let scroll handle it)
    .onStart(() => {
      isDragging.value = true;
    })
    .onUpdate((event) => {
      // Follow finger — allow free drag
      translateX.value = event.translationX;
      translateY.value = event.translationY;

      // Subtle scale-down as it moves up (perspective)
      const progress = Math.min(Math.abs(event.translationY) / Math.abs(FIRE_TARGET_Y), 1);
      scale.value = 1 - progress * 0.3;

      // Subtle rotation based on horizontal movement
      rotate.value = event.translationX * 0.003;

      // Shadow shrinks and fades as log rises (depth effect)
      shadowScale.value = 1 - progress * 0.6;
      shadowOpacity.value = 0.3 - progress * 0.25;
    })
    .onEnd((event) => {
      isDragging.value = false;

      // Reset shadow
      shadowScale.value = withSpring(1, { damping: 15 });
      shadowOpacity.value = withTiming(0.3, { duration: 300 });

      // Check if the flick is strong enough (upward velocity)
      if (event.velocityY < THROW_VELOCITY_THRESHOLD) {
        // ========== SUCCESSFUL THROW ==========

        // Haptic on release
        runOnJS(triggerHapticRelease)();

        // Calculate horizontal drift from velocity
        const horizontalDrift = event.velocityX * 0.15;

        // Phase 1: Upward arc (fast, decelerating) — the "throw"
        translateY.value = withTiming(FIRE_TARGET_Y * 0.6, {
          duration: TRAJECTORY_DURATION * 0.4,
          easing: Easing.out(Easing.cubic),
        });

        // Horizontal follows the swipe direction with curve
        translateX.value = withTiming(horizontalDrift * 0.3, {
          duration: TRAJECTORY_DURATION * 0.4,
          easing: Easing.out(Easing.cubic),
        });

        // Spin the log as it flies
        rotate.value = withTiming(
          (event.velocityX > 0 ? 1 : -1) * Math.PI * 2,
          { duration: TRAJECTORY_DURATION, easing: Easing.out(Easing.cubic) }
        );

        // Phase 2: Continue upward with slight gravity pull (curve apex)
        translateY.value = withDelay(
          TRAJECTORY_DURATION * 0.35,
          withTiming(FIRE_TARGET_Y, {
            duration: TRAJECTORY_DURATION * 0.6,
            easing: Easing.bezierFn(0.25, 0.1, 0.25, 1),
          })
        );

        // Shrink as it "lands in the fire" (depth perspective)
        scale.value = withTiming(0.2, {
          duration: TRAJECTORY_DURATION,
          easing: Easing.in(Easing.cubic),
        });

        // Fade out at the end
        opacity.value = withDelay(
          TRAJECTORY_DURATION * 0.7,
          withTiming(0, { duration: TRAJECTORY_DURATION * 0.3 })
        );

        // Hide shadow during flight
        shadowOpacity.value = withTiming(0, { duration: 150 });

        // --- Enhanced ember burst at impact ---
        // Main embers (outer ring)
        emberOpacity.value = withDelay(
          TRAJECTORY_DURATION * 0.8,
          withSequence(
            withTiming(1, { duration: 80 }),
            withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) })
          )
        );
        emberScale.value = withDelay(
          TRAJECTORY_DURATION * 0.8,
          withSequence(
            withTiming(1.8, { duration: 200, easing: Easing.out(Easing.cubic) }),
            withTiming(3, { duration: 600, easing: Easing.out(Easing.cubic) })
          )
        );

        // Inner sparks (bright white/gold, smaller, faster)
        sparkOpacity.value = withDelay(
          TRAJECTORY_DURATION * 0.75,
          withSequence(
            withTiming(1, { duration: 60 }),
            withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) })
          )
        );
        sparkScale.value = withDelay(
          TRAJECTORY_DURATION * 0.75,
          withSequence(
            withTiming(1.2, { duration: 100, easing: Easing.out(Easing.cubic) }),
            withTiming(2, { duration: 350, easing: Easing.out(Easing.cubic) })
          )
        );

        // Fire the callback
        runOnJS(triggerThrow)();

        // Trigger haptic + fire impact VFX at the moment of impact
        // (dispatched to JS thread, then setTimeout runs there)
        runOnJS(scheduleImpact)();

        // Respawn the log after delay
        translateX.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(0, { damping: 15 }));
        translateY.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(0, { damping: 15 }));
        scale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(1, { damping: 12 }));
        rotate.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0, { duration: 0 }));
        opacity.value = withDelay(
          RESPAWN_DELAY + TRAJECTORY_DURATION,
          withTiming(1, { duration: 300 })
        );
        // Reset shadow on respawn
        shadowOpacity.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0.3, { duration: 300 }));
        shadowScale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(1, { damping: 15 }));
        // Reset bursts
        emberScale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0, { duration: 0 }));
        sparkScale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0, { duration: 0 }));
      } else {
        // ========== FAILED THROW — snap back ==========
        translateX.value = withSpring(0, { damping: 15, stiffness: 150 });
        translateY.value = withSpring(0, { damping: 15, stiffness: 150 });
        scale.value = withSpring(1, { damping: 12 });
        rotate.value = withSpring(0, { damping: 12 });
      }
    });

  // --- Animated Styles ---
  const logStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotate.value}rad` },
    ],
    opacity: opacity.value,
  }));

  // Drag shadow — stays at the bottom, shrinks as the log rises
  const dragShadowStyle = useAnimatedStyle(() => ({
    opacity: shadowOpacity.value,
    transform: [
      { scaleX: shadowScale.value },
      { scaleY: shadowScale.value * 0.4 },
    ],
  }));

  const emberBurstStyle = useAnimatedStyle(() => ({
    opacity: emberOpacity.value,
    transform: [
      { scale: emberScale.value },
      { translateY: FIRE_TARGET_Y },
    ],
  }));

  const sparkBurstStyle = useAnimatedStyle(() => ({
    opacity: sparkOpacity.value,
    transform: [
      { scale: sparkScale.value },
      { translateY: FIRE_TARGET_Y },
    ],
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hintOpacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      {/* Ember burst effect (at fire position) — outer ring */}
      <Animated.View style={[styles.emberContainer, emberBurstStyle]}>
        {Array.from({ length: NUM_EMBERS }).map((_, i) => {
          const angle = (i / NUM_EMBERS) * Math.PI * 2;
          const radius = 20 + Math.random() * 20;
          const size = 5 + Math.random() * 6;
          return (
            <View
              key={`ember-${i}`}
              style={[
                styles.ember,
                {
                  backgroundColor: EMBER_COLORS[i % EMBER_COLORS.length],
                  left: Math.cos(angle) * radius + LOG_SIZE / 2 - size / 2,
                  top: Math.sin(angle) * radius + LOG_SIZE / 2 - size / 2,
                  width: size,
                  height: size,
                },
              ]}
            />
          );
        })}
      </Animated.View>

      {/* Inner spark burst — bright white/gold (at fire position) */}
      <Animated.View style={[styles.emberContainer, sparkBurstStyle]}>
        {Array.from({ length: NUM_SPARKS }).map((_, i) => {
          const angle = (i / NUM_SPARKS) * Math.PI * 2 + Math.PI / 6;
          const radius = 10 + Math.random() * 12;
          return (
            <View
              key={`spark-${i}`}
              style={[
                styles.spark,
                {
                  backgroundColor: SPARK_COLORS[i % SPARK_COLORS.length],
                  left: Math.cos(angle) * radius + LOG_SIZE / 2 - 3,
                  top: Math.sin(angle) * radius + LOG_SIZE / 2 - 3,
                },
              ]}
            />
          );
        })}
      </Animated.View>

      {/* Swipe hint arrow */}
      <Animated.View style={[styles.hintContainer, hintStyle]}>
        <Text style={styles.hintArrow}>↑</Text>
        <Text style={styles.hintText}>Flick to throw</Text>
      </Animated.View>

      {/* Drag shadow (stays at rest position, shrinks as log rises) */}
      <Animated.View style={[styles.dragShadow, dragShadowStyle]} pointerEvents="none" />

      {/* The draggable log */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.logContainer, logStyle, isDisabled && styles.logDisabled]}>
          <Text style={styles.logEmoji}>🪵</Text>
          <View style={styles.logGlow} />
        </Animated.View>
      </GestureDetector>

      {/* Count label */}
      <Text style={[styles.count, isDisabled && styles.countDisabled]}>
        {unusedCount} log{unusedCount !== 1 ? 's' : ''} available
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    height: 140,
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  // --- Log ---
  logContainer: {
    width: LOG_SIZE,
    height: LOG_SIZE,
    borderRadius: LOG_SIZE / 2,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.fire.ember,
    ...Shadows.glow,
  },
  logDisabled: {
    borderColor: Colors.dark.border,
    shadowOpacity: 0,
    opacity: 0.4,
  },
  logEmoji: {
    fontSize: 36,
  },
  logGlow: {
    position: 'absolute',
    width: LOG_SIZE + 16,
    height: LOG_SIZE + 16,
    borderRadius: (LOG_SIZE + 16) / 2,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.2)',
  },
  // --- Drag shadow ---
  dragShadow: {
    position: 'absolute',
    bottom: 36, // just below the log's resting position
    width: LOG_SIZE * 0.8,
    height: 12,
    borderRadius: LOG_SIZE,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  // --- Hint ---
  hintContainer: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  hintArrow: {
    color: Colors.fire.glow,
    fontSize: 24,
    fontWeight: FontWeight.bold,
    marginBottom: 2,
  },
  hintText: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  // --- Ember burst ---
  emberContainer: {
    position: 'absolute',
    width: LOG_SIZE,
    height: LOG_SIZE,
    zIndex: 200,
  },
  ember: {
    position: 'absolute',
    borderRadius: 999,
  },
  spark: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
  },
  // --- Count ---
  count: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
  },
  countDisabled: {
    color: Colors.dark.textMuted,
  },
});
