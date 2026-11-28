# Forma multiuser architecture v1.0

The existing static frontend connects to Supabase Auth and PostgREST when a build has both public Forma configuration variables. The isolated target is `forma-staging` (`gvnaehkyymirjyhfroga`, Frankfurt). Local builds without the configuration keep the single-device mode. Cloud mode always starts on a sign-in screen and never opens the unowned legacy cache.

## Runtime

- Supabase Auth issues and refreshes per-tab tokens. A server-managed membership row is required before the client opens the account vault.
- Each diary record has an owner, stable ID, revision and sync cursor. Workout records own their exercise/sets snapshot, including in-progress workouts. Other records cover personal exercises, templates, settings, food, measurements and chats. The existing static exercise and gym catalogs stay public assets.
- IndexedDB stores each account's encrypted vault, including the pending changes. A browser Web Lock permits one writing tab per account at an origin. Distinct browser profiles or devices can write concurrently.
- The frontend syncs through bounded RPC batches and paginated incremental reads. Same-record conflicts are explicit and independent records can still sync.
- Personal thumbnails stay on that device or in the user's explicit backup. Supabase Storage has no buckets.
- `forma-ai` validates JWT and membership. The staging function returns `provider_disabled` to members and makes no requests to DeepSeek. Existing chats remain usable.
- `forma-delete-account` is source only. The deployment approval check rejected a permanent endpoint that can irreversibly delete an Auth user with `service_role`. The staging UI exposes no deletion button.

## Build and rollout

Copy the two public values from `.env.example` into `.env.local` or provide them in the build environment. Use only the staging HTTPS URL and `sb_publishable_*`. The build rejects a partial or invalid configuration and bundles the pinned SDK locally. CSP allows network requests to the configured Supabase origin and the application's own origin.

The database and the disabled AI endpoint are deployed in staging. The frontend is exercised through a local static server against that project. The closed site and production require a separate release decision. See `SECURITY.md` and `TEST-REPORT.md`.
