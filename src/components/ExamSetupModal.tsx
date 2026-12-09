import React, { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { Exam, FIELD_LIMITS, Subject } from '../types/result';
import { processLogoImageFile } from '../utils/logoStorage';
import { SchoolLogo } from './SchoolLogo';

interface ExamSetupModalProps {
  mode: 'create' | 'edit';
  initialSchoolName: string;
  initialSchoolAddress: string;
  initialSchoolLogo?: string | null;
  existingExam?: Exam | null;
  onClose: () => void;
  onSave: (data: {
    schoolName: string;
    schoolAddress: string;
    schoolLogo?: string | null;
    examTitle: string;
    className: string;
    section: string;
    academicYear: string;
    subjects: Subject[];
  }) => Promise<void>;
}

const PRESET_SECONDARY: Subject[] = [
  { id: 'bangla', name: 'বাংলা', fullMarks: 100, passMarks: 33 },
  { id: 'english', name: 'ইংরেজি', fullMarks: 100, passMarks: 33 },
  { id: 'math', name: 'গণিত', fullMarks: 100, passMarks: 33 },
  { id: 'science', name: 'বিজ্ঞান', fullMarks: 100, passMarks: 33 },
  { id: 'bgs', name: 'বাংলাদেশ ও বিশ্বপরিচয়', fullMarks: 100, passMarks: 33 },
  { id: 'ict', name: 'তথ্য ও যোগাযোগ প্রযুক্তি', fullMarks: 50, passMarks: 17 },
];

const PRESET_PRIMARY: Subject[] = [
  { id: 'bangla', name: 'বাংলা', fullMarks: 100, passMarks: 33 },
  { id: 'english', name: 'ইংরেজি', fullMarks: 100, passMarks: 33 },
  { id: 'math', name: 'গণিত', fullMarks: 100, passMarks: 33 },
  { id: 'science', name: 'প্রাথমিক বিজ্ঞান', fullMarks: 100, passMarks: 33 },
  { id: 'bgs', name: 'বাংলাদেশ ও বিশ্বপরিচয়', fullMarks: 100, passMarks: 33 },
  { id: 'religion', name: 'ধর্ম ও নৈতিক শিক্ষা', fullMarks: 100, passMarks: 33 },
];

export const ExamSetupModal: React.FC<ExamSetupModalProps> = ({
  mode,
  initialSchoolName,
  initialSchoolAddress,
  initialSchoolLogo = null,
  existingExam,
  onClose,
  onSave,
}) => {
  const [schoolName, setSchoolName] = useState(
    existingExam?.schoolName ?? initialSchoolName ?? 'আদর্শ উচ্চ বিদ্যালয়'
  );
  const [schoolAddress, setSchoolAddress] = useState(
    existingExam?.schoolAddress ?? initialSchoolAddress ?? ''
  );
  const [logoPreview, setLogoPreview] = useState<string | null>(initialSchoolLogo);
  const [logoProcessing, setLogoProcessing] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [examTitle, setExamTitle] = useState(existingExam?.examTitle ?? 'বার্ষিক পরীক্ষা ২০২৬');
  const [className, setClassName] = useState(existingExam?.className ?? 'অষ্টম শ্রেণি');
  const [section, setSection] = useState(existingExam?.section ?? 'ক');
  const [academicYear, setAcademicYear] = useState(existingExam?.academicYear ?? '২০২৬');
  const [subjects, setSubjects] = useState<Subject[]>(
    existingExam?.subjects?.length ? existingExam.subjects : PRESET_SECONDARY
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLogoProcessing(true);
    try {
      const processed = await processLogoImageFile(file);
      setLogoPreview(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লোগো আপলোড করা যায়নি।');
    } finally {
      setLogoProcessing(false);
      e.target.value = '';
    }
  };

  const handleAddSubject = () => {
    if (subjects.length >= FIELD_LIMITS.MAX_SUBJECTS) return;
    const uniqueId = `sub_${Date.now().toString(36)}_${subjects.length + 1}`;
    setSubjects([
      ...subjects,
      { id: uniqueId, name: '', fullMarks: 100, passMarks: 33 },
    ]);
  };

  const handleRemoveSubject = (idx: number) => {
    if (subjects.length <= 1) return;
    setSubjects(subjects.filter((_, i) => i !== idx));
  };

  const handleSubjectChange = (idx: number, field: keyof Subject, value: string | number) => {
    setSubjects((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        if (field === 'fullMarks') {
          const fm = Math.max(1, Math.min(1000, Number(value) || 100));
          const suggestedPass = Math.ceil(fm * 0.33);
          return { ...s, fullMarks: fm, passMarks: Math.min(fm, suggestedPass) };
        }
        if (field === 'passMarks') {
          const pm = Math.max(0, Math.min(s.fullMarks, Number(value) || 0));
          return { ...s, passMarks: pm };
        }
        return { ...s, [field]: String(value) };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!schoolName.trim() || !examTitle.trim() || !className.trim()) {
      setError('বিদ্যালয়ের নাম, পরীক্ষার নাম এবং শ্রেণি পূরণ করা আবশ্যক।');
      return;
    }

    const validSubjects = subjects.filter((s) => s.name.trim().length > 0);
    if (validSubjects.length === 0) {
      setError('অন্তত একটি বিষয়ের নাম উল্লেখ করুন।');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        schoolName: schoolName.trim(),
        schoolAddress: schoolAddress.trim(),
        schoolLogo: logoPreview,
        examTitle: examTitle.trim(),
        className: className.trim(),
        section: section.trim(),
        academicYear: academicYear.trim() || '২০২৬',
        subjects: validSubjects.map((s, idx) => ({
          id: FIELD_LIMITS.ID_PATTERN.test(s.id) ? s.id : `sub_${idx + 1}`,
          name: s.name.trim(),
          fullMarks: s.fullMarks,
          passMarks: Math.min(s.fullMarks, s.passMarks),
        })),
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError('সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'create' ? 'নতুন পরীক্ষার রেজাল্ট শীট তৈরি করুন' : 'পরীক্ষা ও বিষয়সমূহ সম্পাদনা'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {mode === 'create' && (
            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-600 block">
                দ্রুত বিষয়ের তালিকা নির্বাচন করুন (প্রয়োজনে নিচে পরিবর্তন করতে পারবেন)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubjects(PRESET_SECONDARY)}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  মাধ্যমিক (৬ষ্ঠ–১০ম শ্রেণি)
                </button>
                <button
                  type="button"
                  onClick={() => setSubjects(PRESET_PRIMARY)}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  প্রাথমিক (১ম–৫ম শ্রেণি)
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-1 shrink-0">
                <SchoolLogo logoUrl={logoPreview} schoolName={schoolName || 'স্কুল'} size="md" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800">বিদ্যালয়ের লোগো (ঐচ্ছিক)</div>
                <div className="text-[11px] text-slate-500">
                  মার্কশিট ও প্রিন্ট করা রেজাল্ট শীটের শীর্ষে প্রদর্শিত হবে
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleLogoFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={logoProcessing}
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 hover:bg-emerald-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{logoProcessing ? 'প্রসেস হচ্ছে...' : logoPreview ? 'লোগো বদলান' : 'লোগো যোগ করুন'}</span>
              </button>
              {logoPreview && (
                <button
                  type="button"
                  onClick={() => setLogoPreview(null)}
                  className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  মুছুন
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">বিদ্যালয়ের নাম *</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.SCHOOL_NAME_MAX}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="যেমন: আদর্শ সরকারি উচ্চ বিদ্যালয়"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">ঠিকানা / EIIN (ঐচ্ছিক)</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.SCHOOL_ADDRESS_MAX}
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="যেমন: মিরপুর, ঢাকা · EIIN: 108245"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">পরীক্ষার নাম *</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.EXAM_TITLE_MAX}
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-1 sm:col-span-1 block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">শ্রেণি *</span>
                <input
                  type="text"
                  required
                  list="bd-class-options"
                  maxLength={FIELD_LIMITS.CLASS_NAME_MAX}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="অষ্টম শ্রেণি"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
                <datalist id="bd-class-options">
                  <option value="প্রথম শ্রেণি" />
                  <option value="দ্বিতীয় শ্রেণি" />
                  <option value="তৃতীয় শ্রেণি" />
                  <option value="চতুর্থ শ্রেণি" />
                  <option value="পঞ্চম শ্রেণি" />
                  <option value="ষষ্ঠ শ্রেণি" />
                  <option value="সপ্তম শ্রেণি" />
                  <option value="অষ্টম শ্রেণি" />
                  <option value="নবম শ্রেণি" />
                  <option value="দশম শ্রেণি" />
                </datalist>
              </label>
              <label className="col-span-1 block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">শাখা</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.SECTION_MAX}
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder="ক"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </label>
              <label className="col-span-1 block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">শিক্ষাবর্ষ</span>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.ACADEMIC_YEAR_MAX}
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="২০২৬"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">পরীক্ষার বিষয়সমূহ</h3>
                <p className="text-xs text-slate-500">
                  প্রতিটি বিষয়ের নাম, পূর্ণমান এবং পাশ নম্বর নির্ধারণ করুন (সর্বোচ্চ ২০টি বিষয়)
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSubject}
                disabled={subjects.length >= FIELD_LIMITS.MAX_SUBJECTS}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>বিষয় যোগ</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-slate-500 px-1">
                <span className="col-span-6">বিষয়ের নাম</span>
                <span className="col-span-2 text-right">পূর্ণমান</span>
                <span className="col-span-3 text-right">পাশ নম্বর</span>
                <span className="col-span-1" />
              </div>

              {subjects.map((sub, idx) => (
                <div key={sub.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.SUBJECT_NAME_MAX}
                    value={sub.name}
                    onChange={(e) => handleSubjectChange(idx, 'name', e.target.value)}
                    placeholder={`বিষয় ${idx + 1}`}
                    className="col-span-6 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={sub.fullMarks}
                    onChange={(e) => handleSubjectChange(idx, 'fullMarks', e.target.value)}
                    className="col-span-2 px-2.5 py-2 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <input
                    type="number"
                    min={0}
                    max={sub.fullMarks}
                    required
                    value={sub.passMarks}
                    onChange={(e) => handleSubjectChange(idx, 'passMarks', e.target.value)}
                    className="col-span-3 px-2.5 py-2 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveSubject(idx)}
                    disabled={subjects.length <= 1}
                    className="col-span-1 p-2 text-slate-400 hover:text-red-600 disabled:opacity-30 flex justify-center cursor-pointer"
                    aria-label="বিষয় মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : mode === 'create' ? 'রেজাল্ট শীট তৈরি করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
