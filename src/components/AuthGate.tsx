import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, googleProvider } from '../firebase';
import { CheckCircle2, FileSpreadsheet, Printer, Calculator } from 'lucide-react';

interface AuthGateProps {
  onContinueLocal: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onContinueLocal }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          'লগইন পপআপটি সম্পূর্ণ হওয়ার আগেই বন্ধ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা নিচের "লগইন ছাড়াই শুরু করুন" বাটনে ক্লিক করুন।'
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          'আপনার ব্রাউজার পপআপ উইন্ডো ব্লক করেছে। ব্রাউজারের পপআপ অনুমতি দিন অথবা নিচের "লগইন ছাড়াই শুরু করুন" বাটনে ক্লিক করুন।'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'এই ডোমেইনে গুগল লগইন সক্রিয় নেই। অনুগ্রহ করে "লগইন ছাড়াই শুরু করুন" ব্যবহার করে কাজ চালিয়ে যান।'
        );
      } else {
        setError(
          'গুগল লগইন সম্পন্ন করা যায়নি। আপনি চাইলে "লগইন ছাড়াই শুরু করুন" ব্যবহার করে সাথে সাথেই রেজাল্ট শীট তৈরি করতে পারেন।'
        );
      }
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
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
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">কাজ শুরু করুন</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করলে ক্লাউডে সংরক্ষণ হবে, অথবা লগইন ছাড়াই সরাসরি এই ব্রাউজারে কাজ শুরু করতে পারবেন।
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700 border-y border-slate-100 py-4">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>একাধিক শ্রেণি ও পরীক্ষার আলাদা রেজাল্ট শীট</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>বিষয় ও পূর্ণমান নিজের মতো পরিবর্তনযোগ্য</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>নমুনা পরীক্ষা লোড করে সাথে সাথেই দেখার সুযোগ</span>
              </li>
            </ul>

            {error && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
                {error}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 px-5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-3 cursor-pointer"
              >
                {loading ? (
                  <span>প্রবেশ করা হচ্ছে...</span>
                ) : (
                  <span>গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করুন (ক্লাউড সেভ)</span>
                )}
              </button>

              <button
                type="button"
                onClick={onContinueLocal}
                className="w-full py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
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
