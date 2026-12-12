import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import allowlistJson from '../../supabase/tests/grants-allowlist.json';

type ApiRole = 'anon' | 'authenticated';
type TableGrants = Record<ApiRole, string[]>;

interface GrantsAllowlist {
  tables: Record<string, TableGrants>;
}

const allowlist = allowlistJson as GrantsAllowlist;

const ALL_TABLE_PRIVILEGES = [
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'TRUNCATE',
  'REFERENCES',
  'TRIGGER',
];

function stripSqlComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '');
}

function parseRoles(roleList: string): ApiRole[] {
  return roleList
    .split(',')
    .map((role) => role.trim().toLowerCase().replace(/^"|"$/g, ''))
    .filter((role): role is ApiRole => role === 'anon' || role === 'authenticated');
}

function parsePrivileges(privList: string): string[] {
  const normalized = privList.trim().toUpperCase();
  if (normalized === 'ALL' || normalized === 'ALL PRIVILEGES') {
    return [...ALL_TABLE_PRIVILEGES];
  }
  // Handle column-level grants like "UPDATE (col1, col2)"
  const results: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of normalized) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      if (current.trim()) results.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) results.push(current.trim());

  return results.map((item) => item.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
}

function analyzeMigrations() {
  const migrationsDir = resolve(process.cwd(), 'supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const tables = new Set<string>();
  const rlsEnabled = new Set<string>();
  const schemaUsage = new Set<ApiRole>();
  const grants = new Map<string, Record<ApiRole, Set<string>>>();
  const securityDefinerFunctions = new Set<string>();
  const revokedFromPublic = new Set<string>();

  const ensureTableGrantMap = (tableName: string) => {
    let entry = grants.get(tableName);
    if (!entry) {
      entry = { anon: new Set<string>(), authenticated: new Set<string>() };
      grants.set(tableName, entry);
    }
    return entry;
  };

  for (const file of files) {
    const rawSql = readFileSync(resolve(migrationsDir, file), 'utf8');
    const cleanedSql = stripSqlComments(rawSql);
    const statements = cleanedSql.split(';');

    for (const stmt of statements) {
      const normalized = stmt.replace(/\s+/g, ' ').trim();
      if (!normalized) continue;

      const createTableMatch = normalized.match(
        /^CREATE TABLE(?:\s+IF NOT EXISTS)?\s+public\."?([a-zA-Z0-9_]+)"?\s*\(/i,
      );
      if (createTableMatch?.[1]) {
        const tableName = createTableMatch[1].toLowerCase();
        tables.add(tableName);
        ensureTableGrantMap(tableName);
      }

      const rlsMatch = normalized.match(
        /^ALTER TABLE(?:\s+IF EXISTS)?\s+public\."?([a-zA-Z0-9_]+)"?\s+ENABLE ROW LEVEL SECURITY$/i,
      );
      if (rlsMatch?.[1]) {
        rlsEnabled.add(rlsMatch[1].toLowerCase());
      }

      const schemaGrantMatch = normalized.match(
        /^GRANT\s+USAGE\s+ON\s+SCHEMA\s+public\s+TO\s+(.+)$/i,
      );
      if (schemaGrantMatch?.[1]) {
        for (const role of parseRoles(schemaGrantMatch[1])) {
          schemaUsage.add(role);
        }
      }

      const grantTableMatch = normalized.match(
        /^GRANT\s+(.+?)\s+ON\s+(?:TABLE\s+)?public\."?([a-zA-Z0-9_]+)"?\s+TO\s+(.+)$/i,
      );
      if (grantTableMatch?.[1] && grantTableMatch[2] && grantTableMatch[3]) {
        const privs = parsePrivileges(grantTableMatch[1]);
        const tableName = grantTableMatch[2].toLowerCase();
        const roles = parseRoles(grantTableMatch[3]);
        const entry = ensureTableGrantMap(tableName);
        for (const role of roles) {
          for (const priv of privs) {
            entry[role].add(priv);
          }
        }
      }

      const revokeTableMatch = normalized.match(
        /^REVOKE\s+(.+?)\s+ON\s+(?:TABLE\s+)?public\."?([a-zA-Z0-9_]+)"?\s+FROM\s+(.+)$/i,
      );
      if (revokeTableMatch?.[1] && revokeTableMatch[2] && revokeTableMatch[3]) {
        const privs = parsePrivileges(revokeTableMatch[1]);
        const tableName = revokeTableMatch[2].toLowerCase();
        const roles = parseRoles(revokeTableMatch[3]);
        const entry = ensureTableGrantMap(tableName);
        for (const role of roles) {
          for (const priv of privs) {
            entry[role].delete(priv);
          }
        }
      }

      if (/\bSECURITY\s+DEFINER\b/i.test(normalized)) {
        const fnMatch = normalized.match(
          /^CREATE(?:\s+OR\s+REPLACE)?\s+FUNCTION\s+public\.([a-zA-Z0-9_]+)\s*\(/i,
        );
        if (fnMatch?.[1]) {
          securityDefinerFunctions.add(fnMatch[1].toLowerCase());
        }
      }

      const revokeFnMatch = normalized.match(
        /^REVOKE\s+ALL\s+ON\s+FUNCTION\s+public\.([a-zA-Z0-9_]+)\([^)]*\)\s+FROM\s+PUBLIC$/i,
      );
      if (revokeFnMatch?.[1]) {
        revokedFromPublic.add(revokeFnMatch[1].toLowerCase());
      }
    }
  }

  return {
    tables,
    rlsEnabled,
    schemaUsage,
    grants,
    securityDefinerFunctions,
    revokedFromPublic,
  };
}

describe('Supabase public schema grants and RLS allowlist', () => {
  it('grants USAGE on schema public to anon and authenticated', () => {
    const { schemaUsage } = analyzeMigrations();
    expect(schemaUsage.has('anon')).toBe(true);
    expect(schemaUsage.has('authenticated')).toBe(true);
  });

  it('enables RLS and matches the allowlist for every public table', () => {
    const { tables, rlsEnabled, grants } = analyzeMigrations();
    const allowlistedTables = Object.keys(allowlist.tables).sort();

    expect([...tables].sort()).toEqual(allowlistedTables);

    for (const tableName of tables) {
      expect(rlsEnabled.has(tableName), `RLS must be enabled on public.${tableName}`).toBe(true);

      const tableGrants = grants.get(tableName);
      expect(tableGrants, `Missing grant map for public.${tableName}`).toBeDefined();
      if (!tableGrants) continue;

      const totalGrants = tableGrants.anon.size + tableGrants.authenticated.size;
      expect(totalGrants, `public.${tableName} has no grants for any API role`).toBeGreaterThan(0);

      const expected = allowlist.tables[tableName];
      expect(expected).toBeDefined();
      if (!expected) continue;

      expect([...tableGrants.anon].sort(), `Unexpected anon grants on public.${tableName}`).toEqual(
        [...expected.anon].sort(),
      );
      expect(
        [...tableGrants.authenticated].sort(),
        `Unexpected authenticated grants on public.${tableName}`,
      ).toEqual([...expected.authenticated].sort());
    }
  });

  it('revokes PUBLIC EXECUTE on every public SECURITY DEFINER function', () => {
    const { securityDefinerFunctions, revokedFromPublic } = analyzeMigrations();
    expect(securityDefinerFunctions.size).toBeGreaterThan(0);
    for (const fnName of securityDefinerFunctions) {
      expect(
        revokedFromPublic.has(fnName),
        `SECURITY DEFINER function public.${fnName} must revoke EXECUTE from PUBLIC`,
      ).toBe(true);
    }
  });
});
