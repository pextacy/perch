import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { markThreadRead, sendMessage, type Message } from '../../src/api/messages';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { getMatchDetail } from '../../src/features/matches/matches';
import { appendThreadMessage, useThread } from '../../src/features/chat/useThread';
import { useProfile } from '../../src/hooks/useProfile';
import { useSessionStore } from '../../src/hooks/useSession';
import { formatClock } from '../../src/lib/format';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ChatThreadScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const userId = useSessionStore((s) => s.session?.user.id);
  const profile = useProfile();
  const role = profile.data?.role;
  const queryClient = useQueryClient();

  const detail = useQuery({
    queryKey: ['matchDetail', matchId, role],
    queryFn: () => getMatchDetail(matchId, role as 'seeker' | 'employer'),
    enabled: Boolean(matchId) && Boolean(role),
  });

  const thread = useThread(matchId);
  const messages = thread.messages;
  const messageCount = messages.length;
  const newestId = messages[messageCount - 1]?.id;

  const [text, setText] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  // Mark incoming messages read whenever the thread opens or grows.
  useEffect(() => {
    if (!matchId || !userId || messageCount === 0) return;
    void markThreadRead(matchId, userId)
      .then(() => queryClient.invalidateQueries({ queryKey: ['chats', userId] }))
      .catch(() => {});
  }, [matchId, userId, messageCount, queryClient]);

  // Scroll to the bottom only when the NEWEST message changes (initial load or a new
  // message) — never when older pages are prepended, which must keep their position.
  useEffect(() => {
    if (newestId) scrollRef.current?.scrollToEnd({ animated: true });
  }, [newestId]);

  const send = useMutation({
    mutationFn: (body: string) => sendMessage(matchId, userId as string, body),
    onSuccess: (message) => {
      appendThreadMessage(queryClient, matchId, message);
      setText('');
      queryClient.invalidateQueries({ queryKey: ['chats', userId] });
    },
  });

  if (!role || thread.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loading />
      </SafeAreaView>
    );
  }

  if (thread.isError) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Couldn't load this conversation"
          message={thread.error instanceof Error ? thread.error.message : 'Please try again.'}
          action={<Button title="Retry" onPress={() => thread.refetch()} />}
        />
      </SafeAreaView>
    );
  }

  const counterpart = detail.data?.counterpart ?? '';
  const jobTitle = detail.data?.jobTitle ?? '';
  // Seeker-first (PRD §6): the employer cannot open the conversation. The DB also
  // enforces this; the UI just avoids a guaranteed failure.
  const composerLocked = role === 'employer' && messageCount === 0;

  const handleSend = () => {
    const body = text.trim();
    if (!body || send.isPending) return;
    send.mutate(body);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
        >
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {counterpart}
          </Text>
          {jobTitle ? (
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {jobTitle}
            </Text>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        {messageCount === 0 ? (
          <EmptyState
            title="Say hi"
            message={
              role === 'seeker'
                ? 'Send the first message to get the conversation going.'
                : `${counterpart || 'They'} will send the first message.`
            }
          />
        ) : (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
          >
            {thread.hasOlder ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Load earlier messages"
                disabled={thread.isLoadingOlder}
                onPress={() => thread.loadOlder()}
                style={({ pressed }) => [styles.loadEarlier, pressed ? styles.sendPressed : null]}
              >
                <Text style={styles.loadEarlierText}>
                  {thread.isLoadingOlder ? 'Loading…' : 'Load earlier messages'}
                </Text>
              </Pressable>
            ) : null}
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                mine={message.sender_user_id === userId}
              />
            ))}
          </ScrollView>
        )}

        {composerLocked ? (
          <View style={styles.lockedBar}>
            <Text style={styles.lockedText}>
              {counterpart || 'The seeker'} messages first — you&apos;ll be able to reply here.
            </Text>
          </View>
        ) : (
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Message"
              placeholderTextColor={tokens.color.textFaint}
              multiline
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              onPress={handleSend}
              disabled={!text.trim() || send.isPending}
              style={({ pressed }) => [
                styles.sendButton,
                !text.trim() || send.isPending ? styles.sendDisabled : null,
                pressed ? styles.sendPressed : null,
              ]}
            >
              <Text style={styles.sendText}>Send</Text>
            </Pressable>
          </View>
        )}
        {send.isError ? (
          <Text style={styles.error}>
            {send.error instanceof Error ? send.error.message : 'Could not send'}
          </Text>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MessageBubble({ message, mine }: { message: Message; mine: boolean }) {
  return (
    <View style={[styles.bubbleRow, mine ? styles.bubbleRowMine : styles.bubbleRowTheirs]}>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
        <Text style={[styles.bubbleText, mine ? styles.bubbleTextMine : styles.bubbleTextTheirs]}>
          {message.body}
        </Text>
        <Text style={[styles.bubbleTime, mine ? styles.bubbleTimeMine : styles.bubbleTimeTheirs]}>
          {formatClock(message.created_at)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
    borderBottomWidth: 1,
    borderBottomColor: tokens.color.border,
  },
  back: { ...typography.body, color: tokens.color.primary, fontWeight: '600' },
  headerText: { flex: 1 },
  headerTitle: { ...typography.title, color: tokens.color.textPrimary },
  headerSubtitle: { ...typography.label, color: tokens.color.textSecondary },
  list: { padding: tokens.space.lg },
  loadEarlier: {
    alignSelf: 'center',
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.sm,
    marginBottom: tokens.space.md,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  },
  loadEarlierText: { ...typography.label, color: tokens.color.textSecondary },
  bubbleRow: { marginBottom: tokens.space.sm, flexDirection: 'row' },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubbleRowTheirs: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: tokens.radius.lg, padding: tokens.space.md, gap: 2 },
  bubbleMine: { backgroundColor: tokens.color.primary, borderBottomRightRadius: tokens.radius.sm },
  bubbleTheirs: {
    backgroundColor: tokens.color.surfaceAlt,
    borderBottomLeftRadius: tokens.radius.sm,
  },
  bubbleText: { ...typography.body },
  bubbleTextMine: { color: tokens.color.onPrimary },
  bubbleTextTheirs: { color: tokens.color.textPrimary },
  bubbleTime: { ...typography.label, alignSelf: 'flex-end' },
  bubbleTimeMine: { color: tokens.color.onPrimary, opacity: 0.8 },
  bubbleTimeTheirs: { color: tokens.color.textFaint },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border,
  },
  input: {
    ...typography.body,
    flex: 1,
    maxHeight: 120,
    color: tokens.color.textPrimary,
    backgroundColor: tokens.color.surface,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.lg,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
  },
  sendButton: {
    minHeight: 44,
    paddingHorizontal: tokens.space.lg,
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendPressed: { opacity: 0.85 },
  sendDisabled: { opacity: 0.4 },
  sendText: { ...typography.body, color: tokens.color.onPrimary, fontWeight: '700' },
  lockedBar: {
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  },
  lockedText: { ...typography.label, color: tokens.color.textSecondary, textAlign: 'center' },
  error: {
    ...typography.label,
    color: tokens.color.danger,
    textAlign: 'center',
    paddingBottom: tokens.space.sm,
  },
});
