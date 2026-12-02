# Security Specification & Payload-First Verification

## Data Invariants
1. Only an authenticated, email-verified administrator (`matlinkexpert@gmail.com` or registered `/admins/{uid}`) may create, update, or delete documents in `/published_projects/{projectId}`.
2. Public visitors may `get` or `list` `/published_projects` ONLY where `resource.data.status == 'published'`. Draft projects remain strictly inaccessible to unauthenticated or non-admin users.
3. Every `PublishedProject` document must enforce strict key allowlists (`hasAll` + `hasOnly`), bounded string/array lengths, regex-validated slug IDs (`^[a-zA-Z0-9_\-]+$`), immutable `authorUid` and `createdAt`, and server-enforced `request.time` timestamps.
4. No unverified email token (`email_verified == false`) is ever granted admin privileges.

## Adversarial Test Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous POST to `/published_projects/test-proj` -> Denied (`!isAdmin()`).
2. **Non-Admin Signed-In Create**: Signed-in standard Gmail user writes to `/published_projects/test-proj` -> Denied (`!isAdmin()`).
3. **Unverified Email Admin Spoof**: Token with `email: "matlinkexpert@gmail.com"` and `email_verified: false` -> Denied (`email_verified == true` check).
4. **Draft Data Leak via List**: Unauthenticated list query without `where('status', '==', 'published')` -> Denied (`resource.data.status == 'published'`).
5. **Draft Single-Doc Read**: Unauthenticated get of a document with `status: 'draft'` -> Denied.
6. **Shadow Field Injection**: Admin create payload includes undeclared field `isFeaturedSuperAdmin: true` -> Denied (`hasOnly(...)`).
7. **Author UID Spoofing**: Admin sets `authorUid: "someone-else"` != `request.auth.uid` -> Denied.
8. **Invalid Document ID Poisoning**: Document ID `../../etc/passwd` or >128 chars -> Denied (`isValidId`).
9. **Timestamp Forgery**: Client sends backdated `createdAt` != `request.time` -> Denied.
10. **Immutable Field Tampering**: Update attempts to change `authorUid` or `createdAt` -> Denied.
11. **Oversized Array Exhaustion**: `waveformTimeAxis` with 1,000 items or `mediaGallery` with 50 items -> Denied (`.size() <= MAX`).
12. **Self-Assigned Admin Escalation**: Non-admin user writes `/admins/{uid}` -> Denied.
