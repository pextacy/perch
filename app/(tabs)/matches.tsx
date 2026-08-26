import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import { matchBadge, type MatchListItem } from '../../src/features/matches/matches';
import { useMatches } from '../../src/features/matches/useMatches';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function MatchesScreen() {
  const router = useRouter();
  const query = useMatches();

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
          title="Couldn't load matches"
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
          title="No matches yet"
          message="When you and the other side both swipe right, your match shows up here."
        />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <Text style={styles.title}>Matches</Text>
      <FlashList
        data={items}
        keyExtractor={(item) => item.match.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MatchRow item={item} onPress={() => router.push(`/match/${item.match.id}`)} />
        )}
      />
    </Screen>
  );
}

function MatchRow({ item, onPress }: { item: MatchListItem; onPress: () => void }) {
  const badge = matchBadge(item.match);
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
        {item.subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {item.subtitle}
          </Text>
        ) : null}
      </View>
      <Badge label={badge.label} tone={badge.tone} />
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
    justifyContent: 'space-between',
    gap: tokens.space.md,
    backgroundColor: tokens.color.surface,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    padding: tokens.space.md,
    marginBottom: tokens.space.sm,
  },
  rowPressed: { borderColor: tokens.color.primary },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { ...typography.title, color: tokens.color.textPrimary },
  rowSubtitle: { ...typography.body, color: tokens.color.textSecondary },
});
