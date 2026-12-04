# Forma database and migrations

Applied to `forma-staging` and recorded in the Supabase migration ledger:

1. `supabase/migrations/20261128195036_forma_account_sync.sql` creates memberships, records, receipts, RLS and the write RPC.
2. `supabase/migrations/20261128195210_forma_sync_cursor.sql` adds the owner-local cursor, increments it under an advisory transaction lock and rejects updates that skip a revision.

| Object | Contract |
|---|---|
| `forma_members` | Primary key is an Auth UUID. The Auth FK cascades on user deletion. Members can read only their own membership. Invitations management requires an administrator. |
| `forma_records` | Primary key `(user_id,kind,record_id)`, owner FK to membership, record size/shape checks, per-record integer revision. SQL NULL payload is a tombstone. Owner change, cursor update and physical delete lack client grants. |
| `forma_receipts` | PK `(user_id,mutation_id)`. Keeps a SHA-256 payload fingerprint and acknowledged revision. A repeated operation returns the original revision. |
| `forma_push` | Security-invoker RPC, restricted to authenticated users. It derives the owner from `auth.uid()`, checks membership and compares expected revisions in the same transaction. A stale write returns a null revision for that operation. |
| `forma_stamp_change` | Security-invoker trigger using an empty search path, callable via the trigger. It assigns the next cursor while holding the per-owner write lock. |

Workout exercises and sets are embedded in their owning workout row. The schema provides no child rows or foreign-workout links. Templates, exercise names and historical chat references are resolved only against the caller's own records or static catalogs. Changes to a single workout conflict at workout granularity. Nutrition presets and built-in programs stay static. Goals, program selection and user settings persist; progress charts and personal records are derived.
