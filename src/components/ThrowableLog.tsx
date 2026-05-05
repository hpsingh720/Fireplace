// ============================================================
// Throwable Log – Pokémon GO-style swipe-to-throw mechanic
// ============================================================
// The user drags/flicks the log upward toward the fire.
// On release we capture velocity + direction and animate
// along a curved trajectory with fake gravity + perspective.
// ============================================================

import React, { useCallback } from 'react';
import { StyleSheet, Text, View, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Colors, FontSize, FontWeight, Spacing, Shadows, BorderRadius } from '../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// --- Config ---
const THROW_VELOCITY_THRESHOLD = -400; // Must flick upward faster than this (negative = up)
const LOG_SIZE = 72;
const FIRE_TARGET_Y = -(SCREEN_HEIGHT * 0.35); // How far up the fire is from the log's resting spot
const TRAJECTORY_DURATION = 600; // ms for the throw arc
const RESPAWN_DELAY = 800; // ms before log reappears

// Ember particle config
const NUM_EMBERS = 8;
const EMBER_COLORS = ['#FF6B35', '#FF8C42', '#FFD166', '#FF4500', '#FFA500'];

interface ThrowableLogProps {
  unusedCount: number;
  onThrow: () => void;
  disabled?: boolean;
}

export function ThrowableLog({ unusedCount, onThrow, disabled }: ThrowableLogProps) {
  // Position tracking
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);
  const isDragging = useSharedValue(false);

  // Ember burst
  const emberOpacity = useSharedValue(0);
  const emberScale = useSharedValue(0);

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

  const triggerThrow = useCallback(() => {
    onThrow();
  }, [onThrow]);

  const resetLog = useCallback(() => {
    // noop - just a callback anchor for runOnJS
  }, []);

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
    })
    .onEnd((event) => {
      isDragging.value = false;

      // Check if the flick is strong enough (upward velocity)
      if (event.velocityY < THROW_VELOCITY_THRESHOLD) {
        // ========== SUCCESSFUL THROW ==========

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

        // Trigger ember burst at impact point
        emberOpacity.value = withDelay(
          TRAJECTORY_DURATION * 0.8,
          withSequence(
            withTiming(1, { duration: 100 }),
            withTiming(0, { duration: 600, easing: Easing.out(Easing.cubic) })
          )
        );
        emberScale.value = withDelay(
          TRAJECTORY_DURATION * 0.8,
          withSequence(
            withTiming(1.5, { duration: 200, easing: Easing.out(Easing.cubic) }),
            withTiming(2.5, { duration: 500, easing: Easing.out(Easing.cubic) })
          )
        );

        // Fire the callback
        runOnJS(triggerThrow)();

        // Respawn the log after delay
        translateX.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(0, { damping: 15 }));
        translateY.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(0, { damping: 15 }));
        scale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withSpring(1, { damping: 12 }));
        rotate.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0, { duration: 0 }));
        opacity.value = withDelay(
          RESPAWN_DELAY + TRAJECTORY_DURATION,
          withTiming(1, { duration: 300 })
        );
        emberScale.value = withDelay(RESPAWN_DELAY + TRAJECTORY_DURATION, withTiming(0, { duration: 0 }));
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

  const emberBurstStyle = useAnimatedStyle(() => ({
    opacity: emberOpacity.value,
    transform: [
      { scale: emberScale.value },
      { translateY: FIRE_TARGET_Y },
    ],
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hintOpacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      {/* Ember burst effect (at fire position) */}
      <Animated.View style={[styles.emberContainer, emberBurstStyle]}>
        {Array.from({ length: NUM_EMBERS }).map((_, i) => {
          const angle = (i / NUM_EMBERS) * Math.PI * 2;
          const radius = 20 + Math.random() * 15;
          return (
            <View
              key={i}
              style={[
                styles.ember,
                {
                  backgroundColor: EMBER_COLORS[i % EMBER_COLORS.length],
                  left: Math.cos(angle) * radius + LOG_SIZE / 2 - 4,
                  top: Math.sin(angle) * radius + LOG_SIZE / 2 - 4,
                  width: 6 + Math.random() * 4,
                  height: 6 + Math.random() * 4,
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
