import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { Booking, EquipmentItem, Language, Review } from '../types';

interface ReviewModalProps {
  booking: Booking | null;
  existingReview?: Review | null;
  equipment: EquipmentItem[];
  language: Language;
  onClose: () => void;
  onSubmitReview: (params: {
    booking: Booking;
    equipmentId: string;
    equipmentTitle: string;
    ownerId: string;
    ownerName: string;
    itemRating: number;
    ownerRating: number;
    comment: string;
  }) => Promise<void>;
  onUpdateReview?: (
    reviewId: string,
    patch: {
      equipmentId: string;
      itemRating: number;
      ownerRating: number;
      comment: string;
    }
  ) => Promise<void>;
}

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (rating: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
        {label}
      </div>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => onChange(score)}
            aria-label={`${label}: ${score}/5`}
            className="p-1 rounded-[8px] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
          >
            <Star
              className={`w-6 h-6 transition-colors ${
                score <= value
                  ? 'fill-[#dbff00] text-[#102c40] dark:text-[#dbff00]'
                  : 'text-[#102c40]/25 dark:text-white/25'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ReviewModal({
  booking,
  existingReview,
  equipment,
  language,
  onClose,
  onSubmitReview,
  onUpdateReview,
}: ReviewModalProps) {
  const t = COPY[language];
  const [itemRating, setItemRating] = useState(5);
  const [ownerRating, setOwnerRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(existingReview);

  useEffect(() => {
    setItemRating(existingReview?.itemRating ?? 5);
    setOwnerRating(existingReview?.ownerRating ?? 5);
    setComment(existingReview?.comment ?? '');
    setErrorMsg(null);
  }, [booking?.id, existingReview]);

  if (!booking) return null;

  const firstLine = booking.items[0];
  const matchedItem = equipment.find((e) => e.id === firstLine?.equipmentId);
  const equipmentId = existingReview?.equipmentId ?? firstLine?.equipmentId ?? '';
  const equipmentTitle =
    existingReview?.equipmentTitle ??
    matchedItem?.title ??
    firstLine?.title ??
    booking.id;
  const ownerId =
    existingReview?.ownerId ??
    matchedItem?.ownerId ??
    booking.ownerIds?.[0] ??
    'kril-owner';
  const ownerName =
    existingReview?.ownerName ?? matchedItem?.ownerName ?? 'Propriétaire KriL';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      setErrorMsg(t.reviews.errorMinComment);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (existingReview && onUpdateReview) {
        await onUpdateReview(existingReview.id, {
          equipmentId,
          itemRating,
          ownerRating,
          comment: comment.trim(),
        });
      } else {
        await onSubmitReview({
          booking,
          equipmentId,
          equipmentTitle,
          ownerId,
          ownerName,
          itemRating,
          ownerRating,
          comment: comment.trim(),
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.auth.errors.genericAuth
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071520]/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 rounded-[24px] kril-shadow-3 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] flex items-center justify-between gap-3">
          <div>
            <h2
              id="review-modal-title"
              className="font-display text-base font-bold text-[#f7fafc]"
            >
              {isEditing ? t.reviews.editModalTitle : t.reviews.modalTitle}
            </h2>
            <p className="text-xs text-[#dbff00] font-mono mt-0.5 truncate max-w-[260px]">
              {equipmentTitle}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={t.modal.close}
            className="w-8 h-8 rounded-[10px] text-[#f7fafc]/80 hover:bg-[#dbff00] hover:text-[#102c40] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {isEditing && (
            <div className="p-2.5 rounded-[12px] bg-[#14907f]/10 dark:bg-[#dbff00]/10 text-[11px] font-medium text-[#14907f] dark:text-[#dbff00]">
              {t.reviews.editWindowNotice}
            </div>
          )}

          <StarPicker
            label={t.reviews.itemRatingLabel}
            value={itemRating}
            onChange={setItemRating}
          />
          <StarPicker
            label={`${t.reviews.ownerRatingLabel} (${ownerName})`}
            value={ownerRating}
            onChange={setOwnerRating}
          />

          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
            >
              {t.reviews.commentLabel}
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.reviews.commentPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-700 dark:text-rose-300">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="kril-btn-primary w-full py-3 px-4 min-h-[44px] text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? t.reviews.submittingBtn
              : isEditing
                ? t.reviews.saveEditBtn
                : t.reviews.submitBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
