import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import type { ChatListItem } from '../../src/features/chat/chat';
import { useChats } from '../../src/features/chat/useChats';
import { formatRelativeTime } from '../../src/lib/format';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ChatsScreen() {
  const router = useRouter();
  const query = useChats();

  if (query.isLoading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (query.isError) {
    return (
      <Screen>
        <EmptyState
          title="Couldn't load chats"
          message={query.error?.message ?? 'Please try again.'}
          action={<Button title="Retry" onPress={() => query.refetch()} />}
        />
      </Screen>
    );
  }

  const items = query.data ?? [];
  if (items.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="No conversations yet"
          message="Match with someone and your chats will appear here."
        />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <Text style={styles.title}>Chats</Text>
      <FlashList
        data={items}
        keyExtractor={(item) => item.match.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ChatRow item={item} onPress={() => router.push(`/chat/${item.match.id}`)} />
        )}
      />
    </Screen>
  );
}

function ChatRow({ item, onPress }: { item: ChatListItem; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text
          style={[styles.preview, item.unread > 0 ? styles.previewUnread : null]}
          numberOfLines={1}
        >
          {item.preview}
        </Text>
      </View>
      <View style={styles.meta}>
        <Text style={styles.time}>{formatRelativeTime(item.lastAt)}</Text>
        {item.unread > 0 ? (
          <View style={styles.unread}>
            <Text style={styles.unreadText}>{item.unread}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.hero,
    color: tokens.color.textPrimary,
    paddingHorizontal: tokens.space.lg,
    paddingTop: tokens.space.sm,
    paddingBottom: tokens.space.sm,
  },
  list: { padding: tokens.space.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    paddingVertical: tokens.space.md,
    borderBottomWidth: 1,
    borderBottomColor: tokens.color.border,
  },
  rowPressed: { opacity: 0.6 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { ...typography.title, color: tokens.color.textPrimary },
  preview: { ...typography.body, color: tokens.color.textSecondary },
  previewUnread: { color: tokens.color.textPrimary, fontWeight: '600' },
  meta: { alignItems: 'flex-end', gap: tokens.space.xs },
  time: { ...typography.label, color: tokens.color.textFaint },
  unread: {
    minWidth: 22,
    height: 22,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.space.xs,
  },
  unreadText: { ...typography.label, color: tokens.color.onPrimary },
});
