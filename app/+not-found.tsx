import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Link, Stack } from 'expo-router';
import { Colors, FontSize, FontWeight, Spacing } from '@/src/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text style={styles.emoji}>🔥</Text>
        <Text style={styles.title}>Page not found</Text>
        <Link href="/(tabs)/fire" style={styles.link}>
          <Text style={styles.linkText}>Go back to your fire →</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.dark.background, padding: Spacing.xl },
  emoji: { fontSize: 48, marginBottom: Spacing.md },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.dark.text },
  link: { marginTop: Spacing.lg, paddingVertical: Spacing.md },
  linkText: { fontSize: FontSize.md, color: Colors.fire.ember, fontWeight: FontWeight.medium },
});
