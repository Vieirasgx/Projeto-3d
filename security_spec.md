# Security Specification — Horta Escolar 3D

## Data Invariants
1. `users/{userId}` stores only non-PII visitor progress (`displayName`, `shirtColor`, `gender`, `score`, `goals`, `seedsCollected`, `likedProjects`, `missions`, `stamps`). Email PII is strictly isolated under `users/{userId}/private/{docId}` and readable only by the owner or verified admin.
2. All standard writes require an authenticated user with `request.auth.token.email_verified == true` and strict key/type/size validation.
3. Collection `list` queries are disabled (`allow list: if false;`) across all paths; clients only perform bounded single-document `get` reads on known room IDs or owned user paths.
4. `rooms/{roomId}/mural/{muralId}` and `rooms/{roomId}/podium/{podiumId}` are parent-gated on `exists(/databases/$(database)/documents/rooms/$(roomId))`.
5. `createdAt` and `ownerUid`/`uid`/`roomId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. Only verified admins (`gabrielsousavieiralemesg@gmail.com` or registered `/admins/{uid}`) may delete documents, manage `/admins`, or overwrite `skyPreset`/`rain` on rooms they do not own.

## The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Room Create**: Unauthenticated client writes `/rooms/escola`. Expect `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/rooms/escola`. Expect `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Verified user includes `{ isAdmin: true }` in `/users/{uid}` create/update. Expect `PERMISSION_DENIED`.
4. **UID Spoofing on Profile**: Verified user writes `/users/otherUid` or sets `uid: "otherUid"`. Expect `PERMISSION_DENIED`.
5. **PII Cross-User Read**: User A reads `/users/userB/private/info`. Expect `PERMISSION_DENIED`.
6. **Privilege Escalation on `/admins`**: Non-admin verified user attempts to create `/admins/{uid}`. Expect `PERMISSION_DENIED`.
7. **Collection Scraping (`list`)**: Any client runs `getDocs(collection(db, 'users'))` or `collection(db, 'rooms')`. Expect `PERMISSION_DENIED`.
8. **Fake Timestamp Forgery**: Client submits `createdAt` or `updatedAt` not matching server `request.time`. Expect `PERMISSION_DENIED`.
9. **Immutable Owner Tampering**: Contributor updates `ownerUid` or `createdAt` on `/rooms/escola`. Expect `PERMISSION_DENIED`.
10. **Unbounded Spray Array Poisoning**: Client submits 500 strokes (`> 350`) or oversized 2KB ID string in `mural`. Expect `PERMISSION_DENIED`.
11. **Orphan Subcollection Creation**: Client creates `/rooms/nonexistent/mural/current` without parent `/rooms/nonexistent`. Expect `PERMISSION_DENIED`.
12. **Admin Weather Override by Non-Owner**: Non-owner contributor changes `skyPreset` or `rain` on `/rooms/escola`. Expect `PERMISSION_DENIED`.
