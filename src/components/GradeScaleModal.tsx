import React from 'react';
import { X } from 'lucide-react';
import { BANGLADESH_GRADE_SCALE } from '../utils/grading';

interface GradeScaleModalProps {
  onClose: () => void;
}

export const GradeScaleModal: React.FC<GradeScaleModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">গ্রেডিং পদ্ধতি ও জিপিএ হিসাব</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            প্রতিটি বিষয়ের প্রাপ্ত নম্বরকে সেই বিষয়ের পূর্ণমানের শতকরায় (%) রূপান্তর করে গ্রেড ও পয়েন্ট হিসাব করা হয়। কোনো বিষয়ে নির্ধারিত পাশ নম্বরের কম পেলে সেই বিষয় ও চূড়ান্ত ফলাফল <strong className="text-red-700">F (অকৃতকার্য)</strong> হিসেবে গণ্য হয়।
          </p>

          <table className="w-full text-sm border border-slate-200 border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="border border-slate-200 py-2 px-3 text-left">শতকরা নম্বর</th>
                <th className="border border-slate-200 py-2 px-3 text-center">লেটার গ্রেড</th>
                <th className="border border-slate-200 py-2 px-3 text-right">গ্রেড পয়েন্ট</th>
                <th className="border border-slate-200 py-2 px-3 text-left">মান</th>
              </tr>
            </thead>
            <tbody>
              {BANGLADESH_GRADE_SCALE.map((row) => (
                <tr key={row.letter}>
                  <td className="border border-slate-200 py-2 px-3 font-mono tabular-nums">
                    {Math.floor(row.minPercent)}% – {Math.round(row.maxPercent)}%
                  </td>
                  <td className="border border-slate-200 py-2 px-3 text-center font-mono font-bold text-slate-900">
                    {row.letter}
                  </td>
                  <td className="border border-slate-200 py-2 px-3 text-right font-mono tabular-nums">
                    {row.point.toFixed(2)}
                  </td>
                  <td className="border border-slate-200 py-2 px-3 text-slate-700">{row.remark}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-xs text-slate-500">
            মেধাক্রম নির্ণয়: উত্তীর্ণ শিক্ষার্থীদের মধ্যে সর্বোচ্চ জিপিএ (GPA) এবং সমান জিপিএ হলে মোট প্রাপ্ত নম্বরের ভিত্তিতে ১ম, ২য়, ৩য় স্থান স্বয়ংক্রিয়ভাবে নির্ধারিত হয়।
          </div>
        </div>
      </div>
    </div>
  );
};
