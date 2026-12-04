# Forma staging security

## Verified controls

- Two synthetic accounts authenticated through Supabase. PostgREST verified owner reads and writes, cross-account read and update returning no rows, denied physical deletion and spoofed ownership, denied owner changes, and denied anonymous reads and RPC calls.
- RLS runs with `auth.uid()`, explicit roles and owner predicates on all three public tables. Ordinary JWT user metadata has no authority. The API exposes no custom view or service key. An admission FK blocks records and receipts for users outside `forma_members`.
- The browser vault uses AES-GCM with a random IV, per-vault salt and PBKDF2-SHA-256 (600,000 iterations). Project and user IDs are associated data. The key and Auth tokens stay in memory. A newly signed-in account never opens another account's vault.
- Legacy records remain untouched at the source. The cloud build requires the owner to select a backup file explicitly. An origin-wide legacy IndexedDB or localStorage record has no trustworthy owner field.
- The browser bundle contains the publishable key and HTTPS API URL for staging. Scan for secret key patterns, JWT strings and the DeepSeek API host reported zero matches. A legacy DeepSeek key can be removed after confirmation. Its value is never read into the UI or used for an API request.
- AI endpoint: unauthenticated 401, authenticated disabled-provider 503. It never calls a provider. No private files were uploaded and no bucket exists.
- Security Advisor warned `auth_leaked_password_protection`; Supabase offers the check on Pro and above. Performance Advisor reported no findings. Synthetic passwords were generated randomly. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)

## Before inviting users

- Turn off public Auth signup in the staging Dashboard and verify `disable_signup: true` at `/auth/v1/settings`. The last observation was `false`; Dashboard requested an interactive sign-in. Membership already blocks unadmitted Auth users at the data layer.
- Verify invitations and email recovery using an approved route. Default SMTP sends up to two messages per hour only to project-team addresses. No invitations, recovery emails or paid SMTP were used. [Supabase Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- Provision the intended staging redirect allowlist, test expiry and recovery on real devices, and obtain explicit approval before deploying the source-only account deletion endpoint. Its risk is irreversible deletion through a privileged server credential.
- Test browsers on shared devices and keep the legacy export on an owner-controlled origin. Encryption protects the vault after logout; an open, unlocked tab can read its own data.
