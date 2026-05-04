# Security Spec for Kopastama

## Data Invariants
1. Attendance requires a valid member reference (or name check).
2. One attendance per user per day.
3. Admin access is restricted to a hardcoded identity or role. (Since we aren't using Firebase Auth for admin yet, we'll assume the client handles the pass 123065, BUT for DB safety, we should ideally restrict writes to a specific UID if we ever add Auth).
4. For now, since user didn't ask for Firebase Auth (email/pass), we are using Name/DOB. This is insecure for broad use, but we will protect as much as possible.

## Dirty Dozen Payloads (Rejection Tests)
1. Creating attendance with a future timestamp.
2. Deleting other users' attendance.
3. Modifying `settings` without admin credentials.
4. Creating a member without a Name or DOB.
5. Injecting a 1MB string into the `name` field.
6. Creating ads with malicious URLs.
7. Overwriting `settings/global` to disable attendance.
8. Listing all `messages` as a normal user.
9. Modifying attendance `monthKey` to fake leaderboard.
10. Creating attendance for a date that isn't TODAY.
11. Spoofing admin by trying to write to `information`.
12. Bulk deleting members.

## Draft Rules Logic
1. `members`: List/Get allowed if query matches Name/DOB.
2. `attendance`: Create allowed. Write-once (no update/delete from client).
3. `messages`: Create only.
4. `information`, `ads`, `settings`: Read-only.
