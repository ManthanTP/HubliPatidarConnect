# Known Gaps & Environment-Dependent Items

All planned application code, database migrations, Edge Functions, workflows, and unit/RLS/E2E tests for Phases 0 through 6 are implemented in the repository. The following items cannot be executed inside this local Windows environment and require remote project actions or CI execution:

1. **Live Supabase Migrations, Types & Edge Function Deploys**:
   - Local Docker is unavailable on the development machine, so pgTAP RLS/grants SQL suites (`supabase/tests/01`–`08`) and live Playwright Supabase E2E suites (`tests/e2e/auth-flows`, `phase2`, `phase3`, `phase4`, `phase5`) run automatically in GitHub Actions (`.github/workflows/ci.yml`) rather than locally.
   - Migrations (`20261212000001`–`000009`) and Edge Functions (`reset-user-password`, `trigger-deploy-hook`, `send-push`, `send-event-reminders`, `export-backup`) await your remote push/deploy commands documented in [docs/SETUP.md](./SETUP.md).
2. **Firebase Cloud Messaging (`google-services.json` & `FCM_SERVICE_ACCOUNT`)**:
   - Capacitor push notification registration (`src/lib/pushNotifications.ts`) and Edge Function senders are implemented, but native Android FCM delivery activates only once you drop your Firebase project's `android/app/google-services.json` and set the `FCM_SERVICE_ACCOUNT` Supabase secret.
3. **Directory Export PDF Font Loading Offline/SSR**:
   - `Poppins-Regular.ttf`, `NotoSansGujarati-Regular.ttf`, and `NotoSansDevanagari-Regular.ttf` are extracted into `public/fonts/pdf/` and tested in Vitest (`pdf-gujarati-fonts.test.ts`); full visual inspection of multi-page booklets with real member rows is ready to run after `db push --remote`.
4. **Remote Concurrent Load Test (`scripts/load-test.mjs`)**:
   - The 200-concurrent-user load test script is written and documented in [docs/LOADTEST.md](./LOADTEST.md), awaiting execution with an approved JWT after remote migrations are applied.
5. **Android APK Signing & SEO Launch Indexing**:
   - Signing keystore generation (`docs/ANDROID_RELEASE.md`), Search Console verification (`docs/SEO.md`), and flipping `VITE_ALLOW_INDEXING=true` are manual owner actions prior to public launch.
