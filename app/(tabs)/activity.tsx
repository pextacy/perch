import { useQuery } from '@tanstack/react-query';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMyCompany } from '../../src/api/companies';
import type { JobStatus } from '../../src/types/domain';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import type {
  EmployerActivityItem,
  SeekerActivityItem,
} from '../../src/features/activity/activity';
import { useEmployerActivity, useSeekerActivity } from '../../src/features/activity/useActivity';
import { useProfile } from '../../src/hooks/useProfile';
import { useSessionStore } from '../../src/hooks/useSession';
import { SENIORITY_LABEL, WORK_TYPE_LABEL } from '../../src/lib/format';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const STATUS_TONE: Record<JobStatus, 'success' | 'accent' | 'neutral'> = {
  active: 'success',
  paused: 'accent',
  closed: 'neutral',
};
const STATUS_LABEL: Record<JobStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  closed: 'Closed',
};

export default function ActivityScreen() {
  const profile = useProfile();
  if (profile.isLoading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  return profile.data?.role === 'employer' ? <EmployerActivity /> : <SeekerActivity />;
}

function SeekerActivity() {
  const query = useSeekerActivity();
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
          title="Couldn't load your activity"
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
          title="No interests yet"
          message="Roles you swipe right on show up here with their status."
        />
      </Screen>
    );
  }
  return (
    <Screen padded={false}>
      <Text style={styles.title}>Activity</Text>
      <FlashList
        data={items}
        keyExtractor={(item) => item.job.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }: { item: SeekerActivityItem }) => (
          <View style={styles.card}>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.job.title}
              </Text>
              <Text style={styles.cardSubtitle} numberOfLines={1}>
                {item.company?.name ?? ''} · {WORK_TYPE_LABEL[item.job.work_type]}
              </Text>
            </View>
            <Badge
              label={item.matched ? 'Matched' : 'Pending'}
              tone={item.matched ? 'success' : 'neutral'}
            />
          </View>
        )}
      />
    </Screen>
  );
}

function EmployerActivity() {
  const router = useRouter();
  const userId = useSessionStore((s) => s.session?.user.id);
  const query = useEmployerActivity();
  const company = useQuery({
    queryKey: ['company', userId],
    queryFn: () => getMyCompany(userId as string),
    enabled: Boolean(userId),
  });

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
          title="Couldn't load your roles"
          message={query.error?.message ?? 'Please try again.'}
          action={<Button title="Retry" onPress={() => query.refetch()} />}
        />
      </Screen>
    );
  }

  const items = query.data ?? [];
  const verified = company.data?.verified ?? false;

  return (
    <Screen padded={false}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Your roles</Text>
        <Button title="Post a role" onPress={() => router.push('/job/new')} />
      </View>

      {!verified ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Your company is pending verification — posting unlocks once it&apos;s verified.
          </Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No roles yet"
          message="Post your first role to start meeting interested candidates."
        />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.job.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }: { item: EmployerActivityItem }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/job/${item.job.id}`)}
              style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            >
              <View style={styles.cardText}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.job.title}
                </Text>
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                  {SENIORITY_LABEL[item.job.seniority]} · {item.interest} interested ·{' '}
                  {item.matches} {item.matches === 1 ? 'match' : 'matches'}
                </Text>
              </View>
              <Badge label={STATUS_LABEL[item.job.status]} tone={STATUS_TONE[item.job.status]} />
            </Pressable>
          )}
        />
      )}
    </Screen>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: tokens.space.lg,
  },
  notice: {
    marginHorizontal: tokens.space.lg,
    marginBottom: tokens.space.sm,
    backgroundColor: tokens.color.accentSoft,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.md,
  },
  noticeText: { ...typography.label, color: tokens.color.accentInk, lineHeight: 17 },
  list: { padding: tokens.space.lg },
  card: {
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
  cardPressed: { borderColor: tokens.color.primary },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { ...typography.title, color: tokens.color.textPrimary },
  cardSubtitle: { ...typography.body, color: tokens.color.textSecondary },
});
