import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Exam, FIELD_LIMITS } from '../types/result';
import { evaluateSubjectMark, getOverallGradeFromGpa } from '../utils/grading';

interface QuickEntryBarProps {
  exam: Exam;
  existingRolls: string[];
  onAddStudent: (roll: string, name: string, marks: Record<string, number>) => Promise<void>;
}

function getNextSuggestedRoll(existingRolls: string[]): string {
  const numericRolls = existingRolls
    .map((r) => Number(r.trim()))
    .filter((n) => !Number.isNaN(n) && Number.isFinite(n));
  if (numericRolls.length === 0) return '01';
  const next = Math.max(...numericRolls) + 1;
  return next < 10 ? `0${next}` : String(next);
}

export const QuickEntryBar: React.FC<QuickEntryBarProps> = ({
  exam,
  existingRolls,
  onAddStudent,
}) => {
  const [roll, setRoll] = useState(() => getNextSuggestedRoll(existingRolls));
  const [name, setName] = useState('');
  const [marksText, setMarksText] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRoll((prev) => {
      if (!prev || existingRolls.includes(prev)) {
        return getNextSuggestedRoll(existingRolls);
      }
      return prev;
    });
  }, [existingRolls]);

  const livePreview = useMemo(() => {
    const hasAnyMark = exam.subjects.some(
      (s) => marksText[s.id] !== undefined && marksText[s.id].trim() !== ''
    );
    if (!hasAnyMark) return null;

    const evals = exam.subjects.map((subj) => {
      const raw = marksText[subj.id];
      const num = raw !== undefined && raw.trim() !== '' ? Number(raw) : undefined;
      return evaluateSubjectMark(subj, num);
    });
    const totalFull = exam.subjects.reduce((acc, s) => acc + s.fullMarks, 0);
    const totalGot = evals.reduce((acc, e) => acc + (e.obtained ?? 0), 0);
    const failedCount = evals.filter((e) => !e.passed).length;
    const passed = failedCount === 0;
    const rawGpa = passed ? evals.reduce((acc, e) => acc + e.gradePoint, 0) / evals.length : 0;
    const gpa = Math.round(rawGpa * 100) / 100;
    const grade = getOverallGradeFromGpa(gpa, passed);

    return { totalFull, totalGot, gpa, grade, passed, failedCount };
  }, [exam.subjects, marksText]);

  const handleMarkChange = (subjectId: string, fullMarks: number, value: string) => {
    if (value === '') {
      setMarksText((prev) => ({ ...prev, [subjectId]: '' }));
      return;
    }
    const num = Number(value);
    if (Number.isNaN(num)) return;
    const clamped = Math.max(0, Math.min(fullMarks, num));
    setMarksText((prev) => ({ ...prev, [subjectId]: String(clamped) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedRoll = roll.trim();
    const trimmedName = name.trim();
    if (!trimmedRoll || !trimmedName) {
      setError('শিক্ষার্থীর রোল ও নাম লিখুন।');
      return;
    }

    const numericMarks: Record<string, number> = {};
    for (const subj of exam.subjects) {
      const raw = marksText[subj.id];
      if (raw !== undefined && raw.trim() !== '') {
        const val = Number(raw);
        if (!Number.isNaN(val)) {
          numericMarks[subj.id] = Math.max(0, Math.min(subj.fullMarks, val));
        }
      } else {
        numericMarks[subj.id] = 0;
      }
    }

    setSubmitting(true);
    try {
      await onAddStudent(trimmedRoll, trimmedName, numericMarks);
      setName('');
      setMarksText({});
      const nextAfter = getNextSuggestedRoll([...existingRolls, trimmedRoll]);
      setRoll(nextAfter);
      nameInputRef.current?.focus();
    } catch (err) {
      console.error(err);
      setError('শিক্ষার্থীর তথ্য সংরক্ষণ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="দ্রুত শিক্ষার্থী ও নম্বর এন্ট্রি"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 print:hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">নতুন শিক্ষার্থীর নম্বর এন্ট্রি</h2>
          <p className="text-xs text-slate-500">
            রোল, নাম এবং প্রতিটি বিষয়ের প্রাপ্ত নম্বর লিখে Enter চাপুন অথবা তালিকায় যোগ করুন
          </p>
        </div>

        {livePreview && (
          <div className="flex items-center gap-3 text-xs text-slate-700 font-mono tabular-nums">
            <span>
              মোট: <strong className="text-slate-900">{livePreview.totalGot}/{livePreview.totalFull}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              GPA: <strong className="text-slate-900">{livePreview.gpa.toFixed(2)}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              গ্রেড: <strong className="text-slate-900">{livePreview.grade}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className={livePreview.passed ? 'text-emerald-700 font-semibold font-sans' : 'text-red-700 font-semibold font-sans'}>
              {livePreview.passed ? 'উত্তীর্ণ' : `অকৃতকার্য (${livePreview.failedCount} বিষয়)`}
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <label className="sm:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-slate-700">রোল নং *</span>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.ROLL_MAX}
              value={roll}
              onChange={(e) => setRoll(e.target.value)}
              placeholder="01"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 bg-white"
            />
          </label>

          <label className="sm:col-span-4 block space-y-1">
            <span className="text-xs font-semibold text-slate-700">শিক্ষার্থীর নাম *</span>
            <input
              ref={nameInputRef}
              type="text"
              required
              maxLength={FIELD_LIMITS.STUDENT_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: তানভীর আহমেদ"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 bg-white"
            />
          </label>

          <div className="sm:col-span-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {exam.subjects.map((subj) => (
              <label key={subj.id} className="block space-y-1">
                <span
                  className="text-xs font-medium text-slate-700 block truncate"
                  title={`${subj.name} (পূর্ণমান ${subj.fullMarks})`}
                >
                  {subj.name} <span className="text-slate-400 font-mono">({subj.fullMarks})</span>
                </span>
                <input
                  type="number"
                  min={0}
                  max={subj.fullMarks}
                  step="any"
                  value={marksText[subj.id] ?? ''}
                  onChange={(e) => handleMarkChange(subj.id, subj.fullMarks, e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 bg-white"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            {error && <span className="text-xs text-red-700 font-medium">{error}</span>}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'যোগ হচ্ছে...' : 'তালিকায় যোগ করুন'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
