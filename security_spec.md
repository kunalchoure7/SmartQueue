# QueueLess Firestore Security Specification

## 1. Data Invariants
1. **Strict PII Isolation**: Email, phone number, and senior-citizen status are stored strictly in `/users/{userId}/private/profile` and are readable/writable only by the owning authenticated user (`request.auth.uid == userId`) or a verified Platform Administrator.
2. **No Self-Assigned Roles**: On `/users/{userId}` creation, non-admin users may only create a profile with `role == 'customer'` and cannot escalate `role` during updates.
3. **Owner-Scoped Subcollections**: `/users/{userId}/familyMembers/{memberId}` and `/users/{userId}/notifications/{notificationId}` enforce parent existence (`get()` / `exists()` Master Gate) and strict ownership matching `request.auth.uid == userId`.
4. **Booking Integrity & Terminal State Locking**: Customers can create bookings only for themselves (`incoming().userId == request.auth.uid`) with initial `status == 'waiting'`. Once a booking reaches a terminal state (`completed`, `cancelled`, or `missed`), non-admin updates are permanently denied.
5. **Verified Feedback Linkage**: Feedback creation requires `exists(/databases/$(database)/documents/bookings/$(incoming().bookingId))` and enforces rating bounds `1..5`.
6. **Organisation Verification Gate**: Organisation applications must be created with `status == 'pending'` and `applicantUid == request.auth.uid`. Only a verified Platform Administrator may transition `status` to `under_review`, `approved`, `rejected`, or `suspended`.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`, and `createdAt` is immutable on update.
8. **Path Variable & Payload Size Hardening**: Every document ID on single-document operations passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string field enforces explicit `.size()` boundaries.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Role Escalation on Create**: Creating `/users/u1` with `{ role: "platform_admin" }` as non-admin user `u1`.
2. **Role Escalation on Update**: Updating `/users/u1` with `{ role: "staff_operator" }` as user `u1`.
3. **Shadow Ghost Field Injection**: Creating `/bookings/b1` with an extra undeclared field `{ isVerifiedByAdmin: true }`.
4. **Cross-User PII Read**: Authenticated user `u2` attempting `get` on `/users/u1/private/profile`.
5. **Identity Spoofing on Booking**: User `u2` creating `/bookings/b2` with `{ userId: "u1" }`.
6. **Terminal State Mutation**: User `u1` updating a `/bookings/b1` document whose existing `status` is `'completed'`.
7. **State Shortcutting on Application**: Applicant `u1` creating `/organisationApplications/app1` with `{ status: "approved" }`.
8. **Orphaned Feedback Creation**: User `u1` creating `/feedback/f1` referencing a non-existent `bookingId: "missing-booking"`.
9. **ID Poisoning Attack**: Writing to `/bookings/invalid id with spaces and $$$` or a 300-character ID.
10. **Denial-of-Wallet Oversized String**: Submitting `/feedback/f1` with a 5000-character `comment` exceeding the 1000-character limit.
11. **Backdated Timestamp Spoofing**: Creating `/bookings/b3` with a client-supplied `createdAt` instead of server `request.time`.
12. **Unverified Email Admin Spoof**: Calling admin-only update with `email: "kunalchoure19@gmail.com"` when `email_verified == false`.
