// ============================================================
// Dream Onboarding – Chat-based goal setup
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '@/src/constants/theme';
import { ChatBubble } from '@/src/components/ChatBubble';
import { useAuth } from '@/src/hooks/useAuth';
import { useDream } from '@/src/hooks/useDream';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: '1',
    text: "Hey! I'm your Fireplace guide 🔥\n\nWhat's a dream or goal you'd like to work toward?",
    isUser: false,
  },
];

export default function DreamOnboarding() {
  const { user } = useAuth();
  const { createDream } = useDream(user?.id);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [step, setStep] = useState<'dream' | 'confirm' | 'generating' | 'done'>('dream');
  const [dreamTitle, setDreamTitle] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const msgCounter = useRef(100);
  const addMessage = (text: string, isUser: boolean) => {
    msgCounter.current += 1;
    const msg: Message = { id: `msg-${msgCounter.current}-${Date.now()}`, text, isUser };
    setMessages((prev) => [...prev, msg]);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');

    if (step === 'dream') {
      addMessage(text, true);
      setDreamTitle(text);
      setTimeout(() => {
        addMessage(
          `"${text}" — I love that! 🌟\n\nShould I break this down into milestones for you?`,
          false
        );
        setStep('confirm');
      }, 600);
    } else if (step === 'confirm') {
      addMessage(text, true);
      const lower = text.toLowerCase();

      if (lower.includes('yes') || lower.includes('yeah') || lower.includes('sure') || lower.includes('go') || lower.includes('do it')) {
        setStep('generating');
        addMessage('Creating your milestones... ✨', false);

        try {
          await createDream(dreamTitle);
          setStep('done');
          addMessage(
            "Your dream is set and milestones are ready! 🎉\n\nHere's how it works:\n\n🪵 Complete milestones → earn logs\n↑ Flick logs into the fire → grow it\n📝 Journal daily → stay connected\n💤 Skip a day → fire dims (but never dies)\n\nHead to your fire — it's waiting for its first log!",
            false
          );
          // Navigate to main app after enough time to read
          setTimeout(() => {
            router.replace('/(tabs)/fire');
          }, 4000);
        } catch (err: any) {
          addMessage(`Oops, something went wrong: ${err.message}. Try again?`, false);
          setStep('confirm');
        }
      } else if (lower.includes('no') || lower.includes('change') || lower.includes('different')) {
        addMessage("No worries! What's your dream or goal?", false);
        setStep('dream');
        setDreamTitle('');
      } else {
        addMessage("Just say 'yes' to generate milestones, or 'no' to change your dream!", false);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Set Your Dream</Text>
        <Text style={styles.headerSubtitle}>Tell us what you're working toward</Text>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatBubble message={item.text} isUser={item.isUser} />
        )}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {/* Input */}
      {step !== 'generating' && step !== 'done' && (
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder={step === 'dream' ? 'e.g. Get fit, Start a business...' : 'Yes / No'}
            placeholderTextColor={Colors.dark.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!input.trim()}
          >
            <Text style={styles.sendButtonText}>→</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 'generating' && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={Colors.fire.ember} size="large" />
          <Text style={styles.loadingText}>AI is crafting your milestones...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  headerTitle: {
    color: Colors.dark.text,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  headerSubtitle: {
    color: Colors.dark.textSecondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.xs,
  },
  messageList: {
    paddingVertical: Spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    backgroundColor: Colors.dark.surface,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.dark.surfaceLight,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    color: Colors.dark.text,
    fontSize: FontSize.md,
    marginRight: Spacing.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.fire.ember,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.small,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.dark.surfaceLight,
  },
  sendButtonText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: FontWeight.bold,
  },
  loadingContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  loadingText: {
    color: Colors.fire.flame,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    marginTop: Spacing.md,
  },
});
