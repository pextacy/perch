import type { EmploymentType, Seniority, WorkType } from '../types/domain';

function group(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function symbol(currency: string): string {
  return currency === 'TRY' ? '₺' : `${currency} `;
}

/** Human salary range, or a clear fallback when undisclosed. */
export function formatSalary(min: number | null, max: number | null, currency: string): string {
  const sym = symbol(currency);
  if (min == null && max == null) return 'Salary undisclosed';
  if (min != null && max != null) return `${sym}${group(min)}–${group(max)}`;
  if (min != null) return `${sym}${group(min)}+`;
  return `up to ${sym}${group(max as number)}`;
}

export const WORK_TYPE_LABEL: Record<WorkType, string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'On-site',
};

export const SENIORITY_LABEL: Record<Seniority, string> = {
  intern: 'Intern',
  junior: 'Junior',
  mid: 'Mid',
  senior: 'Senior',
  lead: 'Lead',
};

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  hourly: 'Hourly',
};

export function experienceLabel(years: number): string {
  if (years <= 0) return 'No experience yet';
  return `${years} yr${years === 1 ? '' : 's'} experience`;
}

/** Compact relative time for chat-list rows: now / 5m / 2h / 3d / dd MMM. */
export function formatRelativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diffMs = Date.now() - t;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

/** Employer responsiveness badge from median reply minutes (F11), or null if unknown. */
export function formatResponseTime(medianMinutes: number | null): string | null {
  if (medianMinutes == null) return null;
  if (medianMinutes < 60) return 'Replies within the hour';
  const hours = Math.round(medianMinutes / 60);
  if (hours < 24) return `Replies in ~${hours}h`;
  const days = Math.round(hours / 24);
  return `Replies in ~${days}d`;
}

/** Clock time for message bubbles: HH:MM (24h). */
export function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}
