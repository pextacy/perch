import {
  getCompaniesByIds,
  getCompanyResponseMinutes,
  getMyCompany,
  type Company,
} from '../../api/companies';
import { getActiveJobsForSeeker, getCompanyJobs, type Job } from '../../api/jobs';
import {
  getMySeekerProfile,
  getSeekerProfilesByIds,
  type SeekerProfile,
} from '../../api/seekerProfiles';
import { getInterestSwipesOnJobs, getSwipedTargetIds } from '../../api/swipes';
import { computeFit } from '../../lib/fit';
import type { DeckFilters } from '../../types/domain';

export type DeckJob = {
  job: Job;
  company: Company | null;
  fit: number;
  responseMinutes: number | null;
};
export type DeckCandidate = { seeker: SeekerProfile; job: Job; fit: number };

/**
 * Visibility balancing (PRD §16, MVP heuristic): after ranking by fit, spread
 * cards so the same company doesn't appear back-to-back, giving smaller employers
 * exposure instead of letting one company dominate the top of the deck.
 * Deterministic. (Popularity-aware balancing is a server-side follow-up.)
 */
function spreadByCompany(deck: DeckJob[]): DeckJob[] {
  const buckets = new Map<string, DeckJob[]>();
  for (const entry of deck) {
    const list = buckets.get(entry.job.company_id) ?? [];
    list.push(entry);
    buckets.set(entry.job.company_id, list);
  }
  const queues = [...buckets.values()];
  const result: DeckJob[] = [];
  let remaining = deck.length;
  while (remaining > 0) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next) {
        result.push(next);
        remaining -= 1;
      }
    }
  }
  return result;
}

export async function buildSeekerDeck(userId: string, filters: DeckFilters): Promise<DeckJob[]> {
  const seeker = await getMySeekerProfile(userId);
  if (!seeker) return [];

  const jobs = await getActiveJobsForSeeker(filters);
  if (jobs.length === 0) return [];

  const companyIds = [...new Set(jobs.map((j) => j.company_id))];
  const [companies, responseMinutes] = await Promise.all([
    getCompaniesByIds(companyIds),
    getCompanyResponseMinutes(companyIds),
  ]);
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const ranked = jobs
    .map((job) => ({
      job,
      company: companyMap.get(job.company_id) ?? null,
      fit: computeFit(seeker, job),
      responseMinutes: responseMinutes.get(job.company_id) ?? null,
    }))
    .sort((a, b) => b.fit - a.fit || b.job.created_at.localeCompare(a.job.created_at));

  return spreadByCompany(ranked);
}

function passesCandidateFilters(seeker: SeekerProfile, filters: DeckFilters): boolean {
  if (filters.workType && seeker.work_pref !== filters.workType) return false;
  if (filters.seniority && seeker.seniority !== filters.seniority) return false;
  if (
    filters.location &&
    !(seeker.location ?? '').toLowerCase().includes(filters.location.toLowerCase())
  ) {
    return false;
  }
  if (filters.minSalary != null) {
    const top = seeker.desired_salary_max ?? seeker.desired_salary_min;
    if (top != null && top < filters.minSalary) return false;
  }
  return true;
}

export async function buildEmployerDeck(
  userId: string,
  filters: DeckFilters,
): Promise<DeckCandidate[]> {
  const company = await getMyCompany(userId);
  if (!company) return [];

  const jobs = await getCompanyJobs(company.id);
  if (jobs.length === 0) return [];
  const jobMap = new Map(jobs.map((j) => [j.id, j]));

  const interest = await getInterestSwipesOnJobs(jobs.map((j) => j.id));
  const alreadySwiped = new Set(await getSwipedTargetIds(userId, 'seeker'));

  // One context job per candidate: the most recent job they showed interest in.
  const bySeeker = new Map<string, { jobId: string; createdAt: string }>();
  for (const swipe of interest) {
    if (alreadySwiped.has(swipe.actor_user_id)) continue;
    const prev = bySeeker.get(swipe.actor_user_id);
    if (!prev || swipe.created_at > prev.createdAt) {
      bySeeker.set(swipe.actor_user_id, { jobId: swipe.target_id, createdAt: swipe.created_at });
    }
  }

  const seekers = await getSeekerProfilesByIds([...bySeeker.keys()]);

  return seekers
    .filter((seeker) => passesCandidateFilters(seeker, filters))
    .flatMap((seeker) => {
      const context = bySeeker.get(seeker.user_id);
      const job = context ? jobMap.get(context.jobId) : undefined;
      // Drop candidates whose context job is missing instead of casting undefined to
      // Job — keeps the type honest and surfaces a sourcing regression as empty deck.
      if (!job) return [];
      return [{ seeker, job, fit: computeFit(seeker, job) }];
    })
    .sort((a, b) => b.fit - a.fit);
}
