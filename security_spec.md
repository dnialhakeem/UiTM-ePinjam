# UiTM ePinjam Firestore Security Specification

## Data Invariants
1. `config/app` contains only non-PII application settings (`demoMode`, `allowedDomains`, `defaultLanguage`, `fridayBreakStart`, `fridayBreakEnd`, `slaAmberHours`, `slaRedHours`, `updatedAt`, `updatedBy`). Only `ORG_ADMIN` can create or update `config/app`.
2. `organizations` and `categories` are readable by authenticated users (`active == true` or admin) and writable exclusively by `ORG_ADMIN`.
3. `users/{userId}` stores user PII (`email`, `phone`, `studentOrStaffId`) and RBAC `role`. Read access is restricted strictly to the document owner (`request.auth.uid == userId`) or `OFFICER`/`ORG_ADMIN`.
4. During `users/{userId}` creation, a user cannot self-assign `ADVISOR`, `OFFICER`, or `ORG_ADMIN` unless backed by an active `roleAssignments/{email}` document (or bootstrapped admin email). Default self-signup role is strictly `STUDENT`.
5. During `users/{userId}` self-update, `role`, `uid`, `email`, and `createdAt` are immutable.
6. `roleAssignments/{email}` can only be read by the matching verified email owner or an `ORG_ADMIN`, and can only be written by `ORG_ADMIN`.

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `config/app` setting `demoMode: true`.
2. Student updating `config/app` to disable domain checks.
3. Unauthenticated `list` query on `users`.
4. Student A reading `users/{studentB_uid}` (PII leakage).
5. Student creating `users/{uid}` with `role: "ORG_ADMIN"` without a matching `roleAssignments/{email}` doc.
6. Student updating own `users/{uid}` doc with `role: "OFFICER"` (privilege escalation).
7. Student updating `users/{uid}` with an unallowed ghost field (`isVerified: true`).
8. Unverified email user (`email_verified == false`) attempting to create `roleAssignments` or `organizations`.
9. User creating `users/{otherUid}` spoofing `uid` field.
10. Officer attempting to write/delete `roleAssignments/{email}` (only `ORG_ADMIN` allowed).
11. Injecting an oversized >160-char string into `users/{uid}.email` or `displayName` >100 chars.
12. Spoofing `createdAt` or `updatedAt` with a past client timestamp instead of `request.time`.
