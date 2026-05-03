// ============================================================
// Fire Visual Component – Core UX centerpiece
// ============================================================

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Text } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { getFireLevel, type FireLevel } from '../types';

interface FireVisualProps {
  intensity: number;
}

const fireConfig: Record<FireLevel, { emoji: string; label: string; color: string; scale: number }> = {
  embers: { emoji: '🪨', label: 'Embers', color: Colors.dark.textMuted, scale: 0.8 },
  small: { emoji: '🔥', label: 'Small Flame', color: Colors.fire.ember, scale: 1.0 },
  medium: { emoji: '🔥', label: 'Warm Fire', color: Colors.fire.flame, scale: 1.3 },
  roaring: { emoji: '🔥', label: 'Roaring Fire!', color: Colors.fire.glow, scale: 1.6 },
};

export function FireVisual({ intensity }: FireVisualProps) {
  const level = getFireLevel(intensity);
  const config = fireConfig[level];
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    // Pulse animation — faster for higher intensity
    const duration = level === 'roaring' ? 800 : level === 'medium' ? 1200 : 1600;
    const maxScale = config.scale + 0.1;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: maxScale,
          duration: duration,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: config.scale,
          duration: duration,
          useNativeDriver: true,
        }),
      ])
    );

    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: level === 'embers' ? 0.1 : 0.6,
          duration: duration * 1.5,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.2,
          duration: duration * 1.5,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    glow.start();

    return () => {
      pulse.stop();
      glow.stop();
    };
  }, [level]);

  return (
    <View style={styles.container}>
      {/* Glow backdrop */}
      <Animated.View
        style={[
          styles.glowBackdrop,
          {
            opacity: glowAnim,
            backgroundColor: config.color,
            transform: [{ scale: config.scale * 1.5 }],
          },
        ]}
      />

      {/* Fire emoji */}
      <Animated.Text
        style={[
          styles.fireEmoji,
          { transform: [{ scale: pulseAnim }] },
        ]}
      >
        {config.emoji}
      </Animated.Text>

      {/* Label */}
      <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>

      {/* Intensity counter */}
      <View style={styles.intensityBadge}>
        <Text style={styles.intensityText}>{intensity}</Text>
        <Text style={styles.intensityLabel}>intensity</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  glowBackdrop: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    ...Shadows.glow,
  },
  fireEmoji: {
    fontSize: 100,
    textAlign: 'center',
  },
  label: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    marginTop: Spacing.md,
  },
  intensityBadge: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.dark.surfaceLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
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
