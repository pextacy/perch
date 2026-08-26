import type { FitJob, FitSeeker, Seniority } from '../types/domain';

// Real, deterministic fit score (PRD §11, DOCS §9). Computed on read from live
// columns — never stored as a constant, never randomized (CLAUDE §0.2, §6).
//
//   fit = round(
//       0.45 * skill_overlap        // |seeker.skills ∩ job.skills| / |job.skills|
//     + 0.20 * seniority_match      // exact = 1, adjacent = 0.5, else 0
//     + 0.20 * work_type_match      // matches seeker work preference = 1, else 0
//     + 0.15 * salary_compatibility // ranges overlap = 1, near miss = 0.5, else 0
//   ) * 100

const SENIORITY_ORDER: readonly Seniority[] = ['intern', 'junior', 'mid', 'senior', 'lead'];

/** Case-insensitive intersection of two skill lists, returning the matched skills. */
export function intersection(a: string[], b: string[]): string[] {
  const normalized = new Set(a.map((s) => s.trim().toLowerCase()));
  return b.filter((s) => normalized.has(s.trim().toLowerCase()));
}

/** Exact seniority = 1, one level apart = 0.5, otherwise 0. */
export function seniorityScore(seeker: Seniority, job: Seniority): number {
  const a = SENIORITY_ORDER.indexOf(seeker);
  const b = SENIORITY_ORDER.indexOf(job);
  if (a === -1 || b === -1) return 0;
  const distance = Math.abs(a - b);
  if (distance === 0) return 1;
  if (distance === 1) return 0.5;
  return 0;
}

/**
 * Salary compatibility:
 *  - seeker stated no expectation  → 1 (no constraint)
 *  - job posted no range           → 0.5 (cannot assess)
 *  - ranges overlap                → 1
 *  - disjoint but within 15% of the seeker's low bound → 0.5 (near miss)
 *  - otherwise                     → 0
 */
export function salaryScore(seeker: FitSeeker, job: FitJob): number {
  const sMin = seeker.desired_salary_min;
  const sMax = seeker.desired_salary_max;
  const jMin = job.salary_min;
  const jMax = job.salary_max;

  if (sMin === null && sMax === null) return 1;
  if (jMin === null && jMax === null) return 0.5;
  // Different currencies aren't comparable as raw numbers — treat as unknown.
  if (seeker.salary_currency !== job.salary_currency) return 0.5;

  // Each side has at least one bound here (both-null cases returned above). An open
  // bound extends to the extreme — a "100k+" seeker (max null) must still match a
  // job paying well above the floor, so the missing bound is +∞, not a mirror of the
  // stated bound (which would collapse the range to a single point).
  const seekerLow = sMin ?? 0;
  const seekerHigh = sMax ?? Number.POSITIVE_INFINITY;
  const jobLow = jMin ?? 0;
  const jobHigh = jMax ?? Number.POSITIVE_INFINITY;

  const overlapLow = Math.max(seekerLow, jobLow);
  const overlapHigh = Math.min(seekerHigh, jobHigh);
  if (overlapHigh >= overlapLow) return 1;

  const gap = overlapLow - overlapHigh;
  // Base the near-miss tolerance on the seeker's stated floor (fall back to the job's
  // floor for a max-only seeker), never on the synthetic 0 above.
  const tolerance = 0.15 * Math.max(sMin ?? jobLow, 1);
  return gap <= tolerance ? 0.5 : 0;
}

/** Skill overlap as a fraction of the job's required skills (0 when the job lists none). */
export function skillOverlapScore(seeker: FitSeeker, job: FitJob): number {
  if (job.skills.length === 0) return 0;
  return intersection(seeker.skills, job.skills).length / job.skills.length;
}

/** The composite 0–100 fit score for a seeker against a job. */
export function computeFit(seeker: FitSeeker, job: FitJob): number {
  const skillOverlap = skillOverlapScore(seeker, job);
  const seniorityMatch = seniorityScore(seeker.seniority, job.seniority);
  const workTypeMatch = seeker.work_pref === job.work_type ? 1 : 0;
  const salaryCompat = salaryScore(seeker, job);

  return Math.round(
    (0.45 * skillOverlap + 0.2 * seniorityMatch + 0.2 * workTypeMatch + 0.15 * salaryCompat) * 100,
  );
}
