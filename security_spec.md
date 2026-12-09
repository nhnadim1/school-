# Security Specification & Payload-First TDD

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. An `Exam` document at `/exams/{examId}` must have `ownerId == request.auth.uid` on creation, cannot change `ownerId` or `createdAt` on update, and requires `subjects` to be a non-empty bounded list (`1..20`) with valid subject structure.
3. A `StudentResult` document at `/exams/{examId}/students/{studentId}` cannot exist without a valid parent `Exam` at `/exams/{examId}` whose `ownerId == request.auth.uid`, and `data.examId` must match `{examId}`.
4. All `list` queries on `/exams` and `/exams/{examId}/students` enforce `resource.data.ownerId == request.auth.uid` at the rule layer (no blanket reads).
5. All writes require `request.auth.token.email_verified == true` and server timestamps (`request.time`) for `createdAt` and `updatedAt`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read `/exams` or write `/exams/e1` with `auth: null`.
2. **Unverified Email Write**: Write `/exams/e1` with `email_verified: false`.
3. **Owner Spoofing on Exam Create**: User `u1` creates `/exams/e1` with `ownerId: "u2"`.
4. **Shadow Field Injection on Exam Create**: User `u1` creates `/exams/e1` with an extra key `isAdmin: true`.
5. **Owner Transfer on Exam Update**: User `u1` updates `/exams/e1` changing `ownerId` from `"u1"` to `"u2"`.
6. **Client Timestamp Forgery**: User `u1` creates `/exams/e1` with a backdated `createdAt` not equal to `request.time`.
7. **ID Poisoning**: User `u1` creates `/exams/invalid$id!` with disallowed characters or > 128 chars.
8. **Unbounded Subjects Array**: User `u1` creates `/exams/e1` with `subjects` having 21 items or empty `[]`.
9. **Orphaned Student Write**: User `u1` creates `/exams/nonexistent/students/s1` where parent exam does not exist.
10. **Cross-Tenant Student Write**: User `u2` attempts to create `/exams/e1/students/s1` where `/exams/e1` is owned by `u1`.
11. **ExamId Mismatch on Student Create**: User `u1` creates `/exams/e1/students/s1` with `examId: "e2"`.
12. **Blanket List Scraping**: User `u2` queries `/exams` without filtering `ownerId == "u2"` (rule `resource.data.ownerId == request.auth.uid` rejects).
