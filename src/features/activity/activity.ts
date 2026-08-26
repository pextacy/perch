import { getCompaniesByIds, getMyCompany, type Company } from '../../api/companies';
import { getCompanyJobs, getJobsByIds, type Job } from '../../api/jobs';
import { getMatchesForUser } from '../../api/matches';
import { getInterestSwipesOnJobs, getMyInterestedJobIds } from '../../api/swipes';

export type SeekerActivityItem = { job: Job; company: Company | null; matched: boolean };
export type EmployerActivityItem = { job: Job; interest: number; matches: number };

export async function buildSeekerActivity(userId: string): Promise<SeekerActivityItem[]> {
  const jobIds = await getMyInterestedJobIds(userId);
  if (jobIds.length === 0) return [];

  const jobs = await getJobsByIds(jobIds);
  const companies = await getCompaniesByIds([...new Set(jobs.map((j) => j.company_id))]);
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const matchedJobIds = new Set((await getMatchesForUser()).map((m) => m.job_id));

  return jobs
    .map((job) => ({
      job,
      company: companyMap.get(job.company_id) ?? null,
      matched: matchedJobIds.has(job.id),
    }))
    .sort((a, b) => Number(b.matched) - Number(a.matched));
}

export async function buildEmployerActivity(userId: string): Promise<EmployerActivityItem[]> {
  const company = await getMyCompany(userId);
  if (!company) return [];

  const jobs = await getCompanyJobs(company.id);
  if (jobs.length === 0) return [];

  const interest = await getInterestSwipesOnJobs(jobs.map((j) => j.id));
  const interestByJob = new Map<string, number>();
  for (const swipe of interest) {
    interestByJob.set(swipe.target_id, (interestByJob.get(swipe.target_id) ?? 0) + 1);
  }

  const matchesByJob = new Map<string, number>();
  for (const match of await getMatchesForUser()) {
    matchesByJob.set(match.job_id, (matchesByJob.get(match.job_id) ?? 0) + 1);
  }

  return jobs.map((job) => ({
    job,
    interest: interestByJob.get(job.id) ?? 0,
    matches: matchesByJob.get(job.id) ?? 0,
  }));
}
