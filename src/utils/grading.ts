import {
  ComputedStudentResult,
  Exam,
  ExamStats,
  GradeScaleItem,
  StudentResult,
  Subject,
  SubjectEvaluation,
} from '../types/result';

export const BANGLADESH_GRADE_SCALE: GradeScaleItem[] = [
  { letter: 'A+', minPercent: 80, maxPercent: 100, point: 5.0, remark: 'অসাধারণ' },
  { letter: 'A', minPercent: 70, maxPercent: 79.99, point: 4.0, remark: 'উত্তম' },
  { letter: 'A-', minPercent: 60, maxPercent: 69.99, point: 3.5, remark: 'ভালো' },
  { letter: 'B', minPercent: 50, maxPercent: 59.99, point: 3.0, remark: 'সন্তোষজনক' },
  { letter: 'C', minPercent: 40, maxPercent: 49.99, point: 2.0, remark: 'চলনসই' },
  { letter: 'D', minPercent: 33, maxPercent: 39.99, point: 1.0, remark: 'নূন্যতম উত্তীর্ণ' },
  { letter: 'F', minPercent: 0, maxPercent: 32.99, point: 0.0, remark: 'অকৃতকার্য' },
];

export function evaluateSubjectMark(subject: Subject, obtainedRaw: number | undefined): SubjectEvaluation {
  if (obtainedRaw === undefined || Number.isNaN(obtainedRaw)) {
    return {
      subject,
      obtained: null,
      percentage: 0,
      letterGrade: 'F',
      gradePoint: 0,
      passed: false,
    };
  }

  const obtained = Math.max(0, Math.min(subject.fullMarks, obtainedRaw));
  const percentage = subject.fullMarks > 0 ? (obtained / subject.fullMarks) * 100 : 0;

  if (obtained < subject.passMarks) {
    return {
      subject,
      obtained,
      percentage,
      letterGrade: 'F',
      gradePoint: 0,
      passed: false,
    };
  }

  if (percentage >= 80) {
    return { subject, obtained, percentage, letterGrade: 'A+', gradePoint: 5.0, passed: true };
  }
  if (percentage >= 70) {
    return { subject, obtained, percentage, letterGrade: 'A', gradePoint: 4.0, passed: true };
  }
  if (percentage >= 60) {
    return { subject, obtained, percentage, letterGrade: 'A-', gradePoint: 3.5, passed: true };
  }
  if (percentage >= 50) {
    return { subject, obtained, percentage, letterGrade: 'B', gradePoint: 3.0, passed: true };
  }
  if (percentage >= 40) {
    return { subject, obtained, percentage, letterGrade: 'C', gradePoint: 2.0, passed: true };
  }

  return { subject, obtained, percentage, letterGrade: 'D', gradePoint: 1.0, passed: true };
}

export function getOverallGradeFromGpa(gpa: number, passed: boolean): string {
  if (!passed || gpa < 1.0) return 'F';
  if (gpa >= 5.0) return 'A+';
  if (gpa >= 4.0) return 'A';
  if (gpa >= 3.5) return 'A-';
  if (gpa >= 3.0) return 'B';
  if (gpa >= 2.0) return 'C';
  return 'D';
}

export function compareRollNumbers(a: string, b: string): number {
  const numA = Number(a.trim());
  const numB = Number(b.trim());
  if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
    return numA - numB;
  }
  return a.localeCompare(b, undefined, { numeric: true });
}

export function computeClassResults(exam: Exam, students: StudentResult[]): ComputedStudentResult[] {
  const rawComputed = students.map((student) => {
    const evaluations = exam.subjects.map((subj) => evaluateSubjectMark(subj, student.marks[subj.id]));
    const totalFullMarks = exam.subjects.reduce((acc, s) => acc + s.fullMarks, 0);
    const totalObtained = evaluations.reduce((acc, e) => acc + (e.obtained ?? 0), 0);
    const percentage = totalFullMarks > 0 ? (totalObtained / totalFullMarks) * 100 : 0;

    const failedEvals = evaluations.filter((e) => !e.passed);
    const failedCount = failedEvals.length;
    const failedSubjects = failedEvals.map((e) => e.subject.name);
    const passed = failedCount === 0 && exam.subjects.length > 0;

    const rawGpa =
      passed && evaluations.length > 0
        ? evaluations.reduce((acc, e) => acc + e.gradePoint, 0) / evaluations.length
        : 0;
    const gpa = Math.round(rawGpa * 100) / 100;
    const overallGrade = getOverallGradeFromGpa(gpa, passed);

    return {
      student,
      evaluations,
      totalFullMarks,
      totalObtained,
      percentage,
      gpa,
      overallGrade,
      passed,
      failedCount,
      failedSubjects,
      meritPosition: null as number | null,
    };
  });

  // Rank passed students by GPA desc, Total Obtained desc, Roll asc
  const passedSorted = rawComputed
    .filter((r) => r.passed)
    .sort((a, b) => {
      if (b.gpa !== a.gpa) return b.gpa - a.gpa;
      if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
      return compareRollNumbers(a.student.roll, b.student.roll);
    });

  const meritMap = new Map<string, number>();
  passedSorted.forEach((item, index) => {
    meritMap.set(item.student.id, index + 1);
  });

  return rawComputed.map((item) => ({
    ...item,
    meritPosition: meritMap.get(item.student.id) ?? null,
  }));
}

export function computeExamStats(results: ComputedStudentResult[]): ExamStats {
  const totalStudents = results.length;
  if (totalStudents === 0) {
    return {
      totalStudents: 0,
      passedCount: 0,
      failedCount: 0,
      passRate: 0,
      aPlusCount: 0,
      highestMarks: 0,
      averagePercentage: 0,
    };
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = totalStudents - passedCount;
  const passRate = (passedCount / totalStudents) * 100;
  const aPlusCount = results.filter((r) => r.overallGrade === 'A+').length;
  const highestMarks = Math.max(...results.map((r) => r.totalObtained));
  const averagePercentage = results.reduce((acc, r) => acc + r.percentage, 0) / totalStudents;

  return {
    totalStudents,
    passedCount,
    failedCount,
    passRate,
    aPlusCount,
    highestMarks,
    averagePercentage,
  };
}

export function formatBengaliOrdinal(position: number): string {
  if (position === 1) return '১ম';
  if (position === 2) return '২য়';
  if (position === 3) return '৩য়';
  if (position === 4) return '৪র্থ';
  if (position === 5) return '৫ম';
  if (position === 6) return '৬ষ্ঠ';
  if (position === 7) return '৭ম';
  if (position === 8) return '৮ম';
  if (position === 9) return '৯ম';
  if (position === 10) return '১০ম';
  return `${position}-তম`;
}

export function exportResultSheetCSV(exam: Exam, results: ComputedStudentResult[]): void {
  const headers = [
    'রোল',
    'শিক্ষার্থীর নাম',
    ...exam.subjects.flatMap((s) => [`${s.name} (${s.fullMarks})`, `${s.name} গ্রেড`]),
    `মোট নম্বর (${exam.subjects.reduce((sum, s) => sum + s.fullMarks, 0)})`,
    'শতকরা (%)',
    'জিপিএ (GPA)',
    'চূড়ান্ত গ্রেড',
    'ফলাফল',
    'মেধাক্রম',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = results.map((r) => [
    r.student.roll,
    r.student.name,
    ...r.evaluations.flatMap((e) => [e.obtained ?? 0, e.letterGrade]),
    r.totalObtained,
    r.percentage.toFixed(1),
    r.gpa.toFixed(2),
    r.overallGrade,
    r.passed ? 'উত্তীর্ণ' : `অকৃতকার্য (${r.failedCount} বিষয়)`,
    r.meritPosition ? String(r.meritPosition) : '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = `${exam.className}_${exam.examTitle}`.replace(/\s+/g, '_');
  link.href = url;
  link.setAttribute('download', `result_sheet_${safeName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const CLASS_ORDER_MAP: Record<string, number> = {
  'শিশু': 0,
  'প্রথম': 1,
  '১ম': 1,
  'দ্বিতীয়': 2,
  '২য়': 2,
  'তৃতীয়': 3,
  '৩য়': 3,
  'চতুর্থ': 4,
  '৪র্থ': 4,
  'পঞ্চম': 5,
  '৫ম': 5,
  'ষষ্ঠ': 6,
  '৬ষ্ঠ': 6,
  'সপ্তম': 7,
  '৭ম': 7,
  'অষ্টম': 8,
  '৮ম': 8,
  'নবম': 9,
  '৯ম': 9,
  'দশম': 10,
  '১০ম': 10,
  'একাদশ': 11,
  'দ্বাদশ': 12,
};

function getClassRank(className: string): number {
  for (const [key, rank] of Object.entries(CLASS_ORDER_MAP)) {
    if (className.includes(key)) return rank;
  }
  const numMatch = className.match(/\d+/);
  if (numMatch) return Number(numMatch[0]);
  return 999;
}

export function compareClassNames(a: string, b: string): number {
  const rankA = getClassRank(a);
  const rankB = getClassRank(b);
  if (rankA !== rankB) return rankA - rankB;
  return a.localeCompare(b, 'bn');
}

export interface ClassWiseSummaryRow {
  exam: Exam;
  stats: ExamStats;
  topStudentName: string | null;
  topStudentGpa: number | null;
  results: ComputedStudentResult[];
}

export function exportClassWiseSummaryCSV(rows: ClassWiseSummaryRow[]): void {
  const headers = [
    'শ্রেণি',
    'শাখা',
    'পরীক্ষার নাম',
    'শিক্ষাবর্ষ',
    'মোট পরীক্ষার্থী',
    'উত্তীর্ণ',
    'অকৃতকার্য',
    'পাসের হার (%)',
    'A+ সংখ্যা',
    'সর্বোচ্চ নম্বর',
    'প্রথম স্থান',
    'সর্বোচ্চ GPA',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const dataRows = rows.map((item) => [
    item.exam.className,
    item.exam.section || '-',
    item.exam.examTitle,
    item.exam.academicYear,
    item.stats.totalStudents,
    item.stats.passedCount,
    item.stats.failedCount,
    item.stats.passRate.toFixed(1),
    item.stats.aPlusCount,
    item.stats.highestMarks,
    item.topStudentName || '-',
    item.topStudentGpa !== null ? item.topStudentGpa.toFixed(2) : '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...dataRows.map((r) => r.map(escapeCsv).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'class_wise_result_summary.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface ParsedBulkRow {
  roll: string;
  name: string;
  marks: Record<string, number>;
}

export function parseBulkStudentRows(rawText: string, subjects: Subject[]): ParsedBulkRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ParsedBulkRow[] = [];
  for (const line of lines) {
    // Support tab-separated (copied from Excel) or comma-separated
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cells = line.split(delimiter).map((c) => c.trim());
    if (cells.length < 2) continue;

    const roll = cells[0];
    const name = cells[1];
    if (!roll || !name) continue;

    const marks: Record<string, number> = {};
    subjects.forEach((subj, idx) => {
      const rawMark = cells[idx + 2];
      if (rawMark !== undefined && rawMark !== '') {
        const num = Number(rawMark);
        if (!Number.isNaN(num)) {
          marks[subj.id] = Math.max(0, Math.min(subj.fullMarks, num));
        }
      }
    });

    parsed.push({ roll, name, marks });
  }
  return parsed;
}
