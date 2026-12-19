import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
} from 'lucide-react';
import { COPY } from '../i18n/translations';
import { MAX_LISTING_PHOTOS, photoStore } from '../lib/photoStore';
import type { Language } from '../types';

interface MultiPhotoUploaderProps {
  language: Language;
  photos: string[];
  storagePathPrefix: string;
  maxPhotos?: number;
  onChange: (nextPhotos: string[]) => void;
  onCoverThumbChange?: (coverThumb: string | undefined) => void;
}

interface UploadProgressItem {
  id: string;
  name: string;
  percent: number;
}

async function generateThumbFromDataUrl(dataUrl: string): Promise<string> {
  if (
    !dataUrl.startsWith('data:image/') ||
    typeof document === 'undefined' ||
    dataUrl.length <= 45000
  ) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const longest = Math.max(img.naturalWidth || 480, img.naturalHeight || 360);
        const scale = longest > 480 ? 480 / longest : 1;
        const w = Math.max(1, Math.round((img.naturalWidth || 480) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 360) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.72;
        let thumb = canvas.toDataURL('image/jpeg', q);
        while (thumb.length > 52000 && q > 0.36) {
          q -= 0.12;
          thumb = canvas.toDataURL('image/jpeg', q);
        }
        resolve(thumb);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function MultiPhotoUploader({
  language,
  photos,
  storagePathPrefix: _storagePathPrefix,
  maxPhotos = MAX_LISTING_PHOTOS,
  onChange,
  onCoverThumbChange,
}: MultiPhotoUploaderProps) {
  const t = COPY[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!onCoverThumbChange) return;
    let cancelled = false;
    const cover = photos[0];
    if (!cover) {
      onCoverThumbChange(undefined);
      return;
    }
    if (!cover.startsWith('data:image/')) {
      onCoverThumbChange(cover);
      return;
    }
    void generateThumbFromDataUrl(cover).then((thumb) => {
      if (!cancelled) {
        onCoverThumbChange(thumb);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [photos, onCoverThumbChange]);

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploadError(null);
    const remainingSlots = Math.max(0, maxPhotos - photos.length);
    if (remainingSlots <= 0) {
      setUploadError(t.listing.maxPhotosError);
      e.target.value = '';
      return;
    }

    const selectedFiles = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setUploadError(t.listing.maxPhotosError);
    }

    const nextUrls: string[] = [];
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const uploadId = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
      setUploads((prev) => [
        ...prev,
        { id: uploadId, name: file.name, percent: 25 },
      ]);

      try {
        const compressed = await photoStore.compressForFullPhoto(file);
        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, percent: 100 } : u))
        );
        nextUrls.push(compressed.dataUrl);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : t.listing.errors.imageUrlInvalid
        );
      } finally {
        setUploads((prev) => prev.filter((u) => u.id !== uploadId));
      }
    }

    if (nextUrls.length > 0) {
      onChange([...photos, ...nextUrls].slice(0, maxPhotos));
    }
    e.target.value = '';
  };

  const handleSetCover = (idx: number) => {
    if (idx <= 0 || idx >= photos.length) return;
    const copy = [...photos];
    const [picked] = copy.splice(idx, 1);
    onChange([picked, ...copy]);
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= photos.length) return;
    const copy = [...photos];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  const handleRemove = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3 p-3.5 rounded-[16px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.listing.photosTitle} ({photos.length}/{maxPhotos})
          </div>
          <p className="text-[11px] text-[#102c40]/65 dark:text-[#f7fafc]/65 mt-0.5">
            {t.listing.photosHint}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <button
          type="button"
          disabled={photos.length >= maxPhotos}
          onClick={() => fileInputRef.current?.click()}
          className="kril-btn inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-bold rounded-[12px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.listing.addPhotosBtn}</span>
        </button>
      </div>

      {uploads.length > 0 && (
        <div className="space-y-1.5">
          {uploads.map((u) => (
            <div key={u.id} className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75">
                <span className="truncate max-w-[200px]">
                  {t.listing.uploadingLabel} {u.name}
                </span>
                <span>{u.percent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#102c40]/12 dark:bg-white/12 overflow-hidden">
                <div
                  className="h-full bg-[#14907f] dark:bg-[#dbff00] transition-all duration-150"
                  style={{ width: `${u.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-rose-700 dark:text-rose-300">{uploadError}</p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {photos.map((url, idx) => (
            <div
              key={`${url.slice(0, 40)}-${idx}`}
              className="relative rounded-[12px] overflow-hidden border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={url}
                  alt={`${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {idx === 0 && (
                <span className="absolute top-1.5 start-1.5 px-2 py-0.5 rounded-[6px] bg-[#dbff00] text-[#102c40] font-mono text-[10px] font-bold">
                  {t.listing.coverBadge}
                </span>
              )}

              <div className="p-1.5 flex items-center justify-between gap-1 bg-white/95 dark:bg-[#0c2030]/95">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label={t.listing.moveLeftBtn}
                    className="w-6 h-6 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 inline-flex items-center justify-center text-[#102c40] dark:text-[#f7fafc] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label={t.listing.moveRightBtn}
                    className="w-6 h-6 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 inline-flex items-center justify-center text-[#102c40] dark:text-[#f7fafc] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                  </button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleSetCover(idx)}
                      title={t.listing.setCoverBtn}
                      aria-label={t.listing.setCoverBtn}
                      className="w-6 h-6 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 inline-flex items-center justify-center text-[#14907f] dark:text-[#dbff00] cursor-pointer"
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={t.listing.removePhotoBtn}
                  className="w-6 h-6 rounded-[6px] text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
