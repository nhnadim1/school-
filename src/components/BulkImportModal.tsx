import React, { useMemo, useState } from 'react';
import { X, Upload } from 'lucide-react';
import { Exam } from '../types/result';
import { parseBulkStudentRows } from '../utils/grading';

interface BulkImportModalProps {
  exam: Exam;
  onClose: () => void;
  onImport: (rows: ReturnType<typeof parseBulkStudentRows>) => Promise<void>;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({ exam, onClose, onImport }) => {
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);

  const parsedRows = useMemo(() => parseBulkStudentRows(rawText, exam.subjects), [rawText, exam.subjects]);

  const sampleLine = useMemo(() => {
    const sampleMarks = exam.subjects.map((s) => Math.round(s.fullMarks * 0.78)).join(', ');
    return `01, তানভীর আহমেদ, ${sampleMarks}\n02, নুসরাত জাহান, ${exam.subjects
      .map((s) => Math.round(s.fullMarks * 0.85))
      .join(', ')}`;
  }, [exam.subjects]);

  const handleImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    try {
      await onImport(parsedRows);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">এক্সেল বা তালিকা থেকে একসাথে ইমপোর্ট</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="space-y-1.5 text-xs text-slate-600">
            <p>
              প্রতি লাইনে কমা (,) অথবা এক্সেল থেকে কপি করা ট্যাব দিয়ে নিচের ক্রমে তথ্য পেস্ট করুন:
            </p>
            <p className="font-mono text-slate-800 bg-slate-100 px-3 py-2 rounded-lg overflow-x-auto">
              রোল, শিক্ষার্থীর নাম, {exam.subjects.map((s) => s.name).join(', ')}
            </p>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={sampleLine}
            className="w-full p-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
          />

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              শনাক্তকৃত শিক্ষার্থী: <strong className="text-slate-900 font-mono">{parsedRows.length}</strong> জন
            </span>
            <button
              type="button"
              onClick={() => setRawText(sampleLine)}
              className="text-emerald-700 hover:underline font-medium cursor-pointer"
            >
              নমুনা ফরম্যাট বসিয়ে দেখুন
            </button>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0 || importing}
            onClick={handleImport}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{importing ? 'ইমপোর্ট হচ্ছে...' : `${parsedRows.length} জন যোগ করুন`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
