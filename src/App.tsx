import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import {
  Download,
  FilePlus2,
  ImagePlus,
  LogIn,
  LogOut,
  MailCheck,
  Pencil,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import { auth } from './firebase';
import {
  addStudentResult,
  batchImportStudents,
  createExam,
  deleteExamAndStudents,
  deleteStudentResult,
  fetchStudentsForExamOnce,
  fetchUserExams,
  getOrCreateUserProfile,
  seedSampleExamForUser,
  subscribeExamStudents,
  updateExamDetails,
  updateStudentResult,
  updateUserSchoolDefaults,
} from './services/firestoreService';
import {
  addLocalStudent,
  batchImportLocalStudents,
  createLocalExam,
  deleteLocalExam,
  deleteLocalStudent,
  loadLocalExams,
  loadLocalStudents,
  seedLocalSampleExam,
  updateLocalExam,
  updateLocalStudent,
} from './services/localService';
import { ComputedStudentResult, Exam, StudentResult, UserProfile } from './types/result';
import {
  ClassWiseSummaryRow,
  compareRollNumbers,
  computeClassResults,
  computeExamStats,
  exportResultSheetCSV,
  formatBengaliOrdinal,
} from './utils/grading';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { ExamSetupModal } from './components/ExamSetupModal';
import { QuickEntryBar } from './components/QuickEntryBar';
import { ResultTable } from './components/ResultTable';
import { BulkImportModal } from './components/BulkImportModal';
import { MarksheetDocument, MarksheetModal } from './components/MarksheetView';
import { GradeScaleModal } from './components/GradeScaleModal';
import { ClassWiseView } from './components/ClassWiseView';
import { LogoManagerModal, SchoolLogo } from './components/SchoolLogo';
import { clearSchoolLogo, loadSchoolLogo, saveSchoolLogo } from './utils/logoStorage';

type PrintMode =
  | 'tabulation'
  | 'single-marksheet'
  | 'all-marksheets'
  | 'class-summary'
  | 'all-classes-tabulation';
type WorkspaceTab = 'tabulation' | 'classwise';

const LOCAL_MODE_PREF_KEY = 'result_registry_use_local_mode';

function ResultWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [useLocalMode, setUseLocalMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_MODE_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [exams, setExams] = useState<Exam[]>([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentResult[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('tabulation');
  const [classWiseStudentsMap, setClassWiseStudentsMap] = useState<Record<string, StudentResult[]>>({});
  const [classWiseLoading, setClassWiseLoading] = useState(false);
  const [classPrintRows, setClassPrintRows] = useState<ClassWiseSummaryRow[]>([]);

  const [examModalMode, setExamModalMode] = useState<'create' | 'edit' | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [schoolLogo, setSchoolLogo] = useState<string | null>(() => loadSchoolLogo());
  const [activeMarksheet, setActiveMarksheet] = useState<ComputedStudentResult | null>(null);
  const [printMode, setPrintMode] = useState<PrintMode>('tabulation');
  const [seedingSample, setSeedingSample] = useState(false);
  const [confirmDeleteExam, setConfirmDeleteExam] = useState(false);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setUseLocalMode(false);
        try {
          localStorage.removeItem(LOCAL_MODE_PREF_KEY);
        } catch {
          // ignore storage errors
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isVerifiedCloudUser = Boolean(user && user.emailVerified);

  useEffect(() => {
    if (!authReady) return;

    if (user && user.emailVerified) {
      let cancelled = false;
      const initCloud = async () => {
        setExamsLoading(true);
        try {
          const [userProf, loadedExams] = await Promise.all([
            getOrCreateUserProfile(user.uid, user.displayName || 'শিক্ষক'),
            fetchUserExams(user.uid),
          ]);
          if (cancelled) return;
          setProfile(userProf);
          setExams(loadedExams);
          setSelectedExamId((prev) =>
            prev && loadedExams.some((e) => e.id === prev) ? prev : loadedExams[0]?.id ?? null
          );
        } finally {
          if (!cancelled) setExamsLoading(false);
        }
      };
      void initCloud();
      return () => {
        cancelled = true;
      };
    }

    if (useLocalMode) {
      const localExams = loadLocalExams();
      setExams(localExams);
      setSelectedExamId((prev) =>
        prev && localExams.some((e) => e.id === prev) ? prev : localExams[0]?.id ?? null
      );
      return;
    }

    setProfile(null);
    setExams([]);
    setSelectedExamId(null);
  }, [authReady, user, isVerifiedCloudUser, emailVerifiedTick, useLocalMode]);

  useEffect(() => {
    if (!authReady || !selectedExamId) {
      setStudents([]);
      return;
    }

    if (user && user.emailVerified) {
      setStudentsLoading(true);
      const unsub = subscribeExamStudents(
        selectedExamId,
        user.uid,
        (list) => {
          setStudents(list);
          setStudentsLoading(false);
        },
        () => {
          setStudentsLoading(false);
        }
      );
      return unsub;
    }

    if (useLocalMode) {
      setStudents(loadLocalStudents(selectedExamId));
      setStudentsLoading(false);
    }
  }, [authReady, user, isVerifiedCloudUser, useLocalMode, selectedExamId]);

  useEffect(() => {
    if (!authReady || workspaceTab !== 'classwise') return;

    if (user && user.emailVerified) {
      let cancelled = false;
      const loadAllClasses = async () => {
        setClassWiseLoading(true);
        try {
          const entries = await Promise.all(
            exams.map(async (ex) => {
              const list =
                ex.id === selectedExamId
                  ? students
                  : await fetchStudentsForExamOnce(ex.id, user.uid);
              return [ex.id, list] as const;
            })
          );
          if (!cancelled) {
            setClassWiseStudentsMap(Object.fromEntries(entries));
          }
        } finally {
          if (!cancelled) setClassWiseLoading(false);
        }
      };
      void loadAllClasses();
      return () => {
        cancelled = true;
      };
    }

    if (useLocalMode) {
      const map: Record<string, StudentResult[]> = {};
      exams.forEach((ex) => {
        map[ex.id] = loadLocalStudents(ex.id);
      });
      setClassWiseStudentsMap(map);
      setClassWiseLoading(false);
    }
  }, [authReady, workspaceTab, user, isVerifiedCloudUser, useLocalMode, exams, selectedExamId, students]);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const computedResults = useMemo(() => {
    if (!activeExam) return [];
    return computeClassResults(activeExam, students);
  }, [activeExam, students]);

  const sortedForPrint = useMemo(
    () => [...computedResults].sort((a, b) => compareRollNumbers(a.student.roll, b.student.roll)),
    [computedResults]
  );

  const stats = useMemo(() => computeExamStats(computedResults), [computedResults]);
  const existingRolls = useMemo(() => students.map((s) => s.roll), [students]);

  const triggerPrint = (mode: PrintMode) => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleEnterLocalMode = () => {
    try {
      localStorage.setItem(LOCAL_MODE_PREF_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setUseLocalMode(true);
  };

  const handleSwitchToAccountLogin = () => {
    try {
      localStorage.removeItem(LOCAL_MODE_PREF_KEY);
    } catch {
      // ignore storage errors
    }
    setUseLocalMode(false);
  };

  const handleCheckEmailVerification = async () => {
    if (!user) return;
    setCheckingVerify(true);
    setVerificationMsg(null);
    try {
      await user.reload();
      await user.getIdToken(true);
      if (auth.currentUser?.emailVerified) {
        setEmailVerifiedTick((t) => t + 1);
      } else {
        setVerificationMsg('ইমেইলটি এখনও ভেরিফাই হয়নি। ইনবক্স বা স্প্যাম ফোল্ডার যাচাই করে লিংকে ক্লিক করুন।');
      }
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setVerificationMsg(null);
    try {
      await sendEmailVerification(user);
      setVerificationMsg('নতুন ভেরিফিকেশন লিংক আপনার ইমেইলে পাঠানো হয়েছে।');
    } catch {
      setVerificationMsg('কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
  };

  const handleLoadSample = async () => {
    setSeedingSample(true);
    try {
      if (user) {
        const sampleExam = await seedSampleExamForUser(
          user.uid,
          profile?.schoolName || 'আদর্শ সরকারি উচ্চ বিদ্যালয়',
          profile?.schoolAddress || 'মিরপুর, ঢাকা-১২১৬'
        );
        setExams((prev) => [sampleExam, ...prev]);
        setSelectedExamId(sampleExam.id);
      } else if (useLocalMode) {
        const sampleExam = seedLocalSampleExam();
        setExams((prev) => [sampleExam, ...prev]);
        setSelectedExamId(sampleExam.id);
        setStudents(loadLocalStudents(sampleExam.id));
      }
    } finally {
      setSeedingSample(false);
    }
  };

  const handleUpdateSchoolLogo = (nextLogo: string | null) => {
    if (nextLogo) {
      saveSchoolLogo(nextLogo);
      setSchoolLogo(nextLogo);
    } else {
      clearSchoolLogo();
      setSchoolLogo(null);
    }
  };

  const handleSaveExam = async (data: {
    schoolName: string;
    schoolAddress: string;
    schoolLogo?: string | null;
    examTitle: string;
    className: string;
    section: string;
    academicYear: string;
    subjects: Exam['subjects'];
  }) => {
    const { schoolLogo: nextLogo, ...examPayload } = data;
    if (nextLogo !== undefined) {
      handleUpdateSchoolLogo(nextLogo);
    }

    if (user) {
      if (examModalMode === 'create') {
        const created = await createExam({
          ownerId: user.uid,
          ...examPayload,
        });
        await updateUserSchoolDefaults(
          user.uid,
          profile?.displayName || user.displayName || 'শিক্ষক',
          examPayload.schoolName,
          examPayload.schoolAddress
        );
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                schoolName: examPayload.schoolName,
                schoolAddress: examPayload.schoolAddress,
              }
            : prev
        );
        setExams((prev) => [created, ...prev]);
        setSelectedExamId(created.id);
      } else if (examModalMode === 'edit' && activeExam) {
        await updateExamDetails(activeExam.id, examPayload);
        await updateUserSchoolDefaults(
          user.uid,
          profile?.displayName || user.displayName || 'শিক্ষক',
          examPayload.schoolName,
          examPayload.schoolAddress
        );
        setExams((prev) =>
          prev.map((e) => (e.id === activeExam.id ? { ...e, ...examPayload } : e))
        );
      }
      return;
    }

    if (useLocalMode) {
      if (examModalMode === 'create') {
        const created = createLocalExam(examPayload);
        setExams((prev) => [created, ...prev]);
        setSelectedExamId(created.id);
        setStudents([]);
      } else if (examModalMode === 'edit' && activeExam) {
        const updatedList = updateLocalExam(activeExam.id, examPayload);
        setExams(updatedList);
      }
    }
  };

  const handleDeleteCurrentExam = async () => {
    if (!activeExam) return;
    const deletedId = activeExam.id;
    if (user) {
      await deleteExamAndStudents(deletedId, user.uid);
      const remaining = exams.filter((e) => e.id !== deletedId);
      setExams(remaining);
      setSelectedExamId(remaining[0]?.id ?? null);
    } else if (useLocalMode) {
      const remaining = deleteLocalExam(deletedId);
      setExams(remaining);
      setSelectedExamId(remaining[0]?.id ?? null);
    }
    setConfirmDeleteExam(false);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">সিস্টেম প্রস্তুত করা হচ্ছে...</div>
      </div>
    );
  }

  if (!user && !useLocalMode) {
    return <AuthGate onContinueLocal={handleEnterLocalMode} />;
  }

  if (user && !user.emailVerified && !useLocalMode) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-7 space-y-5">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MailCheck className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900">আপনার ইমেইল যাচাই করুন</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              নিরাপত্তার জন্য <strong className="text-slate-900">{user.email}</strong> ঠিকানায় একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করার পর নিচের বাটনে চাপুন।
            </p>
          </div>

          {verificationMsg && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              {verificationMsg}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={checkingVerify}
              onClick={() => void handleCheckEmailVerification()}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {checkingVerify ? 'যাচাই হচ্ছে...' : 'ভেরিফিকেশন সম্পন্ন হয়েছে — প্রবেশ করুন'}
            </button>

            <button
              type="button"
              onClick={() => void handleResendVerification()}
              className="w-full py-2 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              ভেরিফিকেশন ইমেইল আবার পাঠান
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={async () => {
                  await signOut(auth);
                  handleEnterLocalMode();
                }}
                className="text-emerald-700 hover:underline font-medium cursor-pointer"
              >
                লগইন ছাড়াই লোকাল মোডে চালান
              </button>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                লগআউট
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones, gap-8, no badges or subtitles on brand */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-3.5 flex items-center justify-between gap-8 print:hidden">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          ফলাফল রেজিস্ট্রি
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => {
              setActiveMarksheet(null);
              setWorkspaceTab('tabulation');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              workspaceTab === 'tabulation'
                ? 'text-emerald-800 font-semibold border-b-2 border-emerald-700'
                : 'hover:text-slate-900'
            }`}
          >
            ট্যাবুলেশন শীট
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMarksheet(null);
              setWorkspaceTab('classwise');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              workspaceTab === 'classwise'
                ? 'text-emerald-800 font-semibold border-b-2 border-emerald-700'
                : 'hover:text-slate-900'
            }`}
          >
            ক্লাসওয়াইস শীট
          </button>
          <button
            type="button"
            onClick={() => setExamModalMode('create')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            নতুন পরীক্ষা
          </button>
          {activeExam && workspaceTab === 'tabulation' && (
            <button
              type="button"
              onClick={() => setExamModalMode('edit')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              বিষয় সম্পাদনা
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGradeModal(true)}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            গ্রেডিং স্কেল
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {workspaceTab === 'classwise' ? (
            <button
              type="button"
              disabled={exams.length === 0}
              onClick={() => {
                const rows: ClassWiseSummaryRow[] = exams.map((exam) => {
                  const list = classWiseStudentsMap[exam.id] || [];
                  const results = computeClassResults(exam, list);
                  const rowStats = computeExamStats(results);
                  const topper = results.find((r) => r.meritPosition === 1) || null;
                  return {
                    exam,
                    stats: rowStats,
                    topStudentName: topper ? topper.student.name : null,
                    topStudentGpa: topper ? topper.gpa : null,
                    results,
                  };
                });
                setClassPrintRows(rows);
                triggerPrint('class-summary');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>ক্লাসওয়াইস প্রিন্ট</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!activeExam || computedResults.length === 0}
              onClick={() => triggerPrint('tabulation')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>রেজাল্ট শীট প্রিন্ট</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Interactive Workspace (Hidden while printing) */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-6 print:hidden">
        {/* Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            {/* Compact Workspace Mode Switcher (especially useful on mobile & quick jump) */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'tabulation'}
                onClick={() => setWorkspaceTab('tabulation')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceTab === 'tabulation'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ট্যাবুলেশন শীট
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'classwise'}
                onClick={() => setWorkspaceTab('classwise')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  workspaceTab === 'classwise'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ক্লাসওয়াইস শীট ({exams.length})
              </button>
            </div>

            {workspaceTab === 'tabulation' && exams.length > 0 ? (
              <>
                <select
                  aria-label="পরীক্ষা ও শ্রেণি নির্বাচন করুন"
                  value={selectedExamId ?? ''}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="px-3.5 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.className}
                      {ex.section ? ` (${ex.section})` : ''} — {ex.examTitle}
                    </option>
                  ))}
                </select>

                {activeExam && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {schoolLogo && (
                      <SchoolLogo
                        logoUrl={schoolLogo}
                        schoolName={activeExam.schoolName}
                        size="sm"
                      />
                    )}
                    <span>{activeExam.schoolName}</span>
                    <span aria-hidden="true">·</span>
                    <span>শিক্ষাবর্ষ {activeExam.academicYear}</span>
                    {!user && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>লোকাল সেভ</span>
                      </>
                    )}
                  </div>
                )}
              </>
            ) : exams.length === 0 ? (
              <div className="text-sm font-medium text-slate-600">
                স্বাগতম, {user ? profile?.displayName || user.displayName || 'শিক্ষক' : 'শিক্ষক (লোকাল মোড)'}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLogoModal(true)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>স্কুল লোগো</span>
            </button>

            <button
              type="button"
              onClick={() => setExamModalMode('create')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>নতুন পরীক্ষা / শ্রেণি</span>
            </button>

            {activeExam && workspaceTab === 'tabulation' && (
              <>
                <button
                  type="button"
                  onClick={() => setExamModalMode('edit')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>বিষয় ও তথ্য</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>এক্সেল পেস্ট</span>
                </button>

                <button
                  type="button"
                  disabled={computedResults.length === 0}
                  onClick={() => exportResultSheetCSV(activeExam, sortedForPrint)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV ডাউনলোড</span>
                </button>

                <button
                  type="button"
                  disabled={computedResults.length === 0}
                  onClick={() => triggerPrint('all-marksheets')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>সকল মার্কশিট প্রিন্ট</span>
                </button>

                {confirmDeleteExam ? (
                  <span className="inline-flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => void handleDeleteCurrentExam()}
                      className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      পরীক্ষা মুছুন?
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteExam(false)}
                      className="text-xs text-slate-600 hover:underline ml-1 cursor-pointer"
                    >
                      না
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteExam(true)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    title="এই পরীক্ষাটি মুছে ফেলুন"
                    aria-label="পরীক্ষা মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}

            {user ? (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSwitchToAccountLogin}
                className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>লগইন / অ্যাকাউন্ট</span>
              </button>
            )}
          </div>
        </div>

        {/* Loading or Empty Onboarding State */}
        {examsLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            আপনার পরীক্ষার তথ্য লোড হচ্ছে...
          </div>
        ) : workspaceTab === 'classwise' ? (
          <ClassWiseView
            exams={exams}
            studentsByExam={classWiseStudentsMap}
            loading={classWiseLoading}
            onSelectExamForEdit={(examId) => {
              setSelectedExamId(examId);
              setWorkspaceTab('tabulation');
            }}
            onCreateNewClass={() => setExamModalMode('create')}
            onPrintClassSummary={(rows) => {
              setClassPrintRows(rows);
              triggerPrint('class-summary');
            }}
            onPrintAllClassesTabulation={(rows) => {
              setClassPrintRows(rows);
              triggerPrint('all-classes-tabulation');
            }}
          />
        ) : !activeExam ? (
          <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 max-w-2xl mx-auto text-center space-y-5">
            <h1 className="text-2xl font-bold text-slate-900 text-balance">
              আপনার প্রথম পরীক্ষার রেজাল্ট শীট শুরু করুন
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              বিদ্যালয়ের নাম, শ্রেণি এবং বিষয়সমূহ নির্ধারণ করে নতুন রেজাল্ট শীট তৈরি করুন অথবা একটি নমুনা পরীক্ষা লোড করে সিস্টেমটি সাথে সাথে পরীক্ষা করে দেখুন।
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setExamModalMode('create')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
              >
                নতুন পরীক্ষা তৈরি করুন
              </button>
              <button
                type="button"
                disabled={seedingSample}
                onClick={() => void handleLoadSample()}
                className="px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {seedingSample ? 'লোড হচ্ছে...' : 'নমুনা পরীক্ষা লোড করুন'}
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Compact 4-Column KPI Summary Strip */}
            <section
              aria-label="পরীক্ষার সারসংক্ষেপ"
              className="grid grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">মোট পরীক্ষার্থী</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {stats.totalStudents}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {activeExam.subjects.length}টি বিষয় অন্তর্ভুক্ত
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">উত্তীর্ণ ও পাসের হার</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                  {stats.passedCount}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    ({stats.passRate.toFixed(1)}%)
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  অকৃতকার্য: {stats.failedCount} জন
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">A+ প্রাপ্ত শিক্ষার্থী</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {stats.aPlusCount}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">GPA 5.00 অর্জনকারী</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">সর্বোচ্চ প্রাপ্ত নম্বর</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {stats.highestMarks}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  গড় শতকরা: {stats.averagePercentage.toFixed(1)}%
                </div>
              </div>
            </section>

            {/* Quick Student Entry Form */}
            <QuickEntryBar
              exam={activeExam}
              existingRolls={existingRolls}
              onAddStudent={async (roll, name, marks) => {
                if (user) {
                  await addStudentResult(activeExam, user.uid, roll, name, marks);
                } else if (useLocalMode) {
                  setStudents(addLocalStudent(activeExam.id, roll, name, marks));
                }
              }}
            />

            {/* Main Live Tabulation Sheet */}
            <ResultTable
              exam={activeExam}
              results={computedResults}
              loading={studentsLoading}
              onUpdateStudent={async (studentId, updates) => {
                if (user) {
                  await updateStudentResult(activeExam, studentId, updates);
                } else if (useLocalMode) {
                  setStudents(updateLocalStudent(activeExam.id, studentId, updates));
                }
              }}
              onDeleteStudent={async (studentId) => {
                if (user) {
                  await deleteStudentResult(activeExam.id, studentId);
                } else if (useLocalMode) {
                  setStudents(deleteLocalStudent(activeExam.id, studentId));
                }
              }}
              onOpenMarksheet={(res) => setActiveMarksheet(res)}
            />
          </>
        )}
      </main>

      {/* Modals */}
      {examModalMode && (
        <ExamSetupModal
          mode={examModalMode}
          initialSchoolName={profile?.schoolName || activeExam?.schoolName || 'আদর্শ উচ্চ বিদ্যালয়'}
          initialSchoolAddress={profile?.schoolAddress || activeExam?.schoolAddress || ''}
          initialSchoolLogo={schoolLogo}
          existingExam={examModalMode === 'edit' ? activeExam : null}
          onClose={() => setExamModalMode(null)}
          onSave={handleSaveExam}
        />
      )}

      {showLogoModal && (
        <LogoManagerModal
          currentLogo={schoolLogo}
          schoolName={activeExam?.schoolName || profile?.schoolName || 'আদর্শ উচ্চ বিদ্যালয়'}
          onSaveLogo={handleUpdateSchoolLogo}
          onClose={() => setShowLogoModal(false)}
        />
      )}

      {showBulkModal && activeExam && (
        <BulkImportModal
          exam={activeExam}
          onClose={() => setShowBulkModal(false)}
          onImport={async (rows) => {
            if (user) {
              await batchImportStudents(activeExam, user.uid, rows);
            } else if (useLocalMode) {
              setStudents(batchImportLocalStudents(activeExam.id, rows));
            }
          }}
        />
      )}

      {showGradeModal && <GradeScaleModal onClose={() => setShowGradeModal(false)} />}

      {activeMarksheet && activeExam && (
        <MarksheetModal
          exam={activeExam}
          result={activeMarksheet}
          schoolLogo={schoolLogo}
          onClose={() => setActiveMarksheet(null)}
          onPrintSingle={() => triggerPrint('single-marksheet')}
        />
      )}

      {/* Printable Output Surface (Visible ONLY in print media) */}
      {(activeExam || classPrintRows.length > 0) && (
        <div className="hidden print:block bg-white text-black">
          {printMode === 'single-marksheet' && activeMarksheet && activeExam && (
            <MarksheetDocument
              exam={activeExam}
              result={activeMarksheet}
              schoolLogo={schoolLogo}
            />
          )}

          {printMode === 'all-marksheets' &&
            activeExam &&
            sortedForPrint.map((res, idx) => (
              <MarksheetDocument
                key={res.student.id}
                exam={activeExam}
                result={res}
                schoolLogo={schoolLogo}
                pageBreakAfter={idx < sortedForPrint.length - 1}
              />
            ))}

          {printMode === 'tabulation' && activeExam && (
            <div className="p-2">
              <div className="border-b-2 border-black pb-3 mb-4 flex items-center justify-center gap-4">
                <SchoolLogo
                  logoUrl={schoolLogo}
                  schoolName={activeExam.schoolName}
                  size="md"
                />
                <div className="text-center">
                  <h1 className="text-xl font-serif font-bold">{activeExam.schoolName}</h1>
                  {activeExam.schoolAddress && (
                    <p className="text-xs text-slate-700">{activeExam.schoolAddress}</p>
                  )}
                  <p className="text-sm font-bold mt-1">
                    {activeExam.examTitle} — শ্রেণি: {activeExam.className}
                    {activeExam.section ? ` (${activeExam.section})` : ''} · শিক্ষাবর্ষ:{' '}
                    {activeExam.academicYear}
                  </p>
                </div>
              </div>

              <table className="w-full text-xs border border-black border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black py-1.5 px-2 text-left">রোল</th>
                    <th className="border border-black py-1.5 px-2 text-left">শিক্ষার্থীর নাম</th>
                    {activeExam.subjects.map((s) => (
                      <th key={s.id} className="border border-black py-1.5 px-1.5 text-right">
                        {s.name} ({s.fullMarks})
                      </th>
                    ))}
                    <th className="border border-black py-1.5 px-2 text-right">মোট</th>
                    <th className="border border-black py-1.5 px-1.5 text-right">GPA</th>
                    <th className="border border-black py-1.5 px-1.5 text-center">গ্রেড</th>
                    <th className="border border-black py-1.5 px-1.5 text-center">মেধাক্রম</th>
                    <th className="border border-black py-1.5 px-2 text-left">ফলাফল</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedForPrint.map((res) => (
                    <tr key={res.student.id}>
                      <td className="border border-black py-1.5 px-2 font-mono">
                        {res.student.roll}
                      </td>
                      <td className="border border-black py-1.5 px-2 font-medium">
                        {res.student.name}
                      </td>
                      {res.evaluations.map((ev) => (
                        <td key={ev.subject.id} className="border border-black py-1.5 px-1.5 text-right font-mono">
                          {ev.obtained ?? 0} ({ev.letterGrade})
                        </td>
                      ))}
                      <td className="border border-black py-1.5 px-2 text-right font-mono font-bold">
                        {res.totalObtained}
                      </td>
                      <td className="border border-black py-1.5 px-1.5 text-right font-mono font-bold">
                        {res.gpa.toFixed(2)}
                      </td>
                      <td className="border border-black py-1.5 px-1.5 text-center font-mono">
                        {res.overallGrade}
                      </td>
                      <td className="border border-black py-1.5 px-1.5 text-center">
                        {res.meritPosition ? formatBengaliOrdinal(res.meritPosition) : '—'}
                      </td>
                      <td className="border border-black py-1.5 px-2">
                        {res.passed ? 'উত্তীর্ণ' : `অকৃতকার্য (${res.failedCount})`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-12 grid grid-cols-3 gap-12 text-center text-xs">
                <div className="border-t border-black pt-1">শ্রেণি শিক্ষকের স্বাক্ষর</div>
                <div className="border-t border-black pt-1">পরীক্ষা নিয়ন্ত্রক</div>
                <div className="border-t border-black pt-1">প্রধান শিক্ষকের স্বাক্ষর</div>
              </div>
            </div>
          )}

          {printMode === 'class-summary' && classPrintRows.length > 0 && (
            <div className="p-2">
              <div className="border-b-2 border-black pb-3 mb-4 flex items-center justify-center gap-4">
                <SchoolLogo
                  logoUrl={schoolLogo}
                  schoolName={classPrintRows[0].exam.schoolName}
                  size="md"
                />
                <div className="text-center">
                  <h1 className="text-xl font-serif font-bold">
                    {classPrintRows[0].exam.schoolName}
                  </h1>
                  {classPrintRows[0].exam.schoolAddress && (
                    <p className="text-xs text-slate-700">{classPrintRows[0].exam.schoolAddress}</p>
                  )}
                  <p className="text-sm font-bold mt-1">ক্লাসওয়াইস পরীক্ষার ফলাফল সারসংক্ষেপ</p>
                </div>
              </div>

              <table className="w-full text-xs border border-black border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black py-1.5 px-2 text-left">শ্রেণি ও শাখা</th>
                    <th className="border border-black py-1.5 px-2 text-left">পরীক্ষা</th>
                    <th className="border border-black py-1.5 px-2 text-right">পরীক্ষার্থী</th>
                    <th className="border border-black py-1.5 px-2 text-right">উত্তীর্ণ</th>
                    <th className="border border-black py-1.5 px-2 text-right">অকৃতকার্য</th>
                    <th className="border border-black py-1.5 px-2 text-right">পাসের হার</th>
                    <th className="border border-black py-1.5 px-2 text-right">A+</th>
                    <th className="border border-black py-1.5 px-2 text-right">সর্বোচ্চ নম্বর</th>
                    <th className="border border-black py-1.5 px-2 text-left">প্রথম স্থান</th>
                  </tr>
                </thead>
                <tbody>
                  {classPrintRows.map((row) => (
                    <tr key={row.exam.id}>
                      <td className="border border-black py-1.5 px-2 font-semibold">
                        {row.exam.className}
                        {row.exam.section ? ` (${row.exam.section})` : ''}
                      </td>
                      <td className="border border-black py-1.5 px-2">
                        {row.exam.examTitle} ({row.exam.academicYear})
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.totalStudents}
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.passedCount}
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.failedCount}
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.passRate.toFixed(1)}%
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.aPlusCount}
                      </td>
                      <td className="border border-black py-1.5 px-2 text-right font-mono">
                        {row.stats.highestMarks}
                      </td>
                      <td className="border border-black py-1.5 px-2">
                        {row.topStudentName
                          ? `${row.topStudentName} (${row.topStudentGpa?.toFixed(2)})`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-14 grid grid-cols-2 gap-24 text-center text-xs">
                <div className="border-t border-black pt-1">পরীক্ষা নিয়ন্ত্রকের স্বাক্ষর</div>
                <div className="border-t border-black pt-1">প্রধান শিক্ষকের স্বাক্ষর</div>
              </div>
            </div>
          )}

          {printMode === 'all-classes-tabulation' &&
            classPrintRows.map((row, idx) => {
              const rowSorted = [...row.results].sort((a, b) =>
                compareRollNumbers(a.student.roll, b.student.roll)
              );
              return (
                <div
                  key={row.exam.id}
                  className={`p-2 ${idx < classPrintRows.length - 1 ? 'print-break-after' : ''}`}
                >
                  <div className="border-b-2 border-black pb-3 mb-4 flex items-center justify-center gap-4">
                    <SchoolLogo
                      logoUrl={schoolLogo}
                      schoolName={row.exam.schoolName}
                      size="md"
                    />
                    <div className="text-center">
                      <h1 className="text-xl font-serif font-bold">{row.exam.schoolName}</h1>
                      {row.exam.schoolAddress && (
                        <p className="text-xs text-slate-700">{row.exam.schoolAddress}</p>
                      )}
                      <p className="text-sm font-bold mt-1">
                        {row.exam.examTitle} — শ্রেণি: {row.exam.className}
                        {row.exam.section ? ` (${row.exam.section})` : ''} · শিক্ষাবর্ষ:{' '}
                        {row.exam.academicYear}
                      </p>
                    </div>
                  </div>

                  <table className="w-full text-xs border border-black border-collapse">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-black py-1.5 px-2 text-left">রোল</th>
                        <th className="border border-black py-1.5 px-2 text-left">শিক্ষার্থীর নাম</th>
                        {row.exam.subjects.map((s) => (
                          <th key={s.id} className="border border-black py-1.5 px-1.5 text-right">
                            {s.name} ({s.fullMarks})
                          </th>
                        ))}
                        <th className="border border-black py-1.5 px-2 text-right">মোট</th>
                        <th className="border border-black py-1.5 px-1.5 text-right">GPA</th>
                        <th className="border border-black py-1.5 px-1.5 text-center">গ্রেড</th>
                        <th className="border border-black py-1.5 px-1.5 text-center">মেধাক্রম</th>
                        <th className="border border-black py-1.5 px-2 text-left">ফলাফল</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rowSorted.map((res) => (
                        <tr key={res.student.id}>
                          <td className="border border-black py-1.5 px-2 font-mono">
                            {res.student.roll}
                          </td>
                          <td className="border border-black py-1.5 px-2 font-medium">
                            {res.student.name}
                          </td>
                          {res.evaluations.map((ev) => (
                            <td
                              key={ev.subject.id}
                              className="border border-black py-1.5 px-1.5 text-right font-mono"
                            >
                              {ev.obtained ?? 0} ({ev.letterGrade})
                            </td>
                          ))}
                          <td className="border border-black py-1.5 px-2 text-right font-mono font-bold">
                            {res.totalObtained}
                          </td>
                          <td className="border border-black py-1.5 px-1.5 text-right font-mono font-bold">
                            {res.gpa.toFixed(2)}
                          </td>
                          <td className="border border-black py-1.5 px-1.5 text-center font-mono">
                            {res.overallGrade}
                          </td>
                          <td className="border border-black py-1.5 px-1.5 text-center">
                            {res.meritPosition ? formatBengaliOrdinal(res.meritPosition) : '—'}
                          </td>
                          <td className="border border-black py-1.5 px-2">
                            {res.passed ? 'উত্তীর্ণ' : `অকৃতকার্য (${res.failedCount})`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="mt-12 grid grid-cols-3 gap-12 text-center text-xs">
                    <div className="border-t border-black pt-1">শ্রেণি শিক্ষকের স্বাক্ষর</div>
                    <div className="border-t border-black pt-1">পরীক্ষা নিয়ন্ত্রক</div>
                    <div className="border-t border-black pt-1">প্রধান শিক্ষকের স্বাক্ষর</div>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ResultWorkspace />
    </ErrorBoundary>
  );
}
