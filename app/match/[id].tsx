import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '../../src/components/BrandMark';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import { getMatchDetail } from '../../src/features/matches/matches';
import { useProfile } from '../../src/hooks/useProfile';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const profile = useProfile();
  const role = profile.data?.role;

  const query = useQuery({
    queryKey: ['matchDetail', id, role],
    queryFn: () => getMatchDetail(id, role as 'seeker' | 'employer'),
    enabled: Boolean(id) && Boolean(role),
  });

  if (query.isLoading || !role) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen>
        <EmptyState
          title="Match not found"
          message={query.error?.message ?? 'This match is no longer available.'}
          action={<Button title="Close" variant="secondary" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const { jobTitle, counterpart, match } = query.data;
  const isSeeker = role === 'seeker';
  const goToThread = () => router.replace(`/chat/${match.id}`);

  return (
    <Screen>
      <View style={styles.body}>
        <View style={styles.mark}>
          <BrandMark size={60} />
        </View>
        <Text style={styles.kicker}>It&apos;s a match</Text>
        <Text style={styles.headline}>{counterpart}</Text>
        <Text style={styles.role}>{jobTitle}</Text>
        <Text style={styles.message}>
          {isSeeker
            ? 'You both swiped right. Break the ice — you send the first message.'
            : `${counterpart} swiped right on your role. They message first; you'll see it in Chats.`}
        </Text>
      </View>

      <View style={styles.actions}>
        {isSeeker ? (
          <Button title="Send the first message" onPress={goToThread} />
        ) : (
          <Button title="Open chat" onPress={goToThread} />
        )}
        <Button title="Keep swiping" variant="secondary" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'center', gap: tokens.space.sm },
  mark: {
    width: 96,
    height: 96,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.space.lg,
  },
  kicker: { ...typography.eyebrow, color: tokens.color.primary },
  headline: { ...typography.hero, color: tokens.color.textPrimary },
  role: { ...typography.title, color: tokens.color.textSecondary, marginBottom: tokens.space.sm },
  message: { ...typography.body, color: tokens.color.textSecondary },
  actions: { gap: tokens.space.md, paddingBottom: tokens.space.lg },
});
