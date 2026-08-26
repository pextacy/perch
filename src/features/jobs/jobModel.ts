import { z } from 'zod';

import type { Job, JobInput } from '../../api/jobs';
import type { EmploymentType, JobStatus, Seniority, WorkType } from '../../types/domain';

const numeric = z.string().regex(/^\d*$/, 'Numbers only');
// Cap salary entry: an int4 column overflows past ~2.1B, and bounding it also
// catches fat-finger amounts. Empty is allowed (salary is optional).
const boundedNumeric = (max: number, message: string) =>
  numeric.refine((v) => v === '' || Number(v) <= max, { message });

export const jobSchema = z
  .object({
    title: z.string().refine((v) => v.trim().length >= 2, 'Add a title'),
    description: z.string().refine((v) => v.trim().length >= 10, 'Add a short description'),
    skillsText: z
      .string()
      .refine(
        (v) => v.split(',').some((s) => s.trim().length > 0),
        'List at least one required skill',
      ),
    seniority: z.enum(['intern', 'junior', 'mid', 'senior', 'lead'], {
      message: 'Choose a seniority',
    }),
    workType: z.enum(['remote', 'hybrid', 'onsite'], { message: 'Choose a work type' }),
    employmentType: z.enum(['full_time', 'part_time', 'contract', 'hourly'], {
      message: 'Choose an employment type',
    }),
    salaryMin: boundedNumeric(1_000_000_000, 'Amount is too large'),
    salaryMax: boundedNumeric(1_000_000_000, 'Amount is too large'),
    location: z.string(),
    status: z.enum(['active', 'paused', 'closed']),
  })
  .refine((v) => !v.salaryMin || !v.salaryMax || Number(v.salaryMin) <= Number(v.salaryMax), {
    path: ['salaryMax'],
    message: 'Max must be ≥ min',
  });

export type JobFormValues = {
  title: string;
  description: string;
  skillsText: string;
  seniority: Seniority | '';
  workType: WorkType | '';
  employmentType: EmploymentType | '';
  salaryMin: string;
  salaryMax: string;
  location: string;
  status: JobStatus;
};

export const EMPLOYMENT_OPTIONS: { label: string; value: EmploymentType }[] = [
  { label: 'Full-time', value: 'full_time' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Contract', value: 'contract' },
  { label: 'Hourly', value: 'hourly' },
];
export const STATUS_OPTIONS: { label: string; value: JobStatus }[] = [
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
  { label: 'Closed', value: 'closed' },
];

export const defaultJobForm: JobFormValues = {
  title: '',
  description: '',
  skillsText: '',
  seniority: '',
  workType: '',
  employmentType: '',
  salaryMin: '',
  salaryMax: '',
  location: '',
  status: 'active',
};

export function fromJob(job: Job): JobFormValues {
  return {
    title: job.title,
    description: job.description,
    skillsText: job.skills.join(', '),
    seniority: job.seniority,
    workType: job.work_type,
    employmentType: job.employment_type,
    salaryMin: job.salary_min?.toString() ?? '',
    salaryMax: job.salary_max?.toString() ?? '',
    location: job.location ?? '',
    status: job.status,
  };
}

export function toInput(v: JobFormValues): JobInput {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    skills: v.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    seniority: v.seniority as Seniority,
    work_type: v.workType as WorkType,
    employment_type: v.employmentType as EmploymentType,
    salary_min: v.salaryMin ? Number.parseInt(v.salaryMin, 10) : null,
    salary_max: v.salaryMax ? Number.parseInt(v.salaryMax, 10) : null,
    salary_currency: 'TRY',
    location: v.location.trim() || null,
    status: v.status,
  };
}
