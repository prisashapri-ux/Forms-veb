# Forma multiuser architecture — design baseline

Status: proposed only; no Supabase code, migration, account or cloud resource has been created.
Date: 2026-11-28.

## Current application

Forma is a static browser application. `src/store.js` saves one aggregate state under one IndexedDB database (`forma`, key `state`) and falls back to localStorage. `src/logic.js` owns the version-2 JSON backup contract. `src/ai.js` stores the DeepSeek key and chat history in localStorage and sends requests from the browser. There is no identity boundary, server, or remote sync.

## Proposed target

- Keep the existing browser UI and offline-first interaction model.
- Use Supabase Auth for individual identities. Do not expose public signup; test users are provisioned administratively until an invitation workflow is reviewed.
- Use Postgres as the shared source of truth with RLS on every table exposed through the Data API.
- Use `@supabase/supabase-js` in the browser with only the project URL and publishable key. The service-role/secret key is restricted to narrowly scoped Edge Functions.
- Keep static exercise/gym media where it is. Do not use Supabase Storage unless private chat-photo history is explicitly retained across devices.
- Keep IndexedDB as an account-partitioned cache and durable outbox. Never render cached data until its owner matches the active Auth user.
- Use one Edge Function for the DeepSeek proxy and, if required, one for account deletion/admin-only operations. Both require user authorization and server-side rate limits.

## Data flow

1. Auth establishes the user and refreshable session.
2. The client opens only the IndexedDB namespace for that user and fetches server changes under RLS.
3. Local mutations write to IndexedDB and an idempotent outbox in one transaction.
4. An online sync worker sends queued changes with stable IDs and expected row versions; successful acknowledgements remove only the acknowledged queue item.
5. Conflicts are surfaced or merged by domain rule; a stale client never overwrites an entire user state blob.
6. Sign-out flushes if possible, hides the account namespace, and clears credentials. A different user gets a separate namespace.

## Security invariants

- Ownership is derived from `auth.uid()` in RLS; browser-supplied owner IDs never grant access.
- Child rows carry `user_id` and use composite foreign keys so a row cannot point at another owner's parent.
- Updates have both `USING` and `WITH CHECK`; owner changes are forbidden.
- Shared exercise catalog is read-only to clients; personal exercises live in owner-scoped rows.
- No authorization depends on user-editable JWT metadata.
- Edge Functions use the caller's RLS-scoped client for normal reads/writes. Any admin client is server-only and limited to the operation that requires it.
- DeepSeek calls stay disabled until a server secret is provisioned in an isolated test project; mock responses are used in automated tests.

## Environment gate

There is no connected Supabase project. The organization `prisashapri-ux's Org` is on Free, but the connected Supabase account lists zero projects. The local Supabase CLI is absent; Docker exists but its daemon socket denies access, and there is no running local PostgreSQL instance. Consequently migrations, Auth, RLS, Edge Functions, and cross-account API tests cannot be run yet. No hosted resource was created, as requested.

Before implementation resumes, provide a local Supabase stack that is usable by this workspace (CLI plus Docker daemon/socket access), then generate migration files through the CLI, run two-user RLS tests, and only then integrate Auth and sync into the app.
