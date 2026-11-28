# Forma security baseline and controls

Status: baseline assessment and proposed controls; Supabase controls are not implemented.
Date: 2026-11-28.

## Current risks

- The app has no user accounts or server-side isolation. Anyone using the same browser profile can access the same diary.
- Diary state is stored locally in IndexedDB with a localStorage fallback. A same-origin script or browser-profile user can read it.
- JSON backups are plaintext and contain measurements, workouts, food entries, and chat content. The DeepSeek key is deliberately excluded from backups, but is stored in localStorage today.
- AI requests go directly from the browser to DeepSeek when the user supplies a key. No request was made during this task.
- No Supabase project, public registration, test account, or cloud secret was created.

## Required controls before multiuser pilot

1. Auth: private account provisioning; disable public signup; support password recovery under the available email limits; expiry, refresh, sign-out, and account deletion flows.
2. Database: RLS enabled on every API-exposed table; owner check uses `(select auth.uid()) = user_id`; `UPDATE` has matching `USING` and `WITH CHECK`; no client role can change ownership.
3. Relationships: child records include `user_id`; composite foreign keys enforce same-owner parent references. Exercise catalog is a separate read-only shared table.
4. Database objects: review grants, views (`security_invoker` where applicable), triggers and function `EXECUTE` grants. Avoid `SECURITY DEFINER` unless narrowly justified and reviewed.
5. Functions: JWT verification remains enabled; handler validates caller identity and payload sizes. Keep DeepSeek secret in project secrets, never in static assets, logs, or user tables. Rate-limit per user and disable upstream calls by default in tests.
6. Storage: no bucket is planned yet. If retained chat images must sync, use a private bucket and owner-prefixed paths with Storage RLS; test direct unauthenticated and cross-owner object URLs.
7. Browser: do not hydrate another user's IndexedDB cache; protect account switch and sign-out; do not rely on UI routing for authorization.
8. Backups: validate imported JSON, preserve source data, preview counts, stage import and verify before completion. Clearly warn that downloaded files are sensitive and unencrypted unless an encryption format is implemented and reviewed.

## Required evidence

With two synthetic users, test direct PostgREST/API requests for read, insert, update, delete, forged owner IDs and cross-owner foreign keys. Also test unauthenticated access, account cache switching, private Storage URLs, AI function auth, function rate limits, and production bundle secret scanning. Run Supabase Security Advisors after applying migrations. No such test has been run because there is no local stack or approved hosted test project.
