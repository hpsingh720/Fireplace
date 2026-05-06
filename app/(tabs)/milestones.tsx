// ============================================================
// Milestones Screen – 📋 Milestone list with completion
// ============================================================

import React, { useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl, Alert, ActivityIndicator,
} from 'react-native';
import { Colors, FontSize, FontWeight, Spacing } from '@/src/constants/theme';
import { MilestoneCard } from '@/src/components/MilestoneCard';
import { useAuth } from '@/src/hooks/useAuth';
import { useDream } from '@/src/hooks/useDream';
import { useMilestones } from '@/src/hooks/useMilestones';
import { useLogs } from '@/src/hooks/useLogs';

export default function MilestonesScreen() {
  const { user } = useAuth();
  const { dream } = useDream(user?.id);
  const { milestones, loading, completeMilestone, refetch, completedCount, totalCount, progress } = useMilestones(dream?.id);
  const { refetch: refetchLogs } = useLogs(user?.id);
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleComplete = async (milestoneId: string) => {
    try {
      await completeMilestone(milestoneId);
      await refetchLogs();
      Alert.alert('🪵 Log Earned!', 'You earned a log! Head to the fire to use it.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  if (!dream) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>🌙</Text>
        <Text style={styles.emptyTitle}>No dream set yet</Text>
        <Text style={styles.emptySub}>Create a dream to see your milestones</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>{completedCount}/{totalCount} milestones</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressHint}>🪵 Complete a milestone to earn a log for your fire</Text>
      </View>

      {loading && milestones.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={Colors.fire.ember} size="large" />
        </View>
      ) : (
        <FlatList
          data={milestones}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MilestoneCard milestone={item} onComplete={handleComplete} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.fire.ember} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  progressHeader: { padding: Spacing.md, paddingTop: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.dark.border },
  progressTitle: { color: Colors.dark.textSecondary, fontSize: FontSize.sm, fontWeight: FontWeight.medium, marginBottom: Spacing.sm },
  progressBar: { height: 6, backgroundColor: Colors.dark.surfaceLight, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.fire.ember, borderRadius: 3 },
  progressHint: { color: Colors.dark.textMuted, fontSize: FontSize.xs, marginTop: Spacing.sm, fontStyle: 'italic' },
  list: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xxl, backgroundColor: Colors.dark.background },
  emptyEmoji: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: { color: Colors.dark.text, fontSize: FontSize.lg, fontWeight: FontWeight.semibold },
  emptySub: { color: Colors.dark.textMuted, fontSize: FontSize.md, marginTop: Spacing.sm, textAlign: 'center' },
});
