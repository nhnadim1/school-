// Verification matrix for the Dirty Dozen adversarial payloads against firestore.rules.
// Intended for @firebase/rules-unit-testing when running against a local Firestore emulator.

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Exam Read',
    collectionPath: 'exams/exam_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Exam Create',
    collectionPath: 'exams/exam_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_1', examTitle: 'Test' },
  },
  {
    id: 3,
    name: 'Owner Spoofing on Exam Create',
    collectionPath: 'exams/exam_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'other_user', examTitle: 'Test' },
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Exam Create',
    collectionPath: 'exams/exam_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_1', examTitle: 'Test', isAdmin: true },
  },
  {
    id: 5,
    name: 'Owner Transfer on Exam Update',
    collectionPath: 'exams/exam_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'other_user' },
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    collectionPath: 'exams/exam_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_1', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning',
    collectionPath: 'exams/bad$id!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_1' },
  },
  {
    id: 8,
    name: 'Empty Subjects Array Bypass',
    collectionPath: 'exams/exam_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_1', subjects: [] },
  },
  {
    id: 9,
    name: 'Orphaned Student Write (Missing Parent Exam)',
    collectionPath: 'exams/missing_exam/students/student_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { examId: 'missing_exam', ownerId: 'user_1', roll: '1', name: 'Rahim', marks: {} },
  },
  {
    id: 10,
    name: 'Cross-Tenant Student Write',
    collectionPath: 'exams/exam_1/students/student_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { examId: 'exam_1', ownerId: 'user_2', roll: '1', name: 'Karim', marks: {} },
  },
  {
    id: 11,
    name: 'ExamId Mismatch in Student Payload',
    collectionPath: 'exams/exam_1/students/student_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { examId: 'exam_2', ownerId: 'user_1', roll: '1', name: 'Karim', marks: {} },
  },
  {
    id: 12,
    name: 'Blanket List Query Without Owner Scope',
    collectionPath: 'exams',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
