# 200-Concurrent-User Load Test (`Hubli Patidar Connect`)

`scripts/load-test.mjs` simulates `200` concurrent users hitting the three hottest read paths:

1. `events_public_read` (`GET /rest/v1/events?select=...&limit=20`)
2. `directory_persons_page` (`GET /rest/v1/persons?select=...&order=id.asc&limit=20`)
3. `search_all_rpc` (`POST /rest/v1/rpc/search_all`)

## Prerequisites

1. Ensure migrations (`000001`–`000009`) have been pushed remotely (`npx supabase db push --remote`).
2. Obtain an approved test member's access JWT (sign in on `/login`, or mint a test user session token from Supabase).

## Run Command

```bash
LOADTEST_BEARER_TOKEN="<approved-user-jwt>" npm run loadtest
```

Optional overrides:

- `LOADTEST_CONCURRENCY=200` (default `200`)
- `LOADTEST_ITERATIONS=3` (requests per virtual user)

## Target Thresholds & Results Log

- Target error rate: `< 1%`
- Target p95 latency: `< 600 ms`
- **Status**: Script implemented and ready for execution against your live remote Supabase project after running `npx supabase db push --remote`. Record your live run output below once executed.
