# Forma database design baseline

Status: logical mapping only; no SQL schema or migration has been applied.

## Existing local state mapped to entities

The v2 backup (`src/logic.js::makeBackup/readBackup`) currently stores measurements, exercises, workouts with nested exercises and sets, food entries, templates, machines, settings, and AI chats. IDs from existing backups are strings and must be retained during import. The global default exercise list and gym catalog are not user-owned diary data.

## Proposed tables

| Table | Ownership and role |
|---|---|
| `profiles` | `id` references `auth.users(id)`; minimal display/profile fields only. |
| `user_settings` | One row per user; preferences and goal settings; versioned. |
| `exercise_catalog` | Shared, read-only catalog keyed by stable slug; no `user_id`. |
| `user_exercises` | Owner-created or customized exercise metadata. |
| `workout_programs` | Owner's program definitions; the built-in program can remain versioned static seed data. |
| `workout_templates` | Owner's home/gym templates. |
| `workout_sessions` | Planned, active, and completed sessions; stable text ID, owner, timestamps, status, note, duration, optional program reference. |
| `workout_exercises` | Ordered exercise snapshot for a session; owner and parent session key. |
| `workout_sets` | Ordered set rows with weight, reps, level, warmup/done flags. |
| `food_entries` | Timestamped consumed items and nutrition values. Reusable product catalog is deferred until existing product UX is confirmed. |
| `body_measurements` | One row per measurement date/source; typed common values plus validated JSONB for the wider InBody ranges and segment metrics. |
| `ai_chats` | Owner-scoped chat metadata. |
| `ai_messages` | Ordered role/text/error metadata; no API key. Photo bytes should remain out of Postgres rows. |
| `sync_mutations` | Idempotency receipt/version metadata if an outbox receipt table is needed; avoid keeping duplicate full payloads. |

Personal records and analytics should be derived from completed sessions and body measurements, not stored as duplicate authoritative values.

## Integrity and access rules

- Use UUID user IDs from Auth. Retain current entity IDs as text during migration, with a unique/primary composite `(user_id, id)` key.
- Child tables also hold `user_id`; composite foreign keys point to `(user_id, parent_id)`.
- Use timestamps in UTC and a `version` integer for compare-and-swap updates. Soft deletion/tombstones carry `deleted_at` and version for sync.
- Add indexes beginning with `user_id` for owner-scoped lists, plus `(user_id, updated_at)` for sync pulls and `(user_id, date)` for timeline queries.
- Enable RLS on every public/API-exposed table. Owner policies use `auth.uid()` and explicit `TO authenticated`; anon access is denied. Shared catalog gets deliberate read-only grants/policy.
- JSONB is limited to settings and irregular InBody metrics; training exercise/set history is relational to enforce same-owner links and support targeted conflict handling.

This model must be checked against full workout, template, nutrition, and measurement shapes before generating migrations. Creating tables now would be speculative and untestable.
