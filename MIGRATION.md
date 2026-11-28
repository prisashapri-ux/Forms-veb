# Local data migration plan

Status: plan only; current backups and IndexedDB are unchanged.

## Source format

`src/logic.js::makeBackup` writes version 2 JSON; `readBackup` accepts legacy shape, validates fields, and fills defaults. Preserve that reader and add a separate importer into the server model. Never upload the DeepSeek key (it is not part of the backup contract).

## User-confirmed transfer

1. Back up local IndexedDB and let the user download the existing JSON backup.
2. Validate the file's size, JSON shape, supported version, IDs, dates, numeric ranges and record limits before any network call.
3. Authenticate; display the account and counts of measurements, workouts, sets, food rows, templates, and chats to be imported.
4. Let the user confirm. Preserve each source ID under the new owner; derive deterministic import operation IDs from the file fingerprint plus entity ID so retries are idempotent.
5. Import in bounded transactions/batches with parent rows before children. Recheck every owner-scoped relationship through RLS and composite FKs.
6. On retry, upsert only the same owner's stable IDs; never overwrite newer server versions silently. Record import batch state and counts.
7. Compare source counts and canonicalized content hashes to server results. Present discrepancies and do not clear local data.
8. Keep local state and backup until the user confirms the server copy is complete. On failure, resume or roll back only rows created by this import batch.

## Restore and export

- Existing restore is a whole-local-state replacement protected by a pre-restore snapshot. Server restore must be a distinct, explicit action with a preview and transaction; it must not silently replace current server data.
- Export must be owner-scoped, size-limited, schema-versioned, and clearly label the file unencrypted. A future encrypted backup needs a reviewed key derivation/encryption format and compatibility tests; don't describe plaintext JSON as protected.
- Old iOS-compatible version 2 backups remain importable. Round-trip tests must compare measurements, sessions, exercise sets, nutrition, templates and chats while excluding secrets.
