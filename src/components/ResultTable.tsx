import React, { useMemo, useState } from 'react';
import { FileText, Search, Trash2 } from 'lucide-react';
import { ComputedStudentResult, Exam, FIELD_LIMITS } from '../types/result';
import { compareRollNumbers, formatBengaliOrdinal } from '../utils/grading';

interface ResultTableProps {
  exam: Exam;
  results: ComputedStudentResult[];
  loading: boolean;
  onUpdateStudent: (
    studentId: string,
    updates: { roll?: string; name?: string; marks?: Record<string, number> }
  ) => Promise<void>;
  onDeleteStudent: (studentId: string) => Promise<void>;
  onOpenMarksheet: (result: ComputedStudentResult) => void;
}

type FilterMode = 'all' | 'passed' | 'failed';
type SortMode = 'roll' | 'merit' | 'total';

interface EditingCell {
  studentId: string;
  field: 'roll' | 'name' | string; // subjectId for marks
  draft: string;
}

export const ResultTable: React.FC<ResultTableProps> = ({
  exam,
  results,
  loading,
  onUpdateStudent,
  onDeleteStudent,
  onOpenMarksheet,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('roll');
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = results.filter((r) => {
      if (filterMode === 'passed' && !r.passed) return false;
      if (filterMode === 'failed' && r.passed) return false;
      if (!q) return true;
      return (
        r.student.name.toLowerCase().includes(q) || r.student.roll.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'merit') {
        if (a.meritPosition !== null && b.meritPosition !== null) {
          return a.meritPosition - b.meritPosition;
        }
        if (a.meritPosition !== null) return -1;
        if (b.meritPosition !== null) return 1;
        return b.totalObtained - a.totalObtained;
      }
      if (sortMode === 'total') {
        if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
        return compareRollNumbers(a.student.roll, b.student.roll);
      }
      return compareRollNumbers(a.student.roll, b.student.roll);
    });
  }, [results, searchQuery, filterMode, sortMode]);

  const commitEdit = async (result: ComputedStudentResult) => {
    if (!editingCell || editingCell.studentId !== result.student.id) return;
    const { field, draft } = editingCell;
    setEditingCell(null);

    if (field === 'roll') {
      const trimmed = draft.trim().slice(0, FIELD_LIMITS.ROLL_MAX);
      if (trimmed && trimmed !== result.student.roll) {
        await onUpdateStudent(result.student.id, { roll: trimmed });
      }
      return;
    }

    if (field === 'name') {
      const trimmed = draft.trim().slice(0, FIELD_LIMITS.STUDENT_NAME_MAX);
      if (trimmed && trimmed !== result.student.name) {
        await onUpdateStudent(result.student.id, { name: trimmed });
      }
      return;
    }

    const subj = exam.subjects.find((s) => s.id === field);
    if (!subj) return;
    const parsed = Number(draft);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(0, Math.min(subj.fullMarks, Math.round(parsed * 100) / 100));
    const currentVal = result.student.marks[subj.id];
    if (clamped !== currentVal) {
      await onUpdateStudent(result.student.id, {
        marks: {
          ...result.student.marks,
          [subj.id]: clamped,
        },
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 print:hidden">
        <div className="h-5 w-48 bg-slate-100 rounded animate-pulse" />
        <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
        <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
        <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden print:hidden">
      {/* Table Controls Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা রোল খুঁজুন..."
              className="pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 w-56"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="ফলাফল ফিল্টার">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সকল ({results.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('passed')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === 'passed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              উত্তীর্ণ ({results.filter((r) => r.passed).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('failed')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === 'failed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              অকৃতকার্য ({results.filter((r) => !r.passed).length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="whitespace-nowrap">ক্রম:</span>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-emerald-700 cursor-pointer"
          >
            <option value="roll">রোল অনুযায়ী</option>
            <option value="merit">মেধাক্রম অনুযায়ী</option>
            <option value="total">মোট নম্বর অনুযায়ী</option>
          </select>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-800">এখনও কোনো শিক্ষার্থীর নম্বর এন্ট্রি করা হয়নি</p>
          <p className="text-sm text-slate-500">
            উপরের ফর্মে শিক্ষার্থীর রোল, নাম ও বিষয়ভিত্তিক নম্বর লিখলেই এখানে স্বয়ংক্রিয়ভাবে রেজাল্ট শীট তৈরি হবে।
          </p>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          অনুসন্ধান বা ফিল্টারের সাথে কোনো শিক্ষার্থী মেলেনি।
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3 text-left whitespace-nowrap">রোল</th>
                <th className="py-3 px-3 text-left whitespace-nowrap min-w-44">শিক্ষার্থীর নাম</th>
                {exam.subjects.map((subj) => (
                  <th
                    key={subj.id}
                    className="py-3 px-2.5 text-right whitespace-nowrap"
                    title={`পূর্ণমান: ${subj.fullMarks}, পাশ: ${subj.passMarks}`}
                  >
                    <div>{subj.name}</div>
                    <div className="text-[11px] font-mono font-normal text-slate-400">
                      ({subj.fullMarks})
                    </div>
                  </th>
                ))}
                <th className="py-3 px-3 text-right whitespace-nowrap border-l border-slate-200">মোট</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">শতকরা</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">জিপিএ</th>
                <th className="py-3 px-2.5 text-center whitespace-nowrap">গ্রেড</th>
                <th className="py-3 px-2.5 text-center whitespace-nowrap">মেধাক্রম</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">ফলাফল</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAndSorted.map((res) => {
                const isEditingRoll =
                  editingCell?.studentId === res.student.id && editingCell.field === 'roll';
                const isEditingName =
                  editingCell?.studentId === res.student.id && editingCell.field === 'name';

                return (
                  <tr key={res.student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {isEditingRoll ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingCell.draft}
                          onChange={(e) =>
                            setEditingCell({ ...editingCell, draft: e.target.value })
                          }
                          onBlur={() => void commitEdit(res)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void commitEdit(res);
                            if (e.key === 'Escape') setEditingCell(null);
                          }}
                          className="w-16 px-1.5 py-0.5 text-sm font-mono border border-emerald-600 rounded bg-white focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCell({
                              studentId: res.student.id,
                              field: 'roll',
                              draft: res.student.roll,
                            })
                          }
                          title="সম্পাদনা করতে ক্লিক করুন"
                          className="hover:text-emerald-700 hover:underline cursor-pointer"
                        >
                          {res.student.roll}
                        </button>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {isEditingName ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingCell.draft}
                          onChange={(e) =>
                            setEditingCell({ ...editingCell, draft: e.target.value })
                          }
                          onBlur={() => void commitEdit(res)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void commitEdit(res);
                            if (e.key === 'Escape') setEditingCell(null);
                          }}
                          className="w-40 px-1.5 py-0.5 text-sm border border-emerald-600 rounded bg-white focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCell({
                              studentId: res.student.id,
                              field: 'name',
                              draft: res.student.name,
                            })
                          }
                          title="সম্পাদনা করতে ক্লিক করুন"
                          className="text-left hover:text-emerald-700 hover:underline cursor-pointer"
                        >
                          {res.student.name}
                        </button>
                      )}
                    </td>

                    {res.evaluations.map((ev) => {
                      const isEditingSub =
                        editingCell?.studentId === res.student.id &&
                        editingCell.field === ev.subject.id;

                      return (
                        <td
                          key={ev.subject.id}
                          className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap"
                        >
                          {isEditingSub ? (
                            <input
                              type="number"
                              autoFocus
                              min={0}
                              max={ev.subject.fullMarks}
                              step="any"
                              value={editingCell.draft}
                              onChange={(e) =>
                                setEditingCell({ ...editingCell, draft: e.target.value })
                              }
                              onBlur={() => void commitEdit(res)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitEdit(res);
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              className="w-16 px-1.5 py-0.5 text-sm font-mono text-right border border-emerald-600 rounded bg-white focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCell({
                                  studentId: res.student.id,
                                  field: ev.subject.id,
                                  draft: String(ev.obtained ?? 0),
                                })
                              }
                              title="নম্বর পরিবর্তন করতে ক্লিক করুন"
                              className={`inline-flex items-baseline gap-1.5 hover:underline cursor-pointer ${
                                !ev.passed ? 'text-red-700 font-semibold' : 'text-slate-800'
                              }`}
                            >
                              <span>{ev.obtained ?? 0}</span>
                              <span
                                className={`text-[11px] ${
                                  !ev.passed ? 'text-red-600' : 'text-slate-400'
                                }`}
                              >
                                {ev.letterGrade}
                              </span>
                            </button>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 border-l border-slate-200 whitespace-nowrap">
                      {res.totalObtained}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {res.percentage.toFixed(1)}%
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {res.gpa.toFixed(2)}
                    </td>

                    <td className="py-2.5 px-2.5 text-center font-mono font-semibold whitespace-nowrap">
                      <span className={res.passed ? 'text-slate-900' : 'text-red-700'}>
                        {res.overallGrade}
                      </span>
                    </td>

                    <td className="py-2.5 px-2.5 text-center font-medium text-slate-800 whitespace-nowrap">
                      {res.meritPosition ? formatBengaliOrdinal(res.meritPosition) : '—'}
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap text-xs font-semibold">
                      {res.passed ? (
                        <span className="text-emerald-700">উত্তীর্ণ</span>
                      ) : (
                        <span className="text-red-700" title={res.failedSubjects.join(', ')}>
                          অকৃতকার্য ({res.failedCount} বিষয়)
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMarksheet(res)}
                          className="px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50 rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>মার্কশিট</span>
                        </button>

                        {confirmDeleteId === res.student.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                void onDeleteStudent(res.student.id);
                              }}
                              className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              মুছুন
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              না
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(res.student.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                            aria-label="শিক্ষার্থী মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {results.length > 0 && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>টিপস: তালিকার যেকোনো রোল, নাম বা নম্বরের ওপর ক্লিক করে সরাসরি সংশোধন করা যাবে।</span>
          <span className="font-mono tabular-nums">
            মোট পূর্ণমান: {exam.subjects.reduce((acc, s) => acc + s.fullMarks, 0)}
          </span>
        </div>
      )}
    </section>
  );
};
