import { getChatOverviews } from '../../api/messages';
import type { Match } from '../../api/matches';
import { buildMatchList } from '../matches/matches';
import type { UserRole } from '../../types/domain';

export type ChatListItem = {
  match: Match;
  title: string;
  preview: string;
  unread: number;
  lastAt: string;
};

export async function buildChatList(role: UserRole): Promise<ChatListItem[]> {
  const base = await buildMatchList(role);
  if (base.length === 0) return [];

  // One row per match (last message + unread), aggregated server-side.
  const overviews = await getChatOverviews(base.map((b) => b.match.id));
  const byMatch = new Map(overviews.map((o) => [o.matchId, o]));

  return base
    .map(({ match, title }) => {
      const overview = byMatch.get(match.id);
      return {
        match,
        title,
        preview: overview?.lastBody ?? 'Say hi to start the conversation',
        unread: overview?.unread ?? 0,
        lastAt: overview?.lastAt ?? match.created_at,
      };
    })
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}
