# SEO & Public Launch Checklist (`Hubli Patidar Connect`)

This project ships with a **pre-launch `noindex` gate** (`VITE_ALLOW_INDEXING=false` by default) so staging and development previews never enter search indexes early. When you are ready to launch publicly:

## 1. Enable Indexing Across Environment & Edge Config

1. In **Vercel -> Project Settings -> Environment Variables**, set:
   - `VITE_ALLOW_INDEXING=true`
   - `VITE_SITE_URL=https://your-final-domain.in` (or your Vercel production URL)
2. Update `vercel.json` `X-Robots-Tag` header rule if you want search engines to crawl public routes (remove or scope the blanket `X-Robots-Tag: noindex, nofollow` rule on `/(.*)` and leave `noindex` only on `/app/(.*)`, `/login`, `/signup`, `/pending`, `/rejected`, `/suspended`, `/change-password`, and your hidden `STAFF_BASE_PATH`).
3. Create a **Vercel Deploy Hook** under **Vercel -> Project Settings -> Git -> Deploy Hooks** (`Main` branch rebuild).
   - Set the hook URL as a Supabase Edge Function secret:
     `npx supabase secrets set DEPLOY_HOOK_URL="<vercel-deploy-hook-url>" --remote`
   - Also add `VERCEL_DEPLOY_HOOK_URL` as a **GitHub Repository Secret** so `.github/workflows/nightly-rebuild.yml` refreshes public events and gallery daily.
4. Trigger a clean production deployment in Vercel.

## 2. Search Engine Verification (Manual Steps After Launch)

1. **Google Search Console**
   - Add your property (`https://your-domain.in` or DNS TXT record).
   - Submit `https://your-domain.in/sitemap.xml`.
   - Use **URL Inspection -> Test Live URL** on `/`, `/gu`, `/hi`, `/events`, and `/wadi`.
   - Validate JSON-LD (`Organization`, `WebSite`, `BreadcrumbList`, `Event`, `Place`) using Google's **Rich Results Test**.
2. **Bing Webmaster Tools**
   - Sign in (can import directly from Google Search Console) and submit `sitemap.xml`.
3. **Google Business Profile**
   - Claim/verify **Hubli Patidar Samaj Wadi, Hubballi, Karnataka** and link the public `/wadi` page as its website.
4. **Community Backlinks & Sharing**
   - Share your domain (`/` and `/events`) on official Samaj WhatsApp groups and Samaj social pages so discovery crawls pick up fresh events quickly.
5. **Custom Domain Recommendation**
   - Purchasing a dedicated `.in` or `.org.in` / `.com` domain improves local search authority and trust over a default `.vercel.app` subdomain.
