import React from 'react';
import { Printer, X } from 'lucide-react';
import { ComputedStudentResult, Exam } from '../types/result';
import { BANGLADESH_GRADE_SCALE, formatBengaliOrdinal } from '../utils/grading';
import { SchoolLogo } from './SchoolLogo';

interface MarksheetDocumentProps {
  exam: Exam;
  result: ComputedStudentResult;
  schoolLogo?: string | null;
  pageBreakAfter?: boolean;
}

export const MarksheetDocument: React.FC<MarksheetDocumentProps> = ({
  exam,
  result,
  schoolLogo,
  pageBreakAfter = false,
}) => {
  return (
    <article
      className={`bg-white border-2 border-slate-800 p-6 sm:p-8 text-slate-900 print:border-slate-900 ${
        pageBreakAfter ? 'print-break-after' : ''
      }`}
    >
      {/* School Header */}
      <header className="border-b-2 border-slate-800 pb-4 mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SchoolLogo logoUrl={schoolLogo} schoolName={exam.schoolName} size="lg" />
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">
              {exam.schoolName}
            </h2>
            {exam.schoolAddress && (
              <p className="text-xs text-slate-600 mt-0.5">{exam.schoolAddress}</p>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-sm font-bold text-slate-900">{exam.examTitle}</div>
          <div className="text-xs text-slate-600">একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র</div>
        </div>
      </header>

      {/* Student Metadata Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-sm border border-slate-300 p-4 mb-5 bg-slate-50/50">
        <div>
          <span className="text-xs text-slate-500 block">শিক্ষার্থীর নাম</span>
          <strong className="font-semibold text-slate-900">{result.student.name}</strong>
        </div>
        <div>
          <span className="text-xs text-slate-500 block">রোল নম্বর</span>
          <strong className="font-mono tabular-nums text-slate-900">{result.student.roll}</strong>
        </div>
        <div>
          <span className="text-xs text-slate-500 block">শ্রেণি ও শাখা</span>
          <strong className="text-slate-900">
            {exam.className}
            {exam.section ? ` (${exam.section})` : ''}
          </strong>
        </div>
        <div>
          <span className="text-xs text-slate-500 block">শিক্ষাবর্ষ</span>
          <strong className="text-slate-900">{exam.academicYear}</strong>
        </div>
        <div>
          <span className="text-xs text-slate-500 block">মেধাক্রম</span>
          <strong className="text-slate-900">
            {result.meritPosition ? formatBengaliOrdinal(result.meritPosition) : 'প্রযোজ্য নয়'}
          </strong>
        </div>
        <div>
          <span className="text-xs text-slate-500 block">চূড়ান্ত ফলাফল</span>
          <strong className={result.passed ? 'text-emerald-800' : 'text-red-700'}>
            {result.passed ? 'উত্তীর্ণ' : `অকৃতকার্য (${result.failedCount} বিষয়)`}
          </strong>
        </div>
      </div>

      {/* Subject-wise Marks Table */}
      <table className="w-full text-sm border border-slate-400 border-collapse mb-5">
        <thead>
          <tr className="bg-slate-100 text-xs font-semibold text-slate-800">
            <th className="border border-slate-300 py-2 px-2.5 text-center w-12">ক্রম</th>
            <th className="border border-slate-300 py-2 px-3 text-left">বিষয়ের নাম</th>
            <th className="border border-slate-300 py-2 px-2.5 text-right">পূর্ণমান</th>
            <th className="border border-slate-300 py-2 px-2.5 text-right">পাশ নম্বর</th>
            <th className="border border-slate-300 py-2 px-2.5 text-right">প্রাপ্ত নম্বর</th>
            <th className="border border-slate-300 py-2 px-2.5 text-center">লেটার গ্রেড</th>
            <th className="border border-slate-300 py-2 px-2.5 text-right">গ্রেড পয়েন্ট</th>
          </tr>
        </thead>
        <tbody>
          {result.evaluations.map((ev, index) => (
            <tr key={ev.subject.id}>
              <td className="border border-slate-300 py-2 px-2.5 text-center font-mono tabular-nums text-xs">
                {index + 1}
              </td>
              <td className="border border-slate-300 py-2 px-3 font-medium">{ev.subject.name}</td>
              <td className="border border-slate-300 py-2 px-2.5 text-right font-mono tabular-nums">
                {ev.subject.fullMarks}
              </td>
              <td className="border border-slate-300 py-2 px-2.5 text-right font-mono tabular-nums text-slate-600">
                {ev.subject.passMarks}
              </td>
              <td
                className={`border border-slate-300 py-2 px-2.5 text-right font-mono tabular-nums font-semibold ${
                  !ev.passed ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {ev.obtained ?? 0}
              </td>
              <td
                className={`border border-slate-300 py-2 px-2.5 text-center font-mono font-semibold ${
                  !ev.passed ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {ev.letterGrade}
              </td>
              <td className="border border-slate-300 py-2 px-2.5 text-right font-mono tabular-nums">
                {ev.gradePoint.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50 font-semibold">
            <td colSpan={2} className="border border-slate-300 py-2.5 px-3 text-right">
              সর্বমোট
            </td>
            <td className="border border-slate-300 py-2.5 px-2.5 text-right font-mono tabular-nums">
              {result.totalFullMarks}
            </td>
            <td className="border border-slate-300 py-2.5 px-2.5 text-right text-slate-400">—</td>
            <td className="border border-slate-300 py-2.5 px-2.5 text-right font-mono tabular-nums">
              {result.totalObtained}
            </td>
            <td className="border border-slate-300 py-2.5 px-2.5 text-center font-mono">
              {result.overallGrade}
            </td>
            <td className="border border-slate-300 py-2.5 px-2.5 text-right font-mono tabular-nums">
              GPA {result.gpa.toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Summary & Grade Scale Reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        <div className="border border-slate-300 p-3.5 text-xs space-y-1.5">
          <div className="font-bold text-slate-800 border-b border-slate-200 pb-1">ফলাফল সারসংক্ষেপ</div>
          <div className="flex justify-between">
            <span className="text-slate-600">মোট প্রাপ্ত নম্বর</span>
            <span className="font-mono tabular-nums font-semibold">
              {result.totalObtained} / {result.totalFullMarks}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">শতকরা হার</span>
            <span className="font-mono tabular-nums font-semibold">
              {result.percentage.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">গড় গ্রেড পয়েন্ট (GPA)</span>
            <span className="font-mono tabular-nums font-semibold">{result.gpa.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">চূড়ান্ত লেটার গ্রেড</span>
            <span className="font-mono font-semibold">{result.overallGrade}</span>
          </div>
        </div>

        <table className="w-full text-[11px] border border-slate-300 border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-700">
              <th className="border border-slate-300 py-1 px-2 text-left">নম্বর (%)</th>
              <th className="border border-slate-300 py-1 px-2 text-center">গ্রেড</th>
              <th className="border border-slate-300 py-1 px-2 text-right">পয়েন্ট</th>
            </tr>
          </thead>
          <tbody>
            {BANGLADESH_GRADE_SCALE.map((g) => (
              <tr key={g.letter}>
                <td className="border border-slate-300 py-0.5 px-2 font-mono tabular-nums">
                  {Math.floor(g.minPercent)}–{Math.round(g.maxPercent)}%
                </td>
                <td className="border border-slate-300 py-0.5 px-2 text-center font-mono font-semibold">
                  {g.letter}
                </td>
                <td className="border border-slate-300 py-0.5 px-2 text-right font-mono tabular-nums">
                  {g.point.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Signatures */}
      <footer className="pt-8 grid grid-cols-3 gap-8 text-center text-xs text-slate-700">
        <div>
          <div className="border-t border-slate-500 pt-1.5 font-medium">শ্রেণি শিক্ষকের স্বাক্ষর</div>
        </div>
        <div>
          <div className="border-t border-slate-500 pt-1.5 font-medium">পরীক্ষা নিয়ন্ত্রক</div>
        </div>
        <div>
          <div className="border-t border-slate-500 pt-1.5 font-medium">প্রধান শিক্ষকের স্বাক্ষর</div>
        </div>
      </footer>
    </article>
  );
};

interface MarksheetModalProps {
  exam: Exam;
  result: ComputedStudentResult;
  schoolLogo?: string | null;
  onClose: () => void;
  onPrintSingle: () => void;
}

export const MarksheetModal: React.FC<MarksheetModalProps> = ({
  exam,
  result,
  schoolLogo,
  onClose,
  onPrintSingle,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="text-sm font-bold text-slate-900">
            শিক্ষার্থীর মার্কশিট প্রিভিউ — রোল {result.student.roll} ({result.student.name})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrintSingle}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট / PDF সেভ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-slate-100">
          <MarksheetDocument exam={exam} result={result} schoolLogo={schoolLogo} />
        </div>
      </div>
    </div>
  );
};
