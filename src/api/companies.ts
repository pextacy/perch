import { supabase } from '../lib/supabase';
import type { Tables, TablesInsert } from '../types/database';

export type Company = Tables<'companies'>;
export type CompanyInput = Pick<TablesInsert<'companies'>, 'name' | 'about'>;

export async function getMyCompany(ownerUserId: string): Promise<Company | null> {
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('owner_user_id', ownerUserId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getCompaniesByIds(ids: string[]): Promise<Company[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('companies').select('*').in('id', ids);
  if (error) throw error;
  return data;
}

/** Median employer reply time per company (F11), keyed by company id, in minutes. */
export async function getCompanyResponseMinutes(ids: string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase
    .from('company_response_stats')
    .select('company_id, median_minutes')
    .in('company_id', ids);
  if (error) throw error;
  const result = new Map<string, number>();
  for (const row of data) {
    if (row.company_id !== null && row.median_minutes !== null) {
      result.set(row.company_id, row.median_minutes);
    }
  }
  return result;
}

export async function updateCompany(id: string, input: CompanyInput): Promise<Company> {
  const { data, error } = await supabase
    .from('companies')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function createCompany(ownerUserId: string, input: CompanyInput): Promise<Company> {
  const { data, error } = await supabase
    .from('companies')
    // verified stays false until the company passes verification (DOCS §6).
    .insert({ ...input, owner_user_id: ownerUserId })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
