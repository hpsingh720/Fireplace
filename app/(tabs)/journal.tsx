// ============================================================
// Journal Screen – 📝 Daily log + AI feedback
// ============================================================

import React, { useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, Alert } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '@/src/constants/theme';
import { DailyEntryInput } from '@/src/components/DailyEntryInput';
import { useAuth } from '@/src/hooks/useAuth';
import { useDream } from '@/src/hooks/useDream';
import { getDailyEntries, getTodayEntry, submitDailyEntry } from '@/src/services/dailyEntries';
import type { DailyEntry } from '@/src/types';

export default function JournalScreen() {
  const { user } = useAuth();
  const { dream } = useDream(user?.id);
  const [entries, setEntries] = React.useState<DailyEntry[]>([]);
  const [refreshing, setRefreshing] = React.useState(false);
  const [hasLoggedToday, setHasLoggedToday] = React.useState(false);

  const fetchEntries = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await getDailyEntries(user.id);
      setEntries(data);
      // Check if user already logged today
      const todayEntry = await getTodayEntry(user.id);
      setHasLoggedToday(!!todayEntry);
    } catch (err: any) {
      console.error(err);
    }
  }, [user?.id]);

  React.useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEntries();
    setRefreshing(false);
  }, [fetchEntries]);

  const handleSubmit = async (text: string) => {
    if (!dream) {
      Alert.alert('No Dream', 'Create a dream first!');
      return;
    }
    try {
      await submitDailyEntry(text, dream.title);
      setHasLoggedToday(true);
      await fetchEntries();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const renderEntry = ({ item }: { item: DailyEntry }) => (
    <View style={styles.entryCard}>
      <Text style={styles.entryDate}>
        {new Date(item.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
      </Text>
      <Text style={styles.entryText}>{item.entry_text}</Text>
      {item.ai_response && (
        <View style={styles.aiResponse}>
          <Text style={styles.aiLabel}>🔥 Coach</Text>
          <Text style={styles.aiText}>{item.ai_response}</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {hasLoggedToday ? (
        <View style={styles.loggedTodayBanner}>
          <Text style={styles.loggedTodayEmoji}>✨</Text>
          <Text style={styles.loggedTodayText}>You've already tended your fire today</Text>
          <Text style={styles.loggedTodaySub}>Come back tomorrow to log more progress</Text>
        </View>
      ) : (
        <DailyEntryInput onSubmit={handleSubmit} />
      )}

      <View style={styles.divider} />

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={renderEntry}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.fire.ember} />}
        ListHeaderComponent={entries.length > 0 ? <Text style={styles.historyTitle}>Past Entries</Text> : null}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No entries yet — start logging!</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  divider: { height: 1, backgroundColor: Colors.dark.border },
  list: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  historyTitle: { color: Colors.dark.textSecondary, fontSize: FontSize.sm, fontWeight: FontWeight.semibold, marginBottom: Spacing.md, textTransform: 'uppercase', letterSpacing: 1 },
  entryCard: { backgroundColor: Colors.dark.surface, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.dark.border, ...Shadows.small },
  entryDate: { color: Colors.dark.textMuted, fontSize: FontSize.xs, fontWeight: FontWeight.medium, marginBottom: Spacing.xs },
  entryText: { color: Colors.dark.text, fontSize: FontSize.md, lineHeight: 22 },
  aiResponse: { marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.dark.border },
  aiLabel: { color: Colors.fire.flame, fontSize: FontSize.xs, fontWeight: FontWeight.bold, marginBottom: Spacing.xs },
  aiText: { color: Colors.fire.glow, fontSize: FontSize.sm, lineHeight: 20, fontStyle: 'italic' },
  empty: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.dark.textMuted, fontSize: FontSize.md },
  loggedTodayBanner: { alignItems: 'center', padding: Spacing.xl, backgroundColor: Colors.dark.surface, borderBottomWidth: 1, borderBottomColor: Colors.dark.border },
  loggedTodayEmoji: { fontSize: 32, marginBottom: Spacing.sm },
  loggedTodayText: { color: Colors.fire.glow, fontSize: FontSize.md, fontWeight: FontWeight.semibold, textAlign: 'center' },
  loggedTodaySub: { color: Colors.dark.textMuted, fontSize: FontSize.sm, marginTop: Spacing.xs, textAlign: 'center' },
});
