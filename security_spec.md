# Security Specification — Bilardo Skor Tablosu (Firestore)

## 1. Data Invariants
- Every document in `/tables/{tableId}` must have `tableId` matching the document path ID (`^[A-Z0-9_-]{1,24}$`).
- `ownerUid` must equal `request.auth.uid` on creation and cannot be changed on update.
- `updatedBy` must match `request.auth.uid` on every write.
- Only verified admins (`request.auth.token.email_verified == true` and matching `eennessakaoglu@gmail.com` or document owner) can create, list, update, or delete table records.
- `createdAt` must equal `request.time` on creation and remain immutable; `updatedAt` must equal `request.time` on every write.
- All strings (`player1Name`, `player2Name`, `clubPrefix`, `clubNumber`, `clubSuffix`, `decimalSeparator`) have strict min/max length bounds; `targetScore` is `null` or integer `5..200`; `shotClockSeconds` is integer `10..180`; `starter` is `1` or `2`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/tables/MASA-1`.
2. Unauthenticated `update` on `/tables/MASA-1`.
3. Unauthenticated `list` query on `/tables` collection.
4. Spoofed `ownerUid` (different from `request.auth.uid`) on `create`.
5. Unverified email token (`email_verified: false`) attempting `create` or `update`.
6. Ghost/shadow field injection (`isAdmin: true`) on `create` or `update`.
7. Oversized `player1Name` (> 24 chars) or 1MB payload poisoning on `tableId`.
8. Invalid `targetScore` (`9999` or string `"40"`).
9. Mutating immutable `createdAt` or `ownerUid` during `update`.
10. Client-forged `updatedAt` timestamp not equal to `request.time`.
11. Deleting `/tables/MASA-1` as a non-owner authenticated user.
12. `resetNonce` negative or non-integer tampering.
