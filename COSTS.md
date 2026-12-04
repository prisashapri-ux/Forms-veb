# Supabase free-tier and operating-cost check

Checked 2026-11-28. The existing Frankfurt project `forma-staging` was provisioned by the owner at $0. This work required no purchase, upgrade, card, SMTP subscription, Docker resource or paid AI request.

## Current published Free allowances

| Resource | Free allowance | Forma implication |
|---|---:|---|
| Projects | 2 free projects across organizations where the user is owner/admin | One existing staging project was used for this task. |
| Database | 500 MB per project | Ample for five users' structured training data; estimate actual photo/chat payloads before enabling them. |
| Storage | 1 GB | Keep static gym media at the existing origin; private chat photos would need a separate budget and retention policy. |
| Egress | 5 GB | Avoid syncing large videos or repeated full backups. |
| Auth MAU | 50,000 | Five testers fit, subject to email-send limits. |
| Edge Function calls | 500,000 | Per-request AI proxy is plausible, but enforce application-level quotas and disable live calls by default. |
| Realtime messages | 2 million; peak connections 200 | Realtime is unnecessary for the initial five-user pilot; use pull/push sync. |
| Built-in Auth email | 2 emails/hour | Default SMTP delivers only to project-team addresses. Two synthetic accounts were provisioned administratively without email. |

Free projects with low activity may be paused after a 7-day window; Supabase documents restore within one year. This is unsuitable as a dependable production SLA and needs monitoring before any pilot.

Quotas are not hard financial caps: overage items may be charged if billing/plan settings permit. Keep spend controls disabled, monitor usage, and stop before any paid upgrade/add-on. Do not treat a published quota as proof of a zero bill without confirming account billing configuration.

## Observed consumption

Two synthetic members, one deployed Edge Function, direct API/Chromium traffic and zero Storage buckets, emails, Realtime subscriptions and upstream AI requests. A PostgreSQL snapshot during QA measured about 11.8 MB for the whole database and 139 KB for Forma tables and indexes. These are Postgres measurements; Supabase billing counters for exact egress or invocations were unavailable. Profile the same metrics again after pilot traffic to set retention and monitoring.


Sources: [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase), [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits), [Supabase changelog](https://supabase.com/changelog.md).
