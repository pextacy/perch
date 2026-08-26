import { supabase } from '../lib/supabase';
import type { Tables, TablesInsert } from '../types/database';
import type { DeckFilters, JobStatus } from '../types/domain';

export type Job = Tables<'jobs'>;
export type JobInput = Omit<TablesInsert<'jobs'>, 'id' | 'company_id' | 'created_at'>;

export async function getJob(id: string): Promise<Job | null> {
  const { data, error } = await supabase.from('jobs').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

/** Create a job. RLS requires a verified company owned by the caller (DOCS §6). */
export async function createJob(companyId: string, input: JobInput): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .insert({ ...input, company_id: companyId })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateJob(id: string, input: JobInput): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function setJobStatus(id: string, status: JobStatus): Promise<void> {
  const { error } = await supabase.from('jobs').update({ status }).eq('id', id);
  if (error) throw error;
}

const DECK_LIMIT = 50;

/**
 * Active jobs for a seeker's deck, filtered (F10). Already-swiped jobs are excluded
 * by a server-side anti-join (`discoverable_jobs_for_seeker`, migration 20260620120300)
 * — no client-built id list, so the deck scales without hitting URL-length limits.
 */
export async function getActiveJobsForSeeker(filters: DeckFilters): Promise<Job[]> {
  let query = supabase.rpc('discoverable_jobs_for_seeker');

  if (filters.workType) query = query.eq('work_type', filters.workType);
  if (filters.seniority) query = query.eq('seniority', filters.seniority);
  if (filters.location) query = query.ilike('location', `%${filters.location}%`);
  // salary_max is nullable: an open-ended "150k+" job (salary_max null) still clears a
  // seeker's floor when its salary_min does. A bare .gte('salary_max', X) drops those
  // rows entirely (NULL fails the comparison), hiding valid jobs from the deck.
  if (filters.minSalary != null) {
    query = query.or(
      `salary_max.gte.${filters.minSalary},and(salary_max.is.null,salary_min.gte.${filters.minSalary})`,
    );
  }

  const { data, error } = await query.order('created_at', { ascending: false }).limit(DECK_LIMIT);
  if (error) throw error;
  return data;
}

export async function getJobsByIds(ids: string[]): Promise<Job[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('jobs').select('*').in('id', ids);
  if (error) throw error;
  return data;
}

/** Every job owned by a company (any status) — used to source the employer deck. */
export async function getCompanyJobs(companyId: string): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
