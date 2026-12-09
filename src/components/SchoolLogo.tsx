import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { processLogoImageFile } from '../utils/logoStorage';

interface SchoolLogoProps {
  logoUrl?: string | null;
  schoolName: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  logoUrl,
  schoolName,
  size = 'lg',
}) => {
  const [imgError, setImgError] = useState(false);

  const sizeClass =
    size === 'sm' ? 'w-7 h-7' : size === 'md' ? 'w-10 h-10' : 'w-14 h-14';

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt={`${schoolName} লোগো`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} object-contain shrink-0 rounded-sm`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      className={`${sizeClass} shrink-0 text-slate-900`}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" />
      <path
        d="M14 18C14 18 19 16 24 19C29 16 34 18 34 18V32C34 32 29 30 24 33C19 30 14 32 14 32V18Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M24 19V33" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
};

interface LogoManagerModalProps {
  currentLogo: string | null;
  schoolName: string;
  onSaveLogo: (dataUrl: string | null) => void;
  onClose: () => void;
}

export const LogoManagerModal: React.FC<LogoManagerModalProps> = ({
  currentLogo,
  schoolName,
  onSaveLogo,
  onClose,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentLogo);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const processed = await processLogoImageFile(file);
      setPreviewUrl(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লোগো আপলোড করা যায়নি।');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  const handleConfirm = () => {
    try {
      onSaveLogo(previewUrl);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লোগো সংরক্ষণ করা যায়নি।');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">বিদ্যালয়ের লোগো যোগ করুন</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-600 leading-relaxed">
            আপনার বিদ্যালয়ের লোগো বা মনোগ্রাম আপলোড করলে তা প্রতিটি পরীক্ষার প্রিন্টযোগ্য রেজাল্ট শীট ও শিক্ষার্থীর মার্কশিটের শীর্ষে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
          </p>

          <div className="flex items-center gap-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="w-16 h-16 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-1.5 shrink-0">
              <SchoolLogo logoUrl={previewUrl} schoolName={schoolName} size="lg" />
            </div>
            <div className="space-y-2 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {schoolName}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFilePick(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{processing ? 'প্রসেস হচ্ছে...' : previewUrl ? 'লোগো পরিবর্তন' : 'লোগো বাছাই করুন'}</span>
                </button>

                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(null)}
                    className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>মুছুন</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}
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
            onClick={handleConfirm}
            className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
          >
            সংরক্ষণ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
