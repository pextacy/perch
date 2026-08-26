#!/usr/bin/env node
// Docker-free generator for src/types/database.ts. Introspects a live Postgres
// (via psql) and emits a Supabase-compatible `Database` type. The official path is
// `supabase gen types typescript` (needs the Supabase CLI + Docker); this produces
// the same shape so the same file can be regenerated either way. Row types are
// always derived from the schema — never hand-written (CLAUDE §6).
//
// Usage: PGHOST=127.0.0.1 PGPORT=55432 PGUSER=postgres PGDATABASE=perch \
//        node scripts/gen-types.mjs > src/types/database.ts

import { execFileSync } from 'node:child_process';

const conn = [
  '-X',
  '-A',
  '-t',
  '-h',
  process.env.PGHOST ?? '127.0.0.1',
  '-p',
  process.env.PGPORT ?? '54322',
  '-U',
  process.env.PGUSER ?? 'postgres',
  '-d',
  process.env.PGDATABASE ?? 'postgres',
];

function q(sql) {
  const out = execFileSync('psql', [...conn, '-c', sql], { encoding: 'utf8' }).trim();
  return out ? JSON.parse(out) : null;
}

const enumsRaw =
  q(`select coalesce(json_agg(json_build_object('name', typname, 'values', vals)), '[]')
       from (
         select t.typname, array_agg(e.enumlabel order by e.enumsortorder) vals
         from pg_type t
         join pg_enum e on e.enumtypid = t.oid
         join pg_namespace n on n.oid = t.typnamespace
         where n.nspname = 'public'
         group by t.typname
       ) s;`) ?? [];

const cols =
  q(`select coalesce(json_agg(json_build_object(
        'table', c.table_name, 'column', c.column_name,
        'udt', c.udt_name, 'nullable', (c.is_nullable = 'YES'),
        'has_default', (c.column_default is not null),
        'ord', c.ordinal_position) order by c.table_name, c.ordinal_position), '[]')
      from information_schema.columns c
      join information_schema.tables t
        on t.table_schema = c.table_schema and t.table_name = c.table_name
      where c.table_schema = 'public' and t.table_type = 'BASE TABLE';`) ?? [];

// Views are read-only projections (security-scoped reads). Postgres can rarely prove
// a view column is NOT NULL, so every view column is emitted nullable — matching the
// official Supabase generator's view typing.
const viewCols =
  q(`select coalesce(json_agg(json_build_object(
        'table', c.table_name, 'column', c.column_name,
        'udt', c.udt_name, 'ord', c.ordinal_position)
        order by c.table_name, c.ordinal_position), '[]')
      from information_schema.columns c
      join information_schema.views v
        on v.table_schema = c.table_schema and v.table_name = c.table_name
      where c.table_schema = 'public';`) ?? [];

// Callable functions (RPCs). Trigger functions, extension-owned functions, and
// aggregates are excluded — they are not reachable via supabase.rpc(). IN args come
// from proargnames/proargtypes; the return shape is a scalar, a table row, or void.
const funcs =
  q(`select coalesce(json_agg(json_build_object(
        'name', p.proname,
        'retset', p.proretset,
        'ret_udt', rt.typname,
        'ret_kind', rt.typtype,
        'args', (
          select coalesce(json_agg(json_build_object('name', a.argname, 'udt', at.typname) order by a.ord), '[]')
          from (
            select coalesce(p.proargnames[u.ord], 'arg' || u.ord) as argname, u.tid, u.ord
            from unnest(
              coalesce(p.proallargtypes,
                       string_to_array(nullif(p.proargtypes::text, ''), ' ')::oid[])
            ) with ordinality as u(tid, ord)
            where p.proargmodes is null or p.proargmodes[u.ord] in ('i', 'b', 'v')
          ) a
          join pg_type at on at.oid = a.tid
        )) order by p.proname), '[]')
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      join pg_type rt on rt.oid = p.prorettype
      where n.nspname = 'public'
        and p.prokind = 'f'
        and rt.typname <> 'trigger'
        and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');`) ??
  [];

const enumNames = new Set(enumsRaw.map((e) => e.name));

function scalar(udt) {
  if (enumNames.has(udt)) return `Database["public"]["Enums"]["${udt}"]`;
  switch (udt) {
    case 'uuid':
    case 'text':
    case 'varchar':
    case 'bpchar':
    case 'char':
    case 'name':
    case 'citext':
    case 'timestamptz':
    case 'timestamp':
    case 'date':
    case 'time':
    case 'timetz':
      return 'string';
    case 'int2':
    case 'int4':
    case 'int8':
    case 'float4':
    case 'float8':
    case 'numeric':
      return 'number';
    case 'bool':
      return 'boolean';
    case 'json':
    case 'jsonb':
      return 'Json';
    default:
      return 'string';
  }
}

function tsType(udt) {
  if (udt.startsWith('_')) return `${scalar(udt.slice(1))}[]`;
  return scalar(udt);
}

const tables = {};
for (const c of cols) {
  (tables[c.table] ??= []).push(c);
}

function field(name, type, { optional, nullable }) {
  return `          ${name}${optional ? '?' : ''}: ${type}${nullable ? ' | null' : ''};`;
}

function tableBlock(name, columns) {
  const row = columns.map((c) => field(c.column, tsType(c.udt), { nullable: c.nullable }));
  const insert = columns.map((c) =>
    field(c.column, tsType(c.udt), { optional: c.nullable || c.has_default, nullable: c.nullable }),
  );
  const update = columns.map((c) =>
    field(c.column, tsType(c.udt), { optional: true, nullable: c.nullable }),
  );
  return `      ${name}: {
        Row: {
${row.join('\n')}
        };
        Insert: {
${insert.join('\n')}
        };
        Update: {
${update.join('\n')}
        };
        Relationships: [];
      };`;
}

const enumsBlock = enumsRaw
  .map((e) => `      ${e.name}: ${e.values.map((v) => `"${v}"`).join(' | ')};`)
  .join('\n');

const tablesBlock = Object.entries(tables)
  .map(([name, columns]) => tableBlock(name, columns))
  .join('\n');

// ── views ──────────────────────────────────────────────────────────────────
const views = {};
for (const c of viewCols) {
  (views[c.table] ??= []).push(c);
}

function viewBlock(name, columns) {
  const row = columns.map((c) => field(c.column, tsType(c.udt), { nullable: true }));
  return `      ${name}: {
        Row: {
${row.join('\n')}
        };
        Relationships: [];
      };`;
}

const viewsBlock = Object.entries(views)
  .map(([name, columns]) => viewBlock(name, columns))
  .join('\n');

const viewsValue = viewsBlock ? `{\n${viewsBlock}\n    }` : '{ [_ in never]: never }';

// ── functions (RPCs) ─────────────────────────────────────────────────────────
const tableNames = new Set(Object.keys(tables));

function returnType(fn) {
  let base;
  if (fn.ret_udt === 'void') base = 'undefined';
  else if (fn.ret_kind === 'c' && tableNames.has(fn.ret_udt))
    base = `Database["public"]["Tables"]["${fn.ret_udt}"]["Row"]`;
  else base = tsType(fn.ret_udt);
  if (base === 'undefined') return base;
  return fn.retset ? `${base}[]` : base;
}

function functionBlock(fn) {
  const args = fn.args.length
    ? `{\n${fn.args.map((a) => field(a.name, tsType(a.udt), {})).join('\n')}\n        }`
    : 'Record<string, never>';
  return `      ${fn.name}: {
        Args: ${args};
        Returns: ${returnType(fn)};
      };`;
}

const functionsBlock = funcs.map(functionBlock).join('\n');

const functionsValue = functionsBlock ? `{\n${functionsBlock}\n    }` : '{ [_ in never]: never }';

process.stdout.write(`// Generated from the Postgres schema — do not edit by hand (CLAUDE §6).
// Regenerate with: node scripts/gen-types.mjs  (or \`supabase gen types typescript\`).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
${tablesBlock}
    };
    Views: ${viewsValue};
    Functions: ${functionsValue};
    Enums: {
${enumsBlock}
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
`);
