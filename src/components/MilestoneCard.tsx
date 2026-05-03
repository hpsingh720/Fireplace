// ============================================================
// Milestone Card Component
// ============================================================

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../constants/theme';
import type { Milestone } from '../types';

interface MilestoneCardProps {
  milestone: Milestone;
  onComplete: (id: string) => void;
}

export function MilestoneCard({ milestone, onComplete }: MilestoneCardProps) {
  return (
    <View style={[styles.container, milestone.completed && styles.completedContainer]}>
      <TouchableOpacity
        style={[styles.checkbox, milestone.completed && styles.checkboxCompleted]}
        onPress={() => !milestone.completed && onComplete(milestone.id)}
        disabled={milestone.completed}
        activeOpacity={0.7}
      >
        {milestone.completed && <Text style={styles.checkmark}>✓</Text>}
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={[styles.order, milestone.completed && styles.completedText]}>
          {milestone.order}
        </Text>
        <Text
          style={[
            styles.title,
            milestone.completed && styles.completedTitle,
          ]}
        >
          {milestone.title}
        </Text>
      </View>

      {milestone.completed && (
        <View style={styles.logBadge}>
          <Text style={styles.logBadgeText}>🪵 +1</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    ...Shadows.small,
  },
  completedContainer: {
    borderColor: Colors.accent.success + '40',
    backgroundColor: Colors.dark.surface + 'CC',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    borderColor: Colors.fire.ember,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  checkboxCompleted: {
    backgroundColor: Colors.accent.success,
    borderColor: Colors.accent.success,
  },
  checkmark: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: FontWeight.bold,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  order: {
    color: Colors.fire.ember,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    marginRight: Spacing.sm,
    minWidth: 20,
  },
  completedText: {
    color: Colors.dark.textMuted,
  },
  title: {
    color: Colors.dark.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    flex: 1,
  },
  completedTitle: {
    color: Colors.dark.textMuted,
    textDecorationLine: 'line-through',
  },
  logBadge: {
    backgroundColor: Colors.fire.ember + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    marginLeft: Spacing.sm,
  },
  logBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.fire.flame,
    fontWeight: FontWeight.semibold,
  },
});
