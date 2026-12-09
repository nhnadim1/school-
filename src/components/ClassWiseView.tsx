import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FilePlus2,
  Printer,
} from 'lucide-react';
import { Exam, StudentResult } from '../types/result';
import {
  ClassWiseSummaryRow,
  compareClassNames,
  compareRollNumbers,
  computeClassResults,
  computeExamStats,
  exportClassWiseSummaryCSV,
  exportResultSheetCSV,
  formatBengaliOrdinal,
} from '../utils/grading';

interface ClassWiseViewProps {
  exams: Exam[];
  studentsByExam: Record<string, StudentResult[]>;
  loading: boolean;
  onSelectExamForEdit: (examId: string) => void;
  onCreateNewClass: () => void;
  onPrintClassSummary: (rows: ClassWiseSummaryRow[]) => void;
  onPrintAllClassesTabulation: (rows: ClassWiseSummaryRow[]) => void;
}

export const ClassWiseView: React.FC<ClassWiseViewProps> = ({
  exams,
  studentsByExam,
  loading,
  onSelectExamForEdit,
  onCreateNewClass,
  onPrintClassSummary,
  onPrintAllClassesTabulation,
}) => {
  const [selectedExamTitle, setSelectedExamTitle] = useState<string>('all');
  const [selectedClassName, setSelectedClassName] = useState<string>('all');
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);

  const uniqueExamTitles = useMemo(
    () => Array.from(new Set(exams.map((e) => e.examTitle))),
    [exams]
  );

  const uniqueClassNames = useMemo(
    () => Array.from(new Set(exams.map((e) => e.className))).sort(compareClassNames),
    [exams]
  );

  const summaryRows = useMemo<ClassWiseSummaryRow[]>(() => {
    const filtered = exams.filter((ex) => {
      if (selectedExamTitle !== 'all' && ex.examTitle !== selectedExamTitle) return false;
      if (selectedClassName !== 'all' && ex.className !== selectedClassName) return false;
      return true;
    });

    const sortedExams = [...filtered].sort((a, b) => {
      const clsCmp = compareClassNames(a.className, b.className);
      if (clsCmp !== 0) return clsCmp;
      return a.section.localeCompare(b.section, 'bn');
    });

    return sortedExams.map((exam) => {
      const students = studentsByExam[exam.id] || [];
      const results = computeClassResults(exam, students);
      const stats = computeExamStats(results);
      const topper = results.find((r) => r.meritPosition === 1) || null;
      return {
        exam,
        stats,
        topStudentName: topper ? topper.student.name : null,
        topStudentGpa: topper ? topper.gpa : null,
        results,
      };
    });
  }, [exams, studentsByExam, selectedExamTitle, selectedClassName]);

  const aggregateStats = useMemo(() => {
    const totalStudents = summaryRows.reduce((s, r) => s + r.stats.totalStudents, 0);
    const totalPassed = summaryRows.reduce((s, r) => s + r.stats.passedCount, 0);
    const totalFailed = summaryRows.reduce((s, r) => s + r.stats.failedCount, 0);
    const totalAPlus = summaryRows.reduce((s, r) => s + r.stats.aPlusCount, 0);
    const overallPassRate = totalStudents > 0 ? (totalPassed / totalStudents) * 100 : 0;
    return {
      totalClasses: summaryRows.length,
      totalStudents,
      totalPassed,
      totalFailed,
      totalAPlus,
      overallPassRate,
    };
  }, [summaryRows]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
        সকল শ্রেণির ফলাফল লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter & Export Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="whitespace-nowrap">পরীক্ষা:</span>
            <select
              value={selectedExamTitle}
              onChange={(e) => setSelectedExamTitle(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="all">সকল পরীক্ষা ({uniqueExamTitles.length})</option>
              {uniqueExamTitles.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="whitespace-nowrap">শ্রেণি:</span>
            <select
              value={selectedClassName}
              onChange={(e) => setSelectedClassName(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="all">সকল শ্রেণি ({uniqueClassNames.length})</option>
              {uniqueClassNames.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCreateNewClass}
            className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>নতুন শ্রেণি যোগ করুন</span>
          </button>

          <button
            type="button"
            disabled={summaryRows.length === 0}
            onClick={() => exportClassWiseSummaryCSV(summaryRows)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>সারাংশ CSV</span>
          </button>

          <button
            type="button"
            disabled={summaryRows.length === 0}
            onClick={() => onPrintClassSummary(summaryRows)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>ক্লাসওয়াইস সারাংশ প্রিন্ট</span>
          </button>

          <button
            type="button"
            disabled={summaryRows.length === 0}
            onClick={() => onPrintAllClassesTabulation(summaryRows)}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>সকল শ্রেণির শীট প্রিন্ট</span>
          </button>
        </div>
      </section>

      {/* Aggregate School KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">তালিকাভুক্ত শ্রেণি ও শাখা</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {aggregateStats.totalClasses}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">সর্বমোট পরীক্ষার্থী</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {aggregateStats.totalStudents}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">মোট উত্তীর্ণ ও পাসের হার</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {aggregateStats.totalPassed}{' '}
            <span className="text-sm font-normal text-slate-500">
              ({aggregateStats.overallPassRate.toFixed(1)}%)
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">সর্বমোট A+ প্রাপ্ত</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {aggregateStats.totalAPlus}
          </div>
        </div>
      </section>

      {/* Class-wise Summary Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-slate-900">ক্লাসওয়াইস রেজাল্ট শীট</h1>
            <p className="text-xs text-slate-500">
              প্রতিটি শ্রেণির সামগ্রিক ফলাফল তুলনা করুন অথবা বিস্তারিত শীট দেখুন
            </p>
          </div>
        </div>

        {summaryRows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              নির্বাচিত ফিল্টার অনুযায়ী কোনো শ্রেণির পরীক্ষা পাওয়া যায়নি।
            </p>
            <button
              type="button"
              onClick={onCreateNewClass}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
            >
              নতুন শ্রেণি যোগ করুন
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 text-left whitespace-nowrap">শ্রেণি ও শাখা</th>
                  <th className="py-3 px-3 text-left whitespace-nowrap">পরীক্ষা</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">পরীক্ষার্থী</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">উত্তীর্ণ</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">অকৃতকার্য</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">পাসের হার</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">A+</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">সর্বোচ্চ নম্বর</th>
                  <th className="py-3 px-3 text-left whitespace-nowrap">প্রথম স্থান</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaryRows.map((row) => {
                  const isExpanded = expandedExamId === row.exam.id;
                  const sortedStudents = [...row.results].sort((a, b) =>
                    compareRollNumbers(a.student.roll, b.student.roll)
                  );

                  return (
                    <React.Fragment key={row.exam.id}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedExamId(isExpanded ? null : row.exam.id)
                            }
                            className="inline-flex items-center gap-1.5 hover:text-emerald-700 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400" />
                            )}
                            <span>
                              {row.exam.className}
                              {row.exam.section ? ` (${row.exam.section})` : ''}
                            </span>
                          </button>
                        </td>

                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          <span>{row.exam.examTitle}</span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-xs text-slate-500">{row.exam.academicYear}</span>
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {row.stats.totalStudents}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {row.stats.passedCount}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700">
                          {row.stats.failedCount}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {row.stats.passRate.toFixed(1)}%
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {row.stats.aPlusCount}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {row.stats.highestMarks}
                        </td>

                        <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                          {row.topStudentName ? (
                            <span>
                              {row.topStudentName}{' '}
                              <span className="text-xs font-mono text-slate-500">
                                ({row.topStudentGpa?.toFixed(2)})
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectExamForEdit(row.exam.id)}
                              className="px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>শীট খুলুন</span>
                            </button>

                            <button
                              type="button"
                              disabled={sortedStudents.length === 0}
                              onClick={() => exportResultSheetCSV(row.exam, sortedStudents)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 rounded-md inline-flex items-center gap-1 cursor-pointer"
                              title="এই শ্রেণির CSV ডাউনলোড"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>CSV</span>
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={10} className="p-4 border-t border-slate-200">
                            {sortedStudents.length === 0 ? (
                              <div className="text-xs text-slate-500 py-2">
                                এই শ্রেণিতে এখনও কোনো শিক্ষার্থীর নম্বর এন্ট্রি করা হয়নি।
                              </div>
                            ) : (
                              <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                                <table className="w-full text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                      <th className="py-2 px-3 text-left">রোল</th>
                                      <th className="py-2 px-3 text-left">শিক্ষার্থীর নাম</th>
                                      {row.exam.subjects.map((sub) => (
                                        <th key={sub.id} className="py-2 px-2 text-right whitespace-nowrap">
                                          {sub.name}
                                        </th>
                                      ))}
                                      <th className="py-2 px-3 text-right border-l border-slate-200">মোট</th>
                                      <th className="py-2 px-2 text-right">GPA</th>
                                      <th className="py-2 px-2 text-center">গ্রেড</th>
                                      <th className="py-2 px-2 text-center">মেধাক্রম</th>
                                      <th className="py-2 px-3 text-left">ফলাফল</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {sortedStudents.map((st) => (
                                      <tr key={st.student.id}>
                                        <td className="py-2 px-3 font-mono tabular-nums">
                                          {st.student.roll}
                                        </td>
                                        <td className="py-2 px-3 font-medium text-slate-900">
                                          {st.student.name}
                                        </td>
                                        {st.evaluations.map((ev) => (
                                          <td
                                            key={ev.subject.id}
                                            className={`py-2 px-2 text-right font-mono tabular-nums ${
                                              !ev.passed ? 'text-red-700 font-semibold' : 'text-slate-700'
                                            }`}
                                          >
                                            {ev.obtained ?? 0}
                                          </td>
                                        ))}
                                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold border-l border-slate-200">
                                          {st.totalObtained}
                                        </td>
                                        <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold">
                                          {st.gpa.toFixed(2)}
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono font-semibold">
                                          {st.overallGrade}
                                        </td>
                                        <td className="py-2 px-2 text-center">
                                          {st.meritPosition
                                            ? formatBengaliOrdinal(st.meritPosition)
                                            : '—'}
                                        </td>
                                        <td className="py-2 px-3">
                                          {st.passed ? (
                                            <span className="text-emerald-700 font-medium">উত্তীর্ণ</span>
                                          ) : (
                                            <span className="text-red-700 font-medium">
                                              অকৃতকার্য ({st.failedCount})
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td colSpan={2} className="py-3 px-4">
                    সর্বমোট ({aggregateStats.totalClasses}টি শ্রেণি)
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {aggregateStats.totalStudents}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                    {aggregateStats.totalPassed}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700">
                    {aggregateStats.totalFailed}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {aggregateStats.overallPassRate.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {aggregateStats.totalAPlus}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
