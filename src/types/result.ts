export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 100,
  SCHOOL_NAME_MAX: 150,
  SCHOOL_ADDRESS_MAX: 200,
  EXAM_TITLE_MAX: 120,
  CLASS_NAME_MAX: 80,
  SECTION_MAX: 40,
  ACADEMIC_YEAR_MAX: 20,
  SUBJECT_NAME_MAX: 80,
  MAX_SUBJECTS: 20,
  ROLL_MAX: 20,
  STUDENT_NAME_MAX: 100,
} as const;

export interface Subject {
  id: string;
  name: string;
  fullMarks: number;
  passMarks: number;
}

export interface Exam {
  id: string;
  ownerId: string;
  schoolName: string;
  schoolAddress: string;
  examTitle: string;
  className: string;
  section: string;
  academicYear: string;
  subjects: Subject[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentResult {
  id: string;
  examId: string;
  ownerId: string;
  roll: string;
  name: string;
  marks: Record<string, number>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  schoolName: string;
  schoolAddress: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GradeScaleItem {
  letter: string;
  minPercent: number;
  maxPercent: number;
  point: number;
  remark: string;
}

export interface SubjectEvaluation {
  subject: Subject;
  obtained: number | null;
  percentage: number;
  letterGrade: string;
  gradePoint: number;
  passed: boolean;
}

export interface ComputedStudentResult {
  student: StudentResult;
  evaluations: SubjectEvaluation[];
  totalFullMarks: number;
  totalObtained: number;
  percentage: number;
  gpa: number;
  overallGrade: string;
  passed: boolean;
  failedCount: number;
  failedSubjects: string[];
  meritPosition: number | null;
}

export interface ExamStats {
  totalStudents: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  aPlusCount: number;
  highestMarks: number;
  averagePercentage: number;
}
