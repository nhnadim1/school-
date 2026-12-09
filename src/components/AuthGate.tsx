import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, googleProvider } from '../firebase';
import {
  Calculator,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Printer,
} from 'lucide-react';

interface AuthGateProps {
  onContinueLocal: () => void;
}

type AuthMode = 'login' | 'register' | 'reset';

function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি সাময়িকভাবে বন্ধ রয়েছে।';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার যাচাই করুন।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে লগইন করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ডটি অন্তত ৬ অক্ষরের হতে হবে।';
    case 'auth/too-many-requests':
      return 'অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।';
    case 'auth/operation-not-allowed':
      return 'Firebase কনসোলে Email/Password লগইন চালু করা নেই। নিচে গুগল লগইন অথবা "লগইন ছাড়াই শুরু করুন" ব্যবহার করতে পারেন।';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'গুগল লগইন পপআপটি সম্পূর্ণ হওয়ার আগেই বন্ধ হয়েছে।';
    case 'auth/popup-blocked':
      return 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিন অথবা ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।';
    default:
      return 'লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
}

export const AuthGate: React.FC<AuthGateProps> = ({ onContinueLocal }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setAuthMode(next);
    setError(null);
    setNotice(null);
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('অনুগ্রহ করে আপনার ইমেইল লিখুন।');
      return;
    }

    if (authMode === 'reset') {
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setNotice('পাসওয়ার্ড রিসেট করার লিংক আপনার ইমেইলে পাঠানো হয়েছে।');
      } catch (err) {
        const code = err instanceof FirebaseError ? err.code : '';
        setError(mapFirebaseAuthError(code));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (authMode === 'register') {
      if (!displayName.trim()) {
        setError('আপনার নাম লিখুন।');
        return;
      }
      if (password !== confirmPassword) {
        setError('দুই ঘরের পাসওয়ার্ড মেলেনি।');
        return;
      }

      setLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: displayName.trim() });
        await sendEmailVerification(cred.user);
      } catch (err) {
        const code = err instanceof FirebaseError ? err.code : '';
        setError(mapFirebaseAuthError(code));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : '';
      setError(mapFirebaseAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : '';
      setError(mapFirebaseAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          ফলাফল রেজিস্ট্রি
        </span>
        <span className="text-sm text-slate-500 whitespace-nowrap hidden sm:inline">
          স্কুল পরীক্ষার রেজাল্ট ও মার্কশিট ব্যবস্থাপনা
        </span>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-sm font-medium text-emerald-800">
            শিক্ষক ও বিদ্যালয় প্রশাসনের জন্য সহজ সমাধান
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight text-balance">
            নাম, রোল ও নম্বর এন্ট্রি করুন — স্বয়ংক্রিয় রেজাল্ট শীট তৈরি হবে
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
            আলাদা করে যোগফল, গ্রেড বা মেধাক্রম হিসাব করার প্রয়োজন নেই। প্রতিটি বিষয়ের নম্বর বসানোর সাথে সাথেই সম্পূর্ণ শ্রেণির ট্যাবুলেশন শীট ও শিক্ষার্থীর আলাদা মার্কশিট প্রস্তুত হয়ে যাবে।
          </p>

          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-200">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Calculator className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>স্বয়ংক্রিয় গ্রেড ও জিপিএ</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                মোট নম্বর, শতকরা, A+ থেকে F গ্রেড এবং মেধাক্রম নির্ভুলভাবে হিসাব হয়।
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Printer className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>A4 মার্কশিট প্রিন্ট</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                প্রতিটি শিক্ষার্থীর স্বতন্ত্র ট্রান্সক্রিপ্ট ও শ্রেণির পূর্ণাঙ্গ শীট সরাসরি প্রিন্ট করুন।
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>এক্সেল / CSV ডাউনলোড</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ক্লাউড বা ব্রাউজারে সংরক্ষণ এবং যেকোনো সময় এক্সেল ফরম্যাটে ডাউনলোডের সুবিধা।
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-slate-700 pt-2">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>ক্লাসওয়াইস রেজাল্ট শীট ও বিদ্যালয়ের লোগো যুক্ত করার সুবিধা</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>বিষয় ও পূর্ণমান নিজের মতো পরিবর্তনযোগ্য</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 max-w-md mx-auto w-full">
            {/* Mode Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                লগইন করুন
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                নতুন অ্যাকাউন্ট
              </button>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                {authMode === 'login'
                  ? 'ইউজার ও পাসওয়ার্ড দিয়ে প্রবেশ'
                  : authMode === 'register'
                  ? 'নতুন শিক্ষক অ্যাকাউন্ট তৈরি'
                  : 'পাসওয়ার্ড পুনরুদ্ধার'}
              </h2>
              <p className="text-xs text-slate-500">
                {authMode === 'reset'
                  ? 'আপনার নিবন্ধিত ইমেইল লিখুন, পাসওয়ার্ড পরিবর্তনের লিংক পাঠানো হবে।'
                  : 'আপনার স্কুলের পরীক্ষার ফলাফল নিরাপদে ক্লাউডে সংরক্ষণ করতে প্রবেশ করুন।'}
              </p>
            </div>

            <form onSubmit={(e) => void handleEmailPasswordSubmit(e)} className="space-y-3.5">
              {authMode === 'register' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">আপনার নাম *</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="যেমন: মো. রফিকুল ইসলাম"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">ইমেইল (ইউজার আইডি) *</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@school.edu"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </label>

              {authMode !== 'reset' && (
                <label className="block space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">পাসওয়ার্ড *</span>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs text-emerald-700 hover:underline cursor-pointer"
                      >
                        পাসওয়ার্ড ভুলে গেছেন?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      className="w-full pl-3 pr-10 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              )}

              {authMode === 'register' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">পাসওয়ার্ড নিশ্চিত করুন *</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="পুনরায় পাসওয়ার্ড লিখুন"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </label>
              )}

              {error && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
                  {error}
                </div>
              )}

              {notice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 leading-relaxed">
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>
                  {loading
                    ? 'অপেক্ষা করুন...'
                    : authMode === 'login'
                    ? 'লগইন করুন'
                    : authMode === 'register'
                    ? 'অ্যাকাউন্ট তৈরি করুন'
                    : 'রিসেট লিংক পাঠান'}
                </span>
              </button>

              {authMode === 'reset' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-xs text-slate-600 hover:text-slate-900 py-1 cursor-pointer"
                >
                  লগইন ফর্মে ফিরে যান
                </button>
              )}
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400">অথবা</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 text-slate-800 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করুন
              </button>

              <button
                type="button"
                onClick={onContinueLocal}
                className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-lg transition-colors cursor-pointer"
              >
                লগইন ছাড়াই শুরু করুন (এই ব্রাউজারে সেভ)
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
        বিদ্যালয় পরীক্ষা ফলাফল ও একাডেমিক ট্রান্সক্রিপ্ট ব্যবস্থাপনা
      </footer>
    </div>
  );
};
