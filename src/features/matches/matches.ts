import { getCompaniesByIds } from '../../api/companies';
import { getJobsByIds } from '../../api/jobs';
import { getMatch, getMatchesForUser, type Match } from '../../api/matches';
import { getSeekerProfilesByIds } from '../../api/seekerProfiles';
import type { UserRole } from '../../types/domain';

export type MatchListItem = { match: Match; title: string; subtitle: string };
export type MatchDetail = { match: Match; jobTitle: string; counterpart: string };

export async function buildMatchList(role: UserRole): Promise<MatchListItem[]> {
  const matches = await getMatchesForUser();
  if (matches.length === 0) return [];

  const jobs = await getJobsByIds([...new Set(matches.map((m) => m.job_id))]);
  const jobMap = new Map(jobs.map((j) => [j.id, j]));
  const companies = await getCompaniesByIds([...new Set(jobs.map((j) => j.company_id))]);
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const seekerMap = new Map<string, string>();
  if (role === 'employer') {
    const seekers = await getSeekerProfilesByIds([
      ...new Set(matches.map((m) => m.seeker_user_id)),
    ]);
    for (const seeker of seekers) seekerMap.set(seeker.user_id, seeker.headline);
  }

  return matches.map((match) => {
    const job = jobMap.get(match.job_id);
    if (role === 'employer') {
      return {
        match,
        title: seekerMap.get(match.seeker_user_id) ?? 'Candidate',
        subtitle: job?.title ?? '',
      };
    }
    const company = job ? companyMap.get(job.company_id) : undefined;
    return { match, title: job?.title ?? 'Role', subtitle: company?.name ?? '' };
  });
}

export async function getMatchDetail(id: string, role: UserRole): Promise<MatchDetail | null> {
  const match = await getMatch(id);
  if (!match) return null;

  const jobs = await getJobsByIds([match.job_id]);
  const job = jobs[0];
  const jobTitle = job?.title ?? 'the role';

  if (role === 'employer') {
    const seekers = await getSeekerProfilesByIds([match.seeker_user_id]);
    return { match, jobTitle, counterpart: seekers[0]?.headline ?? 'the candidate' };
  }
  const companies = job ? await getCompaniesByIds([job.company_id]) : [];
  return { match, jobTitle, counterpart: companies[0]?.name ?? '' };
}

export type MatchBadge = { label: string; tone: 'success' | 'primary' | 'accent' | 'neutral' };

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function matchBadge(match: Match): MatchBadge {
  if (match.status === 'chatting') return { label: 'Chatting', tone: 'primary' };
  if (match.status === 'expired') return { label: 'Expired', tone: 'neutral' };
  if (match.status === 'closed') return { label: 'Closed', tone: 'neutral' };
  // status === 'new'
  if (match.expires_at) {
    const remaining = new Date(match.expires_at).getTime() - Date.now();
    // Only flag as urgently expiring while time genuinely remains; a negative
    // remaining means it already lapsed (the new→expired sweep just hasn't run yet).
    if (remaining > 0 && remaining <= ONE_DAY_MS) return { label: 'Expiring', tone: 'accent' };
  }
  return { label: 'New', tone: 'success' };
}
