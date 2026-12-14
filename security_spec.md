# Security Specification — KerjaKu

## 1. Data Invariants
1. User profile documents (`/users/{userId}`) may only be created, read, or updated by the verified owner (`request.auth.uid == userId` and `email_verified == true`).
2. Every `WorkShift`, `FinanceTransaction`, and `ScanLog` belongs strictly to a parent `/users/{userId}` document (`exists(/databases/$(database)/documents/users/$(userId))`) and must have `ownerId == request.auth.uid == userId`.
3. Every document ID (`userId`, `shiftId`, `transactionId`, `scanId`) must match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.
4. All string fields enforce explicit `minLength` and `maxLength` bounds; numeric fields enforce sane non-negative/bounded ranges (`hours > 0 && hours <= 24`, `hourlyRate >= 0`, `amount > 0`).
5. `createdAt` and `ownerId`/`userId` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. No shadow/extra fields are allowed on create (`keys().hasOnly(...)`) or update (`affectedKeys().hasOnly(...)`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/u1`**: `auth = null` -> DENIED.
2. **Cross-user read on `/users/u2`**: `auth.uid = 'u1'` -> DENIED.
3. **Unverified email write on `/users/u1`**: `auth.token.email_verified = false` -> DENIED.
4. **Shadow field on profile create**: `{ userId: 'u1', displayName: 'Raka', hourlyRate: 30611, monthlyTargetHours: 160, monthlySavingTarget: 2000000, isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> DENIED.
5. **Identity spoofing on shift create**: `/users/u1/shifts/s1` with `ownerId: 'u2'` -> DENIED.
6. **Orphaned shift write**: `/users/u1/shifts/s1` when `/users/u1` does not exist -> DENIED.
7. **ID poisoning**: `/users/u1/shifts/` with 200-char ID or invalid characters (`$bad!`) -> DENIED.
8. **Out-of-bounds shift hours**: `hours: 999` or `hours: -2` -> DENIED.
9. **Client-forged timestamp**: `createdAt: new Date('2020-01-01')` instead of `request.time` -> DENIED.
10. **Immutable owner mutation on shift update**: changing `ownerId` or `createdAt` during update -> DENIED.
11. **Invalid transaction enum**: `type: 'crypto'` or `category: 'unknown'` -> DENIED.
12. **Blanket list query without owner scope**: querying `/users/u2/transactions` as `u1` -> DENIED.
