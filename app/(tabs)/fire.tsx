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
  const { dream, loading: dreamLoading, removeDream, refetch: refetchDream } = useDream(user?.id);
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

  const handleResetDream = () => {
    Alert.alert(
      'Change Dream',
      'This will delete your current dream, milestones, and fire progress. Start fresh?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Over',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeDream();
              await refetchDream();
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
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
          <Text style={styles.noDreamEmoji}>🔥</Text>
          <Text style={styles.noDreamTitle}>Your fire starts here</Text>
          <Text style={styles.noDreamSubtitle}>
            Tell us the dream that matters most to you.{`\n`}We'll help you tend it.
          </Text>

          <TouchableOpacity
            style={styles.createDreamBtn}
            onPress={() => router.push('/onboarding/dream')}
            activeOpacity={0.8}
          >
            <Text style={styles.createDreamText}>Set Your Dream →</Text>
          </TouchableOpacity>

          {/* How it works */}
          <View style={styles.howItWorks}>
            <Text style={styles.howTitle}>How FireKeepr works</Text>

            <View style={styles.howStep}>
              <Text style={styles.howStepNum}>1</Text>
              <View style={styles.howStepContent}>
                <Text style={styles.howStepTitle}>Find the spark</Text>
                <Text style={styles.howStepDesc}>Tell us your dream — AI breaks it into milestones sized to your life.</Text>
              </View>
            </View>

            <View style={styles.howStep}>
              <Text style={styles.howStepNum}>2</Text>
              <View style={styles.howStepContent}>
                <Text style={styles.howStepTitle}>Earn logs</Text>
                <Text style={styles.howStepDesc}>Complete milestones and log daily progress to earn 🪵 logs.</Text>
              </View>
            </View>

            <View style={styles.howStep}>
              <Text style={styles.howStepNum}>3</Text>
              <View style={styles.howStepContent}>
                <Text style={styles.howStepTitle}>Tend the fire</Text>
                <Text style={styles.howStepDesc}>Flick logs into your fire to watch it grow. Skip a day and it dims — but it never dies.</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Has dream — show fire + stats */}
      {dream && (
        <>
          {/* Dream title */}
          <View style={styles.dreamBanner}>
            <Text style={styles.dreamLabel}>YOUR DREAM</Text>
            <Text style={styles.dreamTitle}>{dream.title}</Text>
            <TouchableOpacity onPress={handleResetDream} activeOpacity={0.7}>
              <Text style={styles.changeDreamLink}>Change dream</Text>
            </TouchableOpacity>
          </View>

          {/* Fire visualization — uses display_intensity (with decay) */}
          <FireVisual ref={fireRef} intensity={fireState?.display_intensity ?? fireState?.intensity ?? 0} />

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
              <Text style={styles.statValue}>{fireState?.display_intensity ?? fireState?.intensity ?? 0}</Text>
              <Text style={styles.statLabel}>Fire</Text>
            </View>
          </View>

          {/* Rules of the fire */}
          <View style={styles.rulesCard}>
            <Text style={styles.rulesTitle}>🔥 Rules of the Fire</Text>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleBullet}>🪵</Text>
              <Text style={styles.ruleText}>Complete milestones → earn logs</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleBullet}>↑</Text>
              <Text style={styles.ruleText}>Flick logs into the fire to grow it</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleBullet}>📝</Text>
              <Text style={styles.ruleText}>Journal daily to stay connected</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleBullet}>💤</Text>
              <Text style={styles.ruleText}>Skip a day, the fire dims — but never dies</Text>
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
  // How it works section
  howItWorks: {
    width: '100%',
    marginTop: Spacing.xxl,
    paddingTop: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  howTitle: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  howStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  howStepNum: {
    color: Colors.fire.ember,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    width: 32,
    height: 32,
    textAlign: 'center',
    lineHeight: 32,
    borderRadius: 16,
    backgroundColor: Colors.fire.ember + '20',
    overflow: 'hidden',
    marginRight: Spacing.md,
  },
  howStepContent: {
    flex: 1,
  },
  howStepTitle: {
    color: Colors.dark.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    marginBottom: 2,
  },
  howStepDesc: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.sm,
    lineHeight: 20,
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
  changeDreamLink: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    marginTop: Spacing.sm,
    textDecorationLine: 'underline',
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
  // Rules of the fire card
  rulesCard: {
    marginTop: Spacing.xl,
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    width: '100%',
    maxWidth: 400,
  },
  rulesTitle: {
    color: Colors.fire.glow,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  ruleBullet: {
    fontSize: 14,
    width: 24,
    textAlign: 'center',
    marginRight: Spacing.sm,
  },
  ruleText: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.sm,
    flex: 1,
  },
});
