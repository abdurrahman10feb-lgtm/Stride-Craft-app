# Security Specification: StrideCraft Fitness & Weight Loss Tracker

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`dailyLogs`, `weightLogs`, `workoutLogs`) is readable and writable exclusively by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate Integrity**: Subcollection documents (`dailyLogs`, `weightLogs`, `workoutLogs`) cannot be created or updated unless the parent `/users/{userId}` document exists.
3. **Path-Payload Identity Sync**: Path variable `{userId}` must equal `request.resource.data.uid` and `request.auth.uid`.
4. **Immutable Provenance**: `uid` and `createdAt` / `completedAt` fields cannot be mutated after document creation.
5. **Server Timestamp Enforcement**: `createdAt`, `updatedAt`, and `completedAt` must strictly equal `request.time`.
6. **Bounded Payloads**: All strings, arrays (`unlockedThemes <= 10`, `unlockedBadges <= 24`, `completedWorkoutIds <= 20`), and numeric values (steps `0..200000`, weight `25..350`, height `100..250`, BMI `5..100`) are strictly bounded.
7. **Zero Shadow Fields**: `keys().hasOnly(...)` on create and `diff(...).affectedKeys().hasOnly(...)` on update block arbitrary extra fields.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read or write `/users/userA` with `request.auth == null`.
2. **Cross-User Profile Access**: `userB` attempting `get` or `update` on `/users/userA`.
3. **UID Spoofing on Create**: `userA` creating `/users/userA/weightLogs/log1` with `uid: "userB"`.
4. **Shadow Field Injection**: `userA` creating `/users/userA` with an unexpected `{ "isAdmin": true }` field.
5. **Client Timestamp Forgery**: `userA` creating `/users/userA/weightLogs/log1` with a backdated `createdAt` instead of `request.time`.
6. **Unverified Email Bypass**: User with `request.auth.token.email_verified == false` attempting to create a `DailyLog`.
7. **ID Poisoning**: Creating `/users/userA/weightLogs/bad$id!over128chars...` violating `isValidId()`.
8. **Type Poisoning on Update**: `userA` updating `/users/userA` setting `dailyStepGoal: "ten thousand"` (string instead of number).
9. **Unbounded Array Exhaustion**: `userA` updating `unlockedBadges` with 25+ items or non-string entries.
10. **Immutable Field Mutation**: `userA` updating `createdAt` or `uid` on `/users/userA`.
11. **Out-of-Range Weight / Step Injection**: `userA` writing `weightKg: 9999` or `steps: -500`.
12. **Blanket List Query**: `userB` attempting `list` on `/users/userA/weightLogs`.
