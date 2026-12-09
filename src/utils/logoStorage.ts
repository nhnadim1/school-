const SCHOOL_LOGO_KEY = 'result_registry_school_logo_v1';

export function loadSchoolLogo(): string | null {
  try {
    const val = localStorage.getItem(SCHOOL_LOGO_KEY);
    return val && val.startsWith('data:image/') ? val : null;
  } catch {
    return null;
  }
}

export function saveSchoolLogo(dataUrl: string): void {
  try {
    localStorage.setItem(SCHOOL_LOGO_KEY, dataUrl);
  } catch {
    throw new Error('লোগোটি সংরক্ষণ করা যায়নি। অনুগ্রহ করে ছোট আকারের ছবি ব্যবহার করুন।');
  }
}

export function clearSchoolLogo(): void {
  try {
    localStorage.removeItem(SCHOOL_LOGO_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function processLogoImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('অনুগ্রহ করে PNG, JPG, WebP বা SVG ফরম্যাটের ছবি নির্বাচন করুন।');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('ছবির আকার ৫ মেগাবাইটের কম হতে হবে।');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া সম্ভব হয়নি।'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবি পড়া সম্ভব হয়নি।'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি সঠিক ফরম্যাটে নেই।'));
      img.onload = () => {
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
        const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ছবি প্রসেস করা যায়নি।'));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
