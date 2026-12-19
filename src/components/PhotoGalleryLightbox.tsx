import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { COPY } from '../i18n/translations';
import { MAX_LISTING_PHOTOS, photoStore } from '../lib/photoStore';
import type { CategoryId, IllustrationKey, Language } from '../types';
import { EquipmentVisual } from './EquipmentVisual';

interface PhotoGalleryLightboxProps {
  equipmentId?: string;
  title: string;
  category: CategoryId;
  categoryLabel: string;
  imageUrl?: string;
  imageUrls?: string[];
  illustrationKey?: IllustrationKey;
  language: Language;
}

export function PhotoGalleryLightbox({
  equipmentId,
  title,
  category,
  categoryLabel,
  imageUrl,
  imageUrls,
  illustrationKey,
  language,
}: PhotoGalleryLightboxProps) {
  const t = COPY[language];
  const [storedPhotos, setStoredPhotos] = useState<string[]>([]);

  useEffect(() => {
    setStoredPhotos([]);
    if (!equipmentId) return;
    let cancelled = false;
    void photoStore
      .loadListingPhotos(equipmentId)
      .then((records) => {
        if (cancelled || records.length === 0) return;
        const urls = records
          .map((r) => r.dataUrl.trim())
          .filter(Boolean)
          .slice(0, MAX_LISTING_PHOTOS);
        if (urls.length > 0) {
          setStoredPhotos(urls);
        }
      })
      .catch(() => {
        // Ignore and keep fallback imageUrl/imageUrls
      });
    return () => {
      cancelled = true;
    };
  }, [equipmentId]);

  const photos = useMemo(() => {
    if (storedPhotos.length > 0) return storedPhotos;
    const list = Array.isArray(imageUrls)
      ? imageUrls.map((u) => u.trim()).filter(Boolean)
      : [];
    if (list.length > 0) return list.slice(0, MAX_LISTING_PHOTOS);
    if (imageUrl && imageUrl.trim()) return [imageUrl.trim()];
    return [];
  }, [storedPhotos, imageUrls, imageUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setZoomOpen(false);
  }, [equipmentId, title]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setActiveIndex((idx) => (idx + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen, photos.length]);

  if (photos.length === 0) {
    return (
      <EquipmentVisual
        title={title}
        category={category}
        categoryLabel={categoryLabel}
        illustrationKey={illustrationKey}
        aspectClassName="aspect-[4/3]"
        className="rounded-[20px] border border-[#102c40]/12 dark:border-white/12 kril-shadow-1"
      />
    );
  }

  const safeIndex = Math.min(activeIndex, photos.length - 1);
  const currentUrl = photos[safeIndex];

  const goPrev = () => {
    setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
  };
  const goNext = () => {
    setActiveIndex((idx) => (idx + 1) % photos.length);
  };

  return (
    <div className="space-y-2.5">
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] border border-[#102c40]/12 dark:border-white/12 bg-[#f7fafc] dark:bg-[#071520] kril-shadow-1 group"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null || photos.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const delta = endX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(delta) > 40) {
            if (delta < 0) goNext();
            else goPrev();
          }
        }}
      >
        <img
          src={currentUrl}
          alt={`${title} (${safeIndex + 1}/${photos.length})`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center cursor-zoom-in"
          onClick={() => setZoomOpen(true)}
        />

        {/* Photo counter + Zoom Trigger */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
          {photos.length > 1 ? (
            <span className="px-2.5 py-1 rounded-[8px] bg-[#071520]/75 backdrop-blur-md text-[11px] font-mono font-bold text-[#f7fafc]">
              {t.modal.galleryPhotoOf(safeIndex + 1, photos.length)}
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={t.modal.galleryZoom}
            className="pointer-events-auto w-8 h-8 rounded-[10px] bg-[#071520]/75 hover:bg-[#071520] text-[#f7fafc] hover:text-[#dbff00] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Prev / Next Carousel Buttons */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={t.modal.galleryPrev}
              className="absolute start-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#071520]/75 hover:bg-[#071520] text-[#f7fafc] hover:text-[#dbff00] inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={t.modal.galleryNext}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#071520]/75 hover:bg-[#071520] text-[#f7fafc] hover:text-[#dbff00] inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {photos.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {photos.map((url, idx) => (
            <button
              key={`${url.slice(0, 48)}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={t.modal.galleryPhotoOf(idx + 1, photos.length)}
              className={`w-14 h-11 shrink-0 rounded-[10px] overflow-hidden border-2 transition-all cursor-pointer ${
                idx === safeIndex
                  ? 'border-[#14907f] dark:border-[#dbff00] scale-[1.03]'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={url}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#071520]/95 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={t.modal.galleryCloseZoom}
            className="absolute top-4 end-4 w-10 h-10 rounded-[12px] bg-white/10 hover:bg-[#dbff00] text-white hover:text-[#102c40] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-4xl w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] w-auto max-w-full rounded-[16px] object-contain shadow-2xl"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t.modal.galleryPrev}
                  className="absolute start-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-[#dbff00] text-white hover:text-[#102c40] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t.modal.galleryNext}
                  className="absolute end-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-[#dbff00] text-white hover:text-[#102c40] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
