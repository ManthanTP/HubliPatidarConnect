# Architectural & Implementation Decisions

## Phase 0

1. **Tailwind CSS v3 with CSS Variable Token Lock**
   - Chose Tailwind CSS v3 with explicit `theme.colors` mapped solely to PRD 7.2/7.3 CSS variables (`--color-*`) instead of extending default Tailwind palettes. This prevents accidental usage of off-brand colors while supporting light/dark theme switching via `.dark` class before React mounts.

2. **Self-Hosted Subset Fonts in `public/fonts/`**
   - Installed `@fontsource/poppins`, `@fontsource/noto-sans-gujarati`, and `@fontsource/noto-sans-devanagari` and extracted only the required `.woff2` subset files (`latin`, `devanagari`, `gujarati` in weights 400, 500, 600, 700) into `public/fonts/` with explicit `@font-face` rules (`unicode-range`, `font-display: swap`). Only `poppins-latin-400` and `poppins-latin-600` are preloaded in `index.html`, per PRD 7.4.

3. **Supabase Publishable / Anon Key Handling**
   - Existing `.env` in workspace used `VITE_SUPABASE_PUBLISHABLE_KEY`, while the codebase standardizes on `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (matching `.env.example` and `.env.local`). `src/lib/supabase.ts` reads `VITE_SUPABASE_ANON_KEY` first and falls back to `VITE_SUPABASE_PUBLISHABLE_KEY` for compatibility.

4. **TypeScript Strictness**
   - Enabled `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, and `noUncheckedIndexedAccess: true` in `tsconfig.json`.

5. **Capacitor Barcode Scanner Plugin**
   - Selected `@capacitor-mlkit/barcode-scanning` (official MLKit-based Capacitor plugin compatible with Capacitor 9 / Android) for the PRD section 2 barcode scanner requirement.

6. **Router & SSG Setup**
   - Used `react-router-dom` v6 with `vite-react-ssg` (`ViteReactSSG`) so Phase 1+ public routes can be statically prerendered while `/app`, `/admin`, `/login`, `/signup`, and dev-only `/health` stay client-rendered and `noindex`.

7. **PWA Disabled in Phase 0**
   - Configured `vite-plugin-pwa` with `disable: true` in `vite.config.ts` so service worker caching does not interfere with Phase 0–5 development; will be enabled in Phase 6 (web only, disabled inside Capacitor).

8. **Explicit API Role GRANTs Policy**
   - Every new table, view, sequence, and function exposed through the API must have explicit GRANTs in its own migration. Grant only what each role needs (e.g. SELECT/INSERT/UPDATE/DELETE per table) and rely on RLS for row access. Never grant anything to `anon` unless a public page needs it. Private tables get no `anon` grants. Revoke `EXECUTE` from `public` on `SECURITY DEFINER` functions and grant it only to the roles that need it.
