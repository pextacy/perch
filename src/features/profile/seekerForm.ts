import { z } from 'zod';

import type { SeekerProfile, SeekerProfileInput } from '../../api/seekerProfiles';
import type { Seniority, WorkType } from '../../types/domain';

const numeric = z.string().regex(/^\d*$/, 'Numbers only');
// Upper bounds keep absurd values out of the DB (an int4 column overflows past
// ~2.1B) and catch fat-finger entry. Empty is allowed; the field is optional.
const boundedNumeric = (max: number, message: string) =>
  numeric.refine((v) => v === '' || Number(v) <= max, { message });

export const seekerSchema = z
  .object({
    headline: z.string().refine((v) => v.trim().length >= 2, 'Add a headline'),
    bio: z.string(),
    experienceYears: boundedNumeric(70, 'Enter 70 years or less'),
    skillsText: z
      .string()
      .refine((v) => v.split(',').some((s) => s.trim().length > 0), 'List at least one skill'),
    seniority: z.enum(['intern', 'junior', 'mid', 'senior', 'lead'], {
      message: 'Choose your seniority',
    }),
    workPref: z.enum(['remote', 'hybrid', 'onsite'], { message: 'Choose a work preference' }),
    salaryMin: boundedNumeric(1_000_000_000, 'Amount is too large'),
    salaryMax: boundedNumeric(1_000_000_000, 'Amount is too large'),
    salaryVisible: z.boolean(),
    location: z.string(),
    portfolioUrl: z.union([z.literal(''), z.string().url('Enter a valid URL')]),
    isOpen: z.boolean(),
  })
  .refine((v) => !v.salaryMin || !v.salaryMax || Number(v.salaryMin) <= Number(v.salaryMax), {
    path: ['salaryMax'],
    message: 'Max must be ≥ min',
  });

export type SeekerForm = {
  headline: string;
  bio: string;
  experienceYears: string;
  skillsText: string;
  seniority: Seniority | '';
  workPref: WorkType | '';
  salaryMin: string;
  salaryMax: string;
  salaryVisible: boolean;
  location: string;
  portfolioUrl: string;
  isOpen: boolean;
};

export const defaultSeekerForm: SeekerForm = {
  headline: '',
  bio: '',
  experienceYears: '',
  skillsText: '',
  seniority: '',
  workPref: '',
  salaryMin: '',
  salaryMax: '',
  salaryVisible: false,
  location: '',
  portfolioUrl: '',
  isOpen: true,
};

function firstLinkUrl(links: SeekerProfile['links']): string {
  if (!Array.isArray(links)) return '';
  const first = links[0];
  if (first && typeof first === 'object' && !Array.isArray(first)) {
    const url = (first as Record<string, unknown>).url;
    if (typeof url === 'string') return url;
  }
  return '';
}

export function fromProfile(p: SeekerProfile): SeekerForm {
  return {
    headline: p.headline,
    bio: p.bio ?? '',
    experienceYears: String(p.experience_years),
    skillsText: p.skills.join(', '),
    seniority: p.seniority,
    workPref: p.work_pref,
    salaryMin: p.desired_salary_min?.toString() ?? '',
    salaryMax: p.desired_salary_max?.toString() ?? '',
    salaryVisible: p.salary_visible,
    location: p.location ?? '',
    portfolioUrl: firstLinkUrl(p.links),
    isOpen: p.is_open,
  };
}

export function toInput(v: SeekerForm): SeekerProfileInput {
  const skills = v.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    headline: v.headline.trim(),
    bio: v.bio.trim() || null,
    experience_years: v.experienceYears ? Number.parseInt(v.experienceYears, 10) : 0,
    skills,
    seniority: v.seniority as Seniority,
    desired_salary_min: v.salaryMin ? Number.parseInt(v.salaryMin, 10) : null,
    desired_salary_max: v.salaryMax ? Number.parseInt(v.salaryMax, 10) : null,
    salary_currency: 'TRY',
    salary_visible: v.salaryVisible,
    work_pref: v.workPref as WorkType,
    location: v.location.trim() || null,
    links: v.portfolioUrl ? [{ label: 'Portfolio', url: v.portfolioUrl }] : [],
    is_open: v.isOpen,
  };
}
