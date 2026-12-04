# Forma device and offline synchronization

## Client behavior

- Every cloud account owns one encrypted IndexedDB vault at the browser origin. The vault contains the server snapshot, last cursor, media retained on this device and the outbox. Writes are serialized, and the pending batch is saved before the network sends it.
- An active session continues to accept diary changes without connectivity. A cold start or PWA reload requires online sign-in to unlock the vault. A recovered account needs its previous password to decrypt and re-key data already queued on that device.
- Sync runs after edits and on startup, reconnect, foreground and manual request. An idle open tab pulls about once a minute. IndexedDB failures are surfaced; cloud mode has no plaintext fallback.
- Logout flushes durable records, hides the diary and discards the active session. Pending changes stay encrypted for the same account.

## Concurrent changes

- Each operation covers a single diary record and includes a stable UUID plus the expected revision of the last version visible to the editor. Edits arriving while an earlier operation is in flight are retained separately until its acknowledgement.
- Supabase records acknowledgements and a monotonically increasing cursor per owner. The database sends changed rows, including tombstones. Lost responses can be retried without duplicating changes.
- Concurrent changes to the same record prompt a choice between the local and server version in Settings. A workout is the unit of conflict, including all its exercises and sets. Independent workouts, settings and other entries do not overwrite one another.
- No Realtime subscriptions and no private media transfers are configured. Tombstones and operation receipts are retained for now. Define retention with evidence from pilot usage before purging them.
