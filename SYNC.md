# Forma offline and device sync plan

Status: not implemented. The current app is offline-local only; its state does not sync between devices.

## Local model

- Partition IndexedDB state, outbox and cache by Supabase `user.id`; anonymous/pre-login local data stays in a separate legacy namespace.
- Persist a mutation and its outbox item atomically. Each operation has stable `mutation_id`, `entity_type`, `entity_id`, `base_version`, `operation`, and payload.
- Show `local only`, `syncing`, `synced`, and `conflict/error` states. Never discard an unacknowledged mutation on timeout or sign-out.

## Server model and reconciliation

- Upserts are idempotent on `(user_id, id)`. Server mutations use expected `version`; stale versions return a conflict instead of last-write-wins replacement.
- Separate sessions from exercise/set rows so one set edit does not overwrite unrelated changes. During an active workout, persist local changes immediately and sync each change idempotently.
- Deletions create owner-scoped tombstones with a version; remote pulls apply tombstones before removing local cached rows.
- Pull server updates using `(user_id, updated_at, id)` cursor with overlap and version dedupe; do not rely only on client clocks.
- For simultaneous edits to the same scalar field, retain both versions and ask the user which to keep. Merge distinct set additions by stable IDs. Completed-session values should not be silently merged if the same set changed on two devices.
- After connectivity returns, replay in order by parent dependency, retry transient errors with bounded backoff, and halt on auth/RLS/conflict errors for user action.
- Sign-out locks the current cache immediately; unsynced state remains in that account namespace and can be resumed only after the same account authenticates.

## Verification required

Run two browser contexts for one account and another account against local Supabase; disconnect/reconnect; interrupt batches; repeat sends; exercise conflicts and tombstones; change accounts; verify no cache bleed; then install/update PWA and verify pending work survives reload. Realtime is not needed for the five-person pilot; foreground and reconnect sync is sufficient and cheaper.
