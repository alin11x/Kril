import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Flag, X } from 'lucide-react';
import { COPY, getEquipmentTitle } from '../i18n/translations';
import type { EquipmentItem, Language } from '../types';

interface ReportListingModalProps {
  item: EquipmentItem | null;
  language: Language;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (
    item: EquipmentItem,
    reason: string,
    details: string
  ) => Promise<void>;
}

export function ReportListingModal({
  item,
  language,
  submitting,
  onClose,
  onSubmit,
}: ReportListingModalProps) {
  const t = COPY[language];
  const [reason, setReason] = useState<string>(t.modal.reportReasons[0] ?? '');
  const [details, setDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setReason(t.modal.reportReasons[0] ?? '');
    setDetails('');
    setErrorMsg(null);
  }, [item, t.modal.reportReasons]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, submitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    if (!reason.trim()) {
      setErrorMsg(t.modal.reportReasonLabel);
      return;
    }
    setErrorMsg(null);
    try {
      await onSubmit(item, reason, details.trim());
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.errors.genericAuth);
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="report-listing-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#071520]/70 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-listing-title"
          onClick={() => {
            if (!submitting) onClose();
          }}
        >
          <motion.div
            key="report-listing-card"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            className="w-full max-w-md bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/15 rounded-[24px] kril-shadow-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] flex items-center justify-between gap-3 border-b border-white/12">
              <div className="flex items-center gap-2 min-w-0">
                <Flag className="w-4 h-4 text-[#dbff00] shrink-0" aria-hidden="true" />
                <h2
                  id="report-listing-title"
                  className="font-display text-base font-bold truncate"
                >
                  {t.modal.reportModalTitle}
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label={t.modal.close}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="text-xs font-semibold text-[#102c40]/80 dark:text-[#f7fafc]/80 bg-[#f7fafc] dark:bg-[#071520]/80 px-3 py-2 rounded-[10px] border border-[#102c40]/10 dark:border-white/10 truncate">
                {getEquipmentTitle(item)}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[12px] px-3 py-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.modal.reportReasonLabel}
                </span>
                <div className="space-y-1.5">
                  {t.modal.reportReasons.map((option) => (
                    <label
                      key={option}
                      className={`flex items-start gap-2.5 p-2.5 rounded-[12px] border text-xs cursor-pointer transition-colors ${
                        reason === option
                          ? 'border-[#14907f] dark:border-[#dbff00] bg-[#dbff00]/15 dark:bg-[#dbff00]/10 font-bold text-[#102c40] dark:text-[#f7fafc]'
                          : 'border-[#102c40]/12 dark:border-white/12 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40]/80 dark:text-[#f7fafc]/80'
                      }`}
                    >
                      <input
                        type="radio"
                        name="kril-report-reason"
                        checked={reason === option}
                        onChange={() => setReason(option)}
                        className="mt-0.5 accent-[#14907f] dark:accent-[#dbff00]"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-details"
                  className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                >
                  {t.modal.reportDetailsLabel}
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={t.modal.reportDetailsPlaceholder}
                  className="w-full px-3 py-2 text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="px-4 py-2 min-h-[40px] rounded-[12px] text-xs font-bold border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                >
                  {t.account.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="kril-btn-primary px-5 py-2 min-h-[40px] text-xs cursor-pointer disabled:opacity-60"
                >
                  {submitting ? t.auth.submitting : t.modal.reportSubmitBtn}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
