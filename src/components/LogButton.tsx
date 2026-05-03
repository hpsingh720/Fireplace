// ============================================================
// Log Button – "Add Log to Fire" CTA
// ============================================================

import React, { useRef } from 'react';
import { TouchableOpacity, Text, StyleSheet, Animated, View } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../constants/theme';

interface LogButtonProps {
  unusedCount: number;
  onPress: () => void;
  disabled?: boolean;
}

export function LogButton({ unusedCount, onPress, disabled }: LogButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    // Bounce animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1.05,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onPress();
  };

  const isDisabled = disabled || unusedCount <= 0;

  return (
    <View style={styles.wrapper}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[styles.button, isDisabled && styles.buttonDisabled]}
          onPress={handlePress}
          disabled={isDisabled}
          activeOpacity={0.8}
        >
          <Text style={styles.emoji}>🪵</Text>
          <Text style={[styles.text, isDisabled && styles.textDisabled]}>
            Add Log to Fire
          </Text>
        </TouchableOpacity>
      </Animated.View>

      <Text style={styles.count}>
        {unusedCount} log{unusedCount !== 1 ? 's' : ''} available
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.fire.ember,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    ...Shadows.medium,
  },
  buttonDisabled: {
    backgroundColor: Colors.dark.surfaceLight,
    shadowOpacity: 0,
  },
  emoji: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  text: {
    color: '#FFF',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  textDisabled: {
    color: Colors.dark.textMuted,
  },
  count: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
  },
});
