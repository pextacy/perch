import { z } from 'zod';

// App-facing domain models as zod schemas (CLAUDE.md §4, §6). Raw row types are
// generated in database.ts; these are the validated shapes the app works with.

export const workTypeSchema = z.enum(['remote', 'hybrid', 'onsite']);
export const employmentTypeSchema = z.enum(['full_time', 'part_time', 'contract', 'hourly']);
export const senioritySchema = z.enum(['intern', 'junior', 'mid', 'senior', 'lead']);
export const userRoleSchema = z.enum(['seeker', 'employer']);
export const swipeDirSchema = z.enum(['left', 'right', 'up']);
export const swipeTargetSchema = z.enum(['job', 'seeker']);
export const jobStatusSchema = z.enum(['active', 'paused', 'closed']);
export const matchStatusSchema = z.enum(['new', 'chatting', 'expired', 'closed']);

export type WorkType = z.infer<typeof workTypeSchema>;
export type EmploymentType = z.infer<typeof employmentTypeSchema>;
export type Seniority = z.infer<typeof senioritySchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type SwipeDir = z.infer<typeof swipeDirSchema>;
export type SwipeTarget = z.infer<typeof swipeTargetSchema>;
export type JobStatus = z.infer<typeof jobStatusSchema>;
export type MatchStatus = z.infer<typeof matchStatusSchema>;

export const linkSchema = z.object({
  label: z.string(),
  url: z.string().url(),
});
export type Link = z.infer<typeof linkSchema>;

export const seekerProfileSchema = z.object({
  user_id: z.string().uuid(),
  headline: z.string(),
  bio: z.string().nullable(),
  experience_years: z.number().int().nonnegative(),
  skills: z.array(z.string()),
  seniority: senioritySchema,
  desired_salary_min: z.number().int().nullable(),
  desired_salary_max: z.number().int().nullable(),
  salary_currency: z.string(),
  salary_visible: z.boolean(),
  work_pref: workTypeSchema,
  location: z.string().nullable(),
  links: z.array(linkSchema),
  is_open: z.boolean(),
  updated_at: z.string(),
});
export type SeekerProfile = z.infer<typeof seekerProfileSchema>;

export const jobSchema = z.object({
  id: z.string().uuid(),
  company_id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  skills: z.array(z.string()),
  seniority: senioritySchema,
  work_type: workTypeSchema,
  employment_type: employmentTypeSchema,
  salary_min: z.number().int().nullable(),
  salary_max: z.number().int().nullable(),
  salary_currency: z.string(),
  location: z.string().nullable(),
  status: jobStatusSchema,
  created_at: z.string(),
});
export type Job = z.infer<typeof jobSchema>;

// The exact inputs computeFit() needs — a structural subset of the rows above,
// so the fit logic can be unit-tested without constructing full entities.
export type FitSeeker = Pick<
  SeekerProfile,
  | 'skills'
  | 'seniority'
  | 'work_pref'
  | 'desired_salary_min'
  | 'desired_salary_max'
  | 'salary_currency'
>;
export type FitJob = Pick<
  Job,
  'skills' | 'seniority' | 'work_type' | 'salary_min' | 'salary_max' | 'salary_currency'
>;

// Discover deck filters (F10). All optional; null means "no constraint".
export type DeckFilters = {
  workType: WorkType | null;
  seniority: Seniority | null;
  minSalary: number | null;
  location: string | null;
};

export const EMPTY_DECK_FILTERS: DeckFilters = {
  workType: null,
  seniority: null,
  minSalary: null,
  location: null,
};

export function activeFilterCount(filters: DeckFilters): number {
  return Object.values(filters).filter((v) => v !== null && v !== '').length;
}
