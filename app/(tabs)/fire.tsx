// ============================================================
// Fire Screen (Home Tab) – 🔥 Core visual + add log
// ============================================================
// Now with impact-reactive fire: when a log lands, the fire
// visually "pops" with a particle burst + brightness flash,
// mimicking the Pokémon GO berry-impact VFX.
// ============================================================

import React, { useCallback, useRef } from 'react';
import { View, Text, StyleSheet, RefreshControl, Alert, TouchableOpacity } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { Colors, FontSize, FontWeight, Spacing, Shadows, BorderRadius } from '@/src/constants/theme';
import { FireVisual, FireVisualHandle } from '@/src/components/FireVisual';
import { ThrowableLog } from '@/src/components/ThrowableLog';
import { useAuth } from '@/src/hooks/useAuth';
import { useFireState } from '@/src/hooks/useFireState';
import { useLogs } from '@/src/hooks/useLogs';
import { useDream } from '@/src/hooks/useDream';
import { signOut } from '@/src/services/auth';

export default function FireScreen() {
  const { user, clearUser } = useAuth();
  const { dream, loading: dreamLoading } = useDream(user?.id);
  const { fireState, addLogToFire, refetch: refetchFire } = useFireState(user?.id);
  const { unusedLogs, unusedCount, totalCount, refetch: refetchLogs } = useLogs(user?.id);
  const [refreshing, setRefreshing] = React.useState(false);

  // Ref to the fire visual so we can trigger impact VFX
  const fireRef = useRef<FireVisualHandle>(null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchFire(), refetchLogs()]);
    setRefreshing(false);
  }, [refetchFire, refetchLogs]);

  const handleAddLog = async () => {
    if (unusedLogs.length === 0) return;
    try {
      await addLogToFire(unusedLogs[0].id);
      await refetchLogs();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  /** Called at the exact moment the log visually reaches the fire */
  const handleImpact = useCallback(() => {
    fireRef.current?.triggerImpact();
  }, []);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        await signOut();
        clearUser();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, !dream && !dreamLoading && styles.contentCentered]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.fire.ember}
        />
      }
    >
      {/* User info + Sign out */}
      <View style={styles.userRow}>
        <Text style={styles.userEmail} numberOfLines={1}>
          {user?.email ?? 'Not signed in'}
        </Text>
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* No dream state — prompt to create one */}
      {!dream && !dreamLoading && (
        <View style={styles.noDreamContainer}>
          <Text style={styles.noDreamEmoji}>🌙</Text>
          <Text style={styles.noDreamTitle}>What's your dream?</Text>
          <Text style={styles.noDreamSubtitle}>
            Set a goal and we'll break it into{'\n'}milestones to keep you on track.
          </Text>
          <TouchableOpacity
            style={styles.createDreamBtn}
            onPress={() => router.push('/onboarding/dream')}
            activeOpacity={0.8}
          >
            <Text style={styles.createDreamText}>Set Your Dream 🔥</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Has dream — show fire + stats */}
      {dream && (
        <>
          {/* Dream title */}
          <View style={styles.dreamBanner}>
            <Text style={styles.dreamLabel}>YOUR DREAM</Text>
            <Text style={styles.dreamTitle}>{dream.title}</Text>
          </View>

          {/* Fire visualization — with impact ref */}
          <FireVisual ref={fireRef} intensity={fireState?.intensity ?? 0} />

          {/* Throwable log — swipe to throw into fire, with impact callback */}
          <ThrowableLog
            unusedCount={unusedCount}
            onThrow={handleAddLog}
            onImpact={handleImpact}
          />

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{totalCount}</Text>
              <Text style={styles.statLabel}>Total Logs</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{unusedCount}</Text>
              <Text style={styles.statLabel}>Available</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{fireState?.intensity ?? 0}</Text>
              <Text style={styles.statLabel}>Intensity</Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  content: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    alignItems: 'center',
  },
  contentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  userEmail: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.sm,
    flex: 1,
    marginRight: Spacing.sm,
  },
  signOutBtn: {
    backgroundColor: Colors.dark.surfaceLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  signOutText: {
    color: Colors.accent.error,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  // No dream state
  noDreamContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  noDreamEmoji: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  noDreamTitle: {
    color: Colors.dark.text,
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  noDreamSubtitle: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.md,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  createDreamBtn: {
    backgroundColor: Colors.fire.ember,
    paddingHorizontal: Spacing.xl + 8,
    paddingVertical: Spacing.md + 2,
    borderRadius: BorderRadius.full,
    ...Shadows.medium,
  },
  createDreamText: {
    color: '#FFF',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  // Dream active state
  dreamBanner: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  dreamLabel: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  dreamTitle: {
    color: Colors.fire.glow,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    marginTop: Spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderRadius: 12,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    ...Shadows.small,
  },
  statValue: {
    color: Colors.fire.flame,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  statLabel: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    marginTop: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
