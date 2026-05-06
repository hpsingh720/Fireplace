// ============================================================
// Daily Entry Input Component
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../constants/theme';

interface DailyEntryInputProps {
  onSubmit: (text: string) => Promise<void>;
  disabled?: boolean;
}

export function DailyEntryInput({ onSubmit, disabled }: DailyEntryInputProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim() || loading) return;
    try {
      setLoading(true);
      await onSubmit(text.trim());
      setText('');
    } catch (err) {
      // Error handled by parent
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.label}>How did today go?</Text>
        <Text style={styles.hint}>Your coach will respond — and the fire remembers.</Text>
        <TextInput
          style={styles.input}
          placeholder="I worked on..."
          placeholderTextColor={Colors.dark.textMuted}
          value={text}
          onChangeText={setText}
          multiline
          numberOfLines={4}
          editable={!disabled && !loading}
          textAlignVertical="top"
        />
        <TouchableOpacity
          style={[styles.button, (!text.trim() || loading) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={!text.trim() || loading || disabled}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.buttonText}>Log Progress ✨</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.md,
  },
  label: {
    color: Colors.dark.text,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    marginBottom: 2,
  },
  hint: {
    color: Colors.dark.textMuted,
    fontSize: FontSize.xs,
    fontStyle: 'italic',
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.dark.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    color: Colors.dark.text,
    fontSize: FontSize.md,
    minHeight: 120,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: Spacing.md,
  },
  button: {
    backgroundColor: Colors.fire.ember,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    ...Shadows.small,
  },
  buttonDisabled: {
    backgroundColor: Colors.dark.surfaceLight,
    shadowOpacity: 0,
  },
  buttonText: {
    color: '#FFF',
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
