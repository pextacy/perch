import type { Seniority, WorkType } from '../types/domain';

// Single source of truth for the seniority/work-type label maps shared by the
// seeker form, job form, and discover filters. Add an enum value once here and
// every selector picks it up. Feature-specific option lists (employment type,
// job status) stay co-located with their form since they are not shared.

export const SENIORITY_OPTIONS: { label: string; value: Seniority }[] = [
  { label: 'Intern', value: 'intern' },
  { label: 'Junior', value: 'junior' },
  { label: 'Mid', value: 'mid' },
  { label: 'Senior', value: 'senior' },
  { label: 'Lead', value: 'lead' },
];

export const WORK_OPTIONS: { label: string; value: WorkType }[] = [
  { label: 'Remote', value: 'remote' },
  { label: 'Hybrid', value: 'hybrid' },
  { label: 'On-site', value: 'onsite' },
];
