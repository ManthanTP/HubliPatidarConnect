# Database Backup & Restore Guide (`Hubli Patidar Connect`)

## 1. Automated Backups Available

1. **In-App Admin ZIP Export** (Admin -> Staff Panel -> Backup Tab): calls `export-backup` Edge Function and downloads a ZIP containing JSON snapshots of all public/community tables (excluding auth credentials and `staff_invites.code_hash`).
2. **Weekly GitHub Actions SQL Dump** (`.github/workflows/weekly-backup.yml`): dumps `schema.sql` and `data.sql` every Sunday (`04:00 UTC`) into a private GitHub Actions artifact retained for 30 days once `SUPABASE_DB_URL` is added to GitHub repository secrets.
3. **Supabase Point-in-Time / Daily Backups**: managed automatically by Supabase Dashboard (`Database -> Backups`).

## 2. Restoring from GitHub Weekly SQL Dump

1. Download `hpc-weekly-db-backup` artifact from the GitHub Actions run (`backups/schema.sql` and `backups/data.sql`).
2. Reset or provision your target Supabase project (`npx supabase link` / new remote DB connection string).
3. Restore schema and data cleanly via `psql`:
   - `psql "$TARGET_DB_URL" -f backups/schema.sql`
   - `psql "$TARGET_DB_URL" -f backups/data.sql`
4. Verify all migrations match `supabase/migrations/` and run the RLS/grants verification SQL (`supabase/tests/01_grants_and_rls.sql`).

## 3. Restoring from Admin ZIP JSON Backup

1. Unzip `hpc-backup-YYYY-MM-DD.zip`.
2. Ensure migrations `000001` through `000008` are already applied on the target project (`npx supabase db push --remote`).
3. Re-import rows using `supabase-js` with the service-role key in dependency order (`groups` -> `families` -> `persons` -> `person_contacts` -> `person_private` -> `firms` -> `events` -> `event_photos` -> `wadi_dates` -> `notices` -> `pages` -> `emergency_contacts`).
4. Note: Auth accounts (`auth.users`) are managed separately by Supabase Auth; re-created accounts claim their existing records automatically via phone lookup (`claim_imported_person_by_phone`).
