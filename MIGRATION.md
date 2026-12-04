# Moving a local Forma diary into an account

1. In the existing local app, export the diary while its owner controls the browser profile. Save the original backup separately. New builds offer encrypted export with a separate phrase, plus iOS-compatible plaintext JSON after an explicit privacy warning.
2. In the staging build, sign in to the target account and open Settings → Backup → Add records from a backup. The cloud build does not read any shared legacy keys in the browser.
3. Select the file. The app checks format, supported version, byte and record limits. Old files receive deterministic IDs for missing workout, food, machine and template IDs. Deliberately duplicate old entries get distinct stable IDs. Existing valid IDs stay intact.
4. Review the target email, source totals and the counts to add, already equal and differing. Import adds new records only. An existing record or tombstone with the same ID is never overwritten by import.
5. Confirm. The additions are written to the encrypted vault before the sync worker sends them. On connection failure the queue retries by operation ID. Check sync status and verify records on another client.
6. Keep the original backup as recovery. A failed import can be retried; current records stay intact and same-ID differences require manual reconciliation.

Version-2 JSON retains active workout timestamps, home exercise counts and existing food IDs as optional compatible fields. The encrypted envelope uses AES-GCM and PBKDF2-SHA-256. Personal photo bytes remain device-local or in the explicit backup; the server syncs text and the photo indicator. The app excludes client secrets from both forms of export.
