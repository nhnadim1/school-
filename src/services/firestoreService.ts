import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Exam, FIELD_LIMITS, StudentResult, Subject, UserProfile } from '../types/result';
import { ParsedBulkRow } from '../utils/grading';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeSubjects(subjects: Subject[]): Subject[] {
  return subjects.slice(0, FIELD_LIMITS.MAX_SUBJECTS).map((s, idx) => {
    const safeId = FIELD_LIMITS.ID_PATTERN.test(s.id) ? s.id.slice(0, FIELD_LIMITS.ID_MAX) : `sub_${idx + 1}`;
    const fullMarks = Math.max(1, Math.min(1000, Math.round(Number(s.fullMarks) || 100)));
    const passMarks = Math.max(0, Math.min(fullMarks, Math.round(Number(s.passMarks) || 33)));
    return {
      id: safeId,
      name: clampString(s.name || `বিষয় ${idx + 1}`, FIELD_LIMITS.SUBJECT_NAME_MAX),
      fullMarks,
      passMarks,
    };
  });
}

function sanitizeMarks(marks: Record<string, number>, subjects: Subject[]): Record<string, number> {
  const validSubjectMap = new Map(subjects.map((s) => [s.id, s]));
  const result: Record<string, number> = {};
  for (const [subId, rawVal] of Object.entries(marks)) {
    const subj = validSubjectMap.get(subId);
    if (!subj) continue;
    const num = Number(rawVal);
    if (!Number.isNaN(num)) {
      result[subId] = Math.max(0, Math.min(subj.fullMarks, Math.round(num * 100) / 100));
    }
  }
  return result;
}

export async function getOrCreateUserProfile(
  uid: string,
  displayName: string
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profilePayload = {
      uid,
      displayName: clampString(displayName || 'শিক্ষক', FIELD_LIMITS.DISPLAY_NAME_MAX),
      schoolName: 'আদর্শ উচ্চ বিদ্যালয়',
      schoolAddress: 'ঢাকা, বাংলাদেশ',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      uid,
      displayName: profilePayload.displayName,
      schoolName: profilePayload.schoolName,
      schoolAddress: profilePayload.schoolAddress,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserSchoolDefaults(
  uid: string,
  displayName: string,
  schoolName: string,
  schoolAddress: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(displayName || 'শিক্ষক', FIELD_LIMITS.DISPLAY_NAME_MAX),
      schoolName: clampString(schoolName, FIELD_LIMITS.SCHOOL_NAME_MAX),
      schoolAddress: clampString(schoolAddress, FIELD_LIMITS.SCHOOL_ADDRESS_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserExams(uid: string): Promise<Exam[]> {
  const path = 'exams';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateExamInput {
  ownerId: string;
  schoolName: string;
  schoolAddress: string;
  examTitle: string;
  className: string;
  section: string;
  academicYear: string;
  subjects: Subject[];
}

export async function createExam(input: CreateExamInput): Promise<Exam> {
  const examRef = doc(collection(db, 'exams'));
  const path = `exams/${examRef.id}`;
  const cleanSubjects = sanitizeSubjects(input.subjects);
  const payload = {
    ownerId: input.ownerId,
    schoolName: clampString(input.schoolName || 'আদর্শ উচ্চ বিদ্যালয়', FIELD_LIMITS.SCHOOL_NAME_MAX),
    schoolAddress: clampString(input.schoolAddress || '', FIELD_LIMITS.SCHOOL_ADDRESS_MAX),
    examTitle: clampString(input.examTitle || 'বার্ষিক পরীক্ষা', FIELD_LIMITS.EXAM_TITLE_MAX),
    className: clampString(input.className || 'অষ্টম শ্রেণি', FIELD_LIMITS.CLASS_NAME_MAX),
    section: clampString(input.section || '', FIELD_LIMITS.SECTION_MAX),
    academicYear: clampString(input.academicYear || '২০২৬', FIELD_LIMITS.ACADEMIC_YEAR_MAX),
    subjects: cleanSubjects,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(examRef, payload);
    return {
      id: examRef.id,
      ...payload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExamDetails(
  examId: string,
  updates: {
    schoolName: string;
    schoolAddress: string;
    examTitle: string;
    className: string;
    section: string;
    academicYear: string;
    subjects: Subject[];
  }
): Promise<void> {
  const path = `exams/${examId}`;
  try {
    await updateDoc(doc(db, 'exams', examId), {
      schoolName: clampString(updates.schoolName || 'আদর্শ উচ্চ বিদ্যালয়', FIELD_LIMITS.SCHOOL_NAME_MAX),
      schoolAddress: clampString(updates.schoolAddress || '', FIELD_LIMITS.SCHOOL_ADDRESS_MAX),
      examTitle: clampString(updates.examTitle, FIELD_LIMITS.EXAM_TITLE_MAX),
      className: clampString(updates.className, FIELD_LIMITS.CLASS_NAME_MAX),
      section: clampString(updates.section, FIELD_LIMITS.SECTION_MAX),
      academicYear: clampString(updates.academicYear, FIELD_LIMITS.ACADEMIC_YEAR_MAX),
      subjects: sanitizeSubjects(updates.subjects),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExamAndStudents(examId: string, uid: string): Promise<void> {
  const studentsPath = `exams/${examId}/students`;
  try {
    const q = query(collection(db, studentsPath), where('ownerId', '==', uid), limit(200));
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'exams', examId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `exams/${examId}`);
  }
}

export function subscribeExamStudents(
  examId: string,
  uid: string,
  onData: (students: StudentResult[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = `exams/${examId}/students`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: StudentResult[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StudentResult, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addStudentResult(
  exam: Exam,
  uid: string,
  roll: string,
  name: string,
  marks: Record<string, number>
): Promise<void> {
  const colRef = collection(db, 'exams', exam.id, 'students');
  const studentRef = doc(colRef);
  const path = `exams/${exam.id}/students/${studentRef.id}`;
  try {
    await setDoc(studentRef, {
      examId: exam.id,
      ownerId: uid,
      roll: clampString(roll, FIELD_LIMITS.ROLL_MAX),
      name: clampString(name, FIELD_LIMITS.STUDENT_NAME_MAX),
      marks: sanitizeMarks(marks, exam.subjects),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentResult(
  exam: Exam,
  studentId: string,
  updates: { roll?: string; name?: string; marks?: Record<string, number> }
): Promise<void> {
  const path = `exams/${exam.id}/students/${studentId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.roll !== undefined) {
    payload.roll = clampString(updates.roll, FIELD_LIMITS.ROLL_MAX);
  }
  if (updates.name !== undefined) {
    payload.name = clampString(updates.name, FIELD_LIMITS.STUDENT_NAME_MAX);
  }
  if (updates.marks !== undefined) {
    payload.marks = sanitizeMarks(updates.marks, exam.subjects);
  }

  try {
    await updateDoc(doc(db, 'exams', exam.id, 'students', studentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentResult(examId: string, studentId: string): Promise<void> {
  const path = `exams/${examId}/students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'exams', examId, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchImportStudents(
  exam: Exam,
  uid: string,
  rows: ParsedBulkRow[]
): Promise<void> {
  const path = `exams/${exam.id}/students`;
  try {
    const chunkSize = 100;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const row of chunk) {
        const studentRef = doc(collection(db, path));
        batch.set(studentRef, {
          examId: exam.id,
          ownerId: uid,
          roll: clampString(row.roll, FIELD_LIMITS.ROLL_MAX),
          name: clampString(row.name, FIELD_LIMITS.STUDENT_NAME_MAX),
          marks: sanitizeMarks(row.marks, exam.subjects),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleExamForUser(
  uid: string,
  schoolName: string,
  schoolAddress: string
): Promise<Exam> {
  const subjects: Subject[] = [
    { id: 'bangla', name: 'বাংলা', fullMarks: 100, passMarks: 33 },
    { id: 'english', name: 'ইংরেজি', fullMarks: 100, passMarks: 33 },
    { id: 'math', name: 'গণিত', fullMarks: 100, passMarks: 33 },
    { id: 'science', name: 'বিজ্ঞান', fullMarks: 100, passMarks: 33 },
    { id: 'bgs', name: 'বাংলাদেশ ও বিশ্বপরিচয়', fullMarks: 100, passMarks: 33 },
    { id: 'ict', name: 'তথ্য ও যোগাযোগ প্রযুক্তি', fullMarks: 50, passMarks: 17 },
  ];

  const examRef = doc(collection(db, 'exams'));
  const examData = {
    ownerId: uid,
    schoolName: clampString(schoolName || 'আদর্শ সরকারি উচ্চ বিদ্যালয়', FIELD_LIMITS.SCHOOL_NAME_MAX),
    schoolAddress: clampString(schoolAddress || 'মিরপুর, ঢাকা-১২১৬', FIELD_LIMITS.SCHOOL_ADDRESS_MAX),
    examTitle: 'বার্ষিক পরীক্ষা ২০২৬',
    className: 'অষ্টম শ্রেণি',
    section: 'ক',
    academicYear: '২০২৬',
    subjects,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const sampleStudents = [
    { roll: '01', name: 'তানভীর আহমেদ', marks: { bangla: 86, english: 82, math: 94, science: 88, bgs: 81, ict: 45 } },
    { roll: '02', name: 'নুসরাত জাহান মিম', marks: { bangla: 91, english: 87, math: 89, science: 92, bgs: 85, ict: 47 } },
    { roll: '03', name: 'রাফিউল ইসলাম', marks: { bangla: 74, english: 68, math: 78, science: 72, bgs: 70, ict: 38 } },
    { roll: '04', name: 'সাদিয়া আফরিন', marks: { bangla: 79, english: 75, math: 65, science: 74, bgs: 76, ict: 41 } },
    { roll: '05', name: 'মাহমুদুল হাসান', marks: { bangla: 62, english: 55, math: 28, science: 58, bgs: 61, ict: 34 } },
    { roll: '06', name: 'ফারহানা আক্তার', marks: { bangla: 68, english: 64, math: 59, science: 63, bgs: 66, ict: 36 } },
  ];

  try {
    const batch = writeBatch(db);
    batch.set(examRef, examData);
    for (const s of sampleStudents) {
      const sRef = doc(collection(db, 'exams', examRef.id, 'students'));
      batch.set(sRef, {
        examId: examRef.id,
        ownerId: uid,
        roll: s.roll,
        name: s.name,
        marks: s.marks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return {
      id: examRef.id,
      ...examData,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `exams/${examRef.id}`);
  }
}

export async function fetchStudentsForExamOnce(
  examId: string,
  uid: string
): Promise<StudentResult[]> {
  const path = `exams/${examId}/students`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StudentResult, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
