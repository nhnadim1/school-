import { Exam, FIELD_LIMITS, StudentResult, Subject } from '../types/result';
import { ParsedBulkRow } from '../utils/grading';

const LOCAL_EXAMS_KEY = 'result_registry_local_exams_v1';
const LOCAL_STUDENTS_PREFIX = 'result_registry_local_students_v1_';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function loadLocalExams(): Exam[] {
  try {
    const raw = localStorage.getItem(LOCAL_EXAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Exam[]) : [];
  } catch {
    return [];
  }
}

function saveLocalExams(exams: Exam[]): void {
  localStorage.setItem(LOCAL_EXAMS_KEY, JSON.stringify(exams));
}

export function loadLocalStudents(examId: string): StudentResult[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_STUDENTS_PREFIX}${examId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentResult[]) : [];
  } catch {
    return [];
  }
}

function saveLocalStudents(examId: string, students: StudentResult[]): void {
  localStorage.setItem(`${LOCAL_STUDENTS_PREFIX}${examId}`, JSON.stringify(students));
}

export function createLocalExam(input: {
  schoolName: string;
  schoolAddress: string;
  examTitle: string;
  className: string;
  section: string;
  academicYear: string;
  subjects: Subject[];
}): Exam {
  const newExam: Exam = {
    id: makeId('exam'),
    ownerId: 'local_user',
    schoolName: input.schoolName.trim().slice(0, FIELD_LIMITS.SCHOOL_NAME_MAX),
    schoolAddress: input.schoolAddress.trim().slice(0, FIELD_LIMITS.SCHOOL_ADDRESS_MAX),
    examTitle: input.examTitle.trim().slice(0, FIELD_LIMITS.EXAM_TITLE_MAX),
    className: input.className.trim().slice(0, FIELD_LIMITS.CLASS_NAME_MAX),
    section: input.section.trim().slice(0, FIELD_LIMITS.SECTION_MAX),
    academicYear: input.academicYear.trim().slice(0, FIELD_LIMITS.ACADEMIC_YEAR_MAX),
    subjects: input.subjects,
  };
  const current = loadLocalExams();
  saveLocalExams([newExam, ...current]);
  return newExam;
}

export function updateLocalExam(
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
): Exam[] {
  const current = loadLocalExams();
  const updated = current.map((ex) => (ex.id === examId ? { ...ex, ...updates } : ex));
  saveLocalExams(updated);
  return updated;
}

export function deleteLocalExam(examId: string): Exam[] {
  const current = loadLocalExams().filter((ex) => ex.id !== examId);
  saveLocalExams(current);
  localStorage.removeItem(`${LOCAL_STUDENTS_PREFIX}${examId}`);
  return current;
}

export function addLocalStudent(
  examId: string,
  roll: string,
  name: string,
  marks: Record<string, number>
): StudentResult[] {
  const current = loadLocalStudents(examId);
  const next: StudentResult = {
    id: makeId('stu'),
    examId,
    ownerId: 'local_user',
    roll: roll.trim().slice(0, FIELD_LIMITS.ROLL_MAX),
    name: name.trim().slice(0, FIELD_LIMITS.STUDENT_NAME_MAX),
    marks,
  };
  const updated = [...current, next];
  saveLocalStudents(examId, updated);
  return updated;
}

export function updateLocalStudent(
  examId: string,
  studentId: string,
  updates: { roll?: string; name?: string; marks?: Record<string, number> }
): StudentResult[] {
  const current = loadLocalStudents(examId);
  const updated = current.map((s) => (s.id === studentId ? { ...s, ...updates } : s));
  saveLocalStudents(examId, updated);
  return updated;
}

export function deleteLocalStudent(examId: string, studentId: string): StudentResult[] {
  const updated = loadLocalStudents(examId).filter((s) => s.id !== studentId);
  saveLocalStudents(examId, updated);
  return updated;
}

export function batchImportLocalStudents(examId: string, rows: ParsedBulkRow[]): StudentResult[] {
  const current = loadLocalStudents(examId);
  const added: StudentResult[] = rows.map((row) => ({
    id: makeId('stu'),
    examId,
    ownerId: 'local_user',
    roll: row.roll.trim().slice(0, FIELD_LIMITS.ROLL_MAX),
    name: row.name.trim().slice(0, FIELD_LIMITS.STUDENT_NAME_MAX),
    marks: row.marks,
  }));
  const updated = [...current, ...added];
  saveLocalStudents(examId, updated);
  return updated;
}

export function seedLocalSampleExam(): Exam {
  const subjects: Subject[] = [
    { id: 'bangla', name: 'বাংলা', fullMarks: 100, passMarks: 33 },
    { id: 'english', name: 'ইংরেজি', fullMarks: 100, passMarks: 33 },
    { id: 'math', name: 'গণিত', fullMarks: 100, passMarks: 33 },
    { id: 'science', name: 'বিজ্ঞান', fullMarks: 100, passMarks: 33 },
    { id: 'bgs', name: 'বাংলাদেশ ও বিশ্বপরিচয়', fullMarks: 100, passMarks: 33 },
    { id: 'ict', name: 'তথ্য ও যোগাযোগ প্রযুক্তি', fullMarks: 50, passMarks: 17 },
  ];

  const exam = createLocalExam({
    schoolName: 'আদর্শ সরকারি উচ্চ বিদ্যালয়',
    schoolAddress: 'মিরপুর, ঢাকা-১২১৬',
    examTitle: 'বার্ষিক পরীক্ষা ২০২৬',
    className: 'অষ্টম শ্রেণি',
    section: 'ক',
    academicYear: '২০২৬',
    subjects,
  });

  const samples = [
    { roll: '01', name: 'তানভীর আহমেদ', marks: { bangla: 86, english: 82, math: 94, science: 88, bgs: 81, ict: 45 } },
    { roll: '02', name: 'নুসরাত জাহান মিম', marks: { bangla: 91, english: 87, math: 89, science: 92, bgs: 85, ict: 47 } },
    { roll: '03', name: 'রাফিউল ইসলাম', marks: { bangla: 74, english: 68, math: 78, science: 72, bgs: 70, ict: 38 } },
    { roll: '04', name: 'সাদিয়া আফরিন', marks: { bangla: 79, english: 75, math: 65, science: 74, bgs: 76, ict: 41 } },
    { roll: '05', name: 'মাহমুদুল হাসান', marks: { bangla: 62, english: 55, math: 28, science: 58, bgs: 61, ict: 34 } },
    { roll: '06', name: 'ফারহানা আক্তার', marks: { bangla: 68, english: 64, math: 59, science: 63, bgs: 66, ict: 36 } },
  ];

  const students: StudentResult[] = samples.map((s) => ({
    id: makeId('stu'),
    examId: exam.id,
    ownerId: 'local_user',
    roll: s.roll,
    name: s.name,
    marks: s.marks,
  }));
  saveLocalStudents(exam.id, students);
  return exam;
}
