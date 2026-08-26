import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { UseQueryResult } from '@tanstack/react-query';

import { getPriorityQuotaRemaining, insertSwipe, undoLastSwipe } from '../../src/api/swipes';
import { ActionBar } from '../../src/components/ActionBar';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import { SwipeCard } from '../../src/components/SwipeCard';
import { SwipeDeck, type SwipeDeckHandle } from '../../src/components/SwipeDeck';
import type { DeckCandidate, DeckJob } from '../../src/features/discover/deck';
import { FilterSheet } from '../../src/features/discover/FilterSheet';
import { useEmployerDeck, useSeekerDeck } from '../../src/features/discover/useDeck';
import { useDeckFilters } from '../../src/hooks/useDeckFilters';
import { useProfile } from '../../src/hooks/useProfile';
import { useSessionStore } from '../../src/hooks/useSession';
import {
  EMPLOYMENT_TYPE_LABEL,
  SENIORITY_LABEL,
  WORK_TYPE_LABEL,
  experienceLabel,
  formatResponseTime,
  formatSalary,
} from '../../src/lib/format';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import { activeFilterCount, type SwipeDir } from '../../src/types/domain';

export default function DiscoverScreen() {
  const profile = useProfile();

  if (profile.isLoading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (profile.data?.role === 'employer') return <EmployerDiscover />;
  return <SeekerDiscover />;
}

function SeekerDiscover() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  const query = useSeekerDeck();
  const swipe = useMutation({
    mutationFn: ({ jobId, direction }: { jobId: string; direction: SwipeDir }) =>
      insertSwipe(userId as string, 'job', jobId, direction),
    // A swipe may form a match server-side; refresh the dependent surfaces.
    // (Not the deck — that would remount and reset swipe progress.)
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['matches', userId] });
      void queryClient.invalidateQueries({ queryKey: ['chats', userId] });
      void queryClient.invalidateQueries({ queryKey: ['activity'] });
      void queryClient.invalidateQueries({ queryKey: ['priorityQuota', userId] });
    },
  });
  const undo = useUndoSwipe();
  const quota = usePriorityQuota();

  return (
    <DeckScreen<DeckJob>
      title="Discover"
      query={query}
      keyExtractor={(entry) => entry.job.id}
      onSwipe={(entry, direction) => swipe.mutate({ jobId: entry.job.id, direction })}
      swipeError={swipe.error}
      onUndo={() => undo.mutate()}
      undoError={undo.error}
      isUndoing={undo.isPending}
      priorityRemaining={quota.data}
      renderCard={(entry) => (
        <SwipeCard
          title={entry.job.title}
          subtitle={entry.company?.name}
          fit={entry.fit}
          skills={entry.job.skills}
          responseLabel={formatResponseTime(entry.responseMinutes)}
          facts={[
            {
              label: 'Salary',
              value: formatSalary(
                entry.job.salary_min,
                entry.job.salary_max,
                entry.job.salary_currency,
              ),
            },
            { label: 'Work', value: WORK_TYPE_LABEL[entry.job.work_type] },
            { label: 'Seniority', value: SENIORITY_LABEL[entry.job.seniority] },
            { label: 'Type', value: EMPLOYMENT_TYPE_LABEL[entry.job.employment_type] },
            { label: 'Location', value: entry.job.location ?? '—' },
          ]}
        />
      )}
    />
  );
}

function EmployerDiscover() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  const query = useEmployerDeck();
  const swipe = useMutation({
    mutationFn: ({
      seekerId,
      direction,
      jobId,
    }: {
      seekerId: string;
      direction: SwipeDir;
      jobId: string;
    }) => insertSwipe(userId as string, 'seeker', seekerId, direction, jobId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['matches', userId] });
      void queryClient.invalidateQueries({ queryKey: ['chats', userId] });
      void queryClient.invalidateQueries({ queryKey: ['activity'] });
      void queryClient.invalidateQueries({ queryKey: ['priorityQuota', userId] });
    },
  });
  const undo = useUndoSwipe();
  const quota = usePriorityQuota();

  return (
    <DeckScreen<DeckCandidate>
      title="Candidates"
      query={query}
      keyExtractor={(entry) => entry.seeker.user_id}
      onSwipe={(entry, direction) =>
        swipe.mutate({ seekerId: entry.seeker.user_id, direction, jobId: entry.job.id })
      }
      swipeError={swipe.error}
      onUndo={() => undo.mutate()}
      undoError={undo.error}
      isUndoing={undo.isPending}
      priorityRemaining={quota.data}
      renderCard={(entry) => {
        const facts = [
          { label: 'Seniority', value: SENIORITY_LABEL[entry.seeker.seniority] },
          { label: 'Experience', value: experienceLabel(entry.seeker.experience_years) },
          { label: 'Location', value: entry.seeker.location ?? '—' },
        ];
        if (entry.seeker.salary_visible) {
          facts.push({
            label: 'Wants',
            value: formatSalary(
              entry.seeker.desired_salary_min,
              entry.seeker.desired_salary_max,
              entry.seeker.salary_currency,
            ),
          });
        }
        return (
          <SwipeCard
            title={entry.seeker.headline}
            subtitle={`Interested in ${entry.job.title}`}
            fit={entry.fit}
            skills={entry.seeker.skills}
            facts={facts}
          />
        );
      }}
    />
  );
}

// Undo the caller's last swipe (F13), then restore the card by refetching the deck
// (the undone swipe is gone server-side, so the card reappears) and refreshing the
// surfaces a swipe can have touched.
function useUndoSwipe() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => undoLastSwipe(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['deck'] });
      void queryClient.invalidateQueries({ queryKey: ['matches', userId] });
      void queryClient.invalidateQueries({ queryKey: ['chats', userId] });
      void queryClient.invalidateQueries({ queryKey: ['activity'] });
      // An undone priority swipe returns to the daily quota.
      void queryClient.invalidateQueries({ queryKey: ['priorityQuota', userId] });
    },
  });
}

// Remaining daily priority swipes (F12), shown on the ActionBar's priority button.
function usePriorityQuota() {
  const userId = useSessionStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['priorityQuota', userId],
    queryFn: getPriorityQuotaRemaining,
    enabled: Boolean(userId),
  });
}

type DeckScreenProps<T> = {
  title: string;
  query: UseQueryResult<T[], Error>;
  keyExtractor: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onSwipe: (item: T, direction: SwipeDir) => void;
  swipeError: Error | null;
  onUndo: () => void;
  undoError: Error | null;
  isUndoing: boolean;
  priorityRemaining?: number;
};

function DeckScreen<T>({
  title,
  query,
  keyExtractor,
  renderCard,
  onSwipe,
  swipeError,
  onUndo,
  undoError,
  isUndoing,
  priorityRemaining,
}: DeckScreenProps<T>) {
  const [filterOpen, setFilterOpen] = useState(false);
  // The deck isn't refetched on swipe (that would reset progress), so once the user
  // swipes the last card the query still reports cards. Track the deck's internal
  // exhaustion so we can hide the now-dead action controls and show "caught up".
  const [exhausted, setExhausted] = useState(false);
  const filters = useDeckFilters((s) => s.filters);
  const deckRef = useRef<SwipeDeckHandle>(null);
  const filterCount = activeFilterCount(filters);

  const data = query.data ?? [];
  const deckKey = `${data.length}:${data[0] ? keyExtractor(data[0]) : 'none'}`;

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>
            {title === 'Discover' ? 'Roles for you' : 'Interested in you'}
          </Text>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          onPress={() => setFilterOpen(true)}
          style={[styles.filterButton, filterCount > 0 ? styles.filterButtonActive : null]}
        >
          <Text style={[styles.filterText, filterCount > 0 ? styles.filterTextActive : null]}>
            Filters
          </Text>
          {filterCount > 0 ? (
            <View style={styles.filterCount}>
              <Text style={styles.filterCountText}>{filterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.body}>
        {query.isLoading ? (
          <Loading />
        ) : query.isError ? (
          <EmptyState
            title="Couldn't load the deck"
            message={query.error?.message ?? 'Please try again.'}
            action={<Button title="Retry" onPress={() => query.refetch()} />}
          />
        ) : data.length === 0 ? (
          <CaughtUp onRefresh={() => query.refetch()} refreshing={query.isFetching} />
        ) : (
          <>
            <View style={styles.deckArea}>
              <SwipeDeck<T>
                key={deckKey}
                ref={deckRef}
                items={data}
                keyExtractor={keyExtractor}
                renderCard={renderCard}
                onSwipe={onSwipe}
                onExhaustedChange={setExhausted}
                onEmpty={
                  <CaughtUp onRefresh={() => query.refetch()} refreshing={query.isFetching} />
                }
              />
            </View>
            {!exhausted ? (
              <>
                {swipeError ? <Text style={styles.swipeError}>{swipeError.message}</Text> : null}
                {undoError ? <Text style={styles.swipeError}>{undoError.message}</Text> : null}
                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Undo last swipe"
                    disabled={isUndoing}
                    onPress={onUndo}
                    style={({ pressed }) => [
                      styles.undoButton,
                      pressed && !isUndoing ? styles.undoPressed : null,
                      isUndoing ? styles.undoDisabled : null,
                    ]}
                  >
                    <Text style={styles.undoText}>{isUndoing ? '…' : '↩'}</Text>
                  </Pressable>
                  <ActionBar
                    onAction={(direction) => deckRef.current?.swipe(direction)}
                    priorityRemaining={priorityRemaining}
                  />
                  <View style={styles.undoSpacer} />
                </View>
              </>
            ) : null}
          </>
        )}
      </View>

      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
    </Screen>
  );
}

function CaughtUp({ onRefresh, refreshing }: { onRefresh: () => void; refreshing: boolean }) {
  return (
    <EmptyState
      title="You're all caught up"
      message="No more cards right now. Adjust filters or check back soon."
      action={
        <Button title="Refresh" variant="secondary" loading={refreshing} onPress={onRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: tokens.space.lg,
    paddingTop: tokens.space.sm,
    paddingBottom: tokens.space.sm,
  },
  eyebrow: { ...typography.eyebrow, color: tokens.color.textFaint, marginBottom: 2 },
  title: { ...typography.hero, color: tokens.color.textPrimary },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.xs + 2,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  },
  filterButtonActive: {
    borderColor: tokens.color.primary,
    backgroundColor: tokens.color.primarySoft,
  },
  filterText: { ...typography.label, color: tokens.color.textSecondary },
  filterTextActive: { color: tokens.color.primaryDark },
  filterCount: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: tokens.space.xs,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: { ...typography.label, fontSize: 11, color: tokens.color.onPrimary },
  body: { flex: 1, paddingHorizontal: tokens.space.lg, paddingBottom: tokens.space.md },
  deckArea: { flex: 1, marginVertical: tokens.space.md },
  swipeError: { ...typography.label, color: tokens.color.danger, textAlign: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  // Keeps the action buttons centered while the undo control sits to their left.
  undoSpacer: { width: 44 },
  undoButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  },
  undoPressed: { opacity: 0.7 },
  undoDisabled: { opacity: 0.4 },
  undoText: { ...typography.title, color: tokens.color.textSecondary },
});
