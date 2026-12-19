import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Printer, X } from 'lucide-react';
import {
  COPY,
  STATUS_LABELS,
  formatMad,
  getPersonName,
} from '../i18n/translations';
import { computeEndDate } from '../lib/availability';
import { getPaymentProvider } from '../lib/payment';
import type { Booking, Language } from '../types';

interface PrintableContractModalProps {
  booking: Booking | null;
  language: Language;
  ownerName?: string;
  onClose: () => void;
}

export function PrintableContractModal({
  booking,
  language,
  ownerName,
  onClose,
}: PrintableContractModalProps) {
  const t = COPY[language];

  useEffect(() => {
    if (!booking) return;

    const cleanupPrintClass = () => {
      document.body.classList.remove('kril-print-active');
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('afterprint', cleanupPrintClass);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cleanupPrintClass();
      window.removeEventListener('afterprint', cleanupPrintClass);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [booking, onClose]);

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    document.body.classList.add('kril-print-active');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('kril-print-active');
    }, 1000);
  };

  return (
    <AnimatePresence>
      {booking && (
        <motion.div
          key="printable-contract-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#071520]/70 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="printable-contract-title"
          onClick={onClose}
        >
          <motion.div
            key="printable-contract-sheet"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            className="kril-printable-sheet w-full max-w-3xl bg-white text-[#102c40] rounded-[24px] border border-[#102c40]/15 kril-shadow-3 overflow-hidden my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Non-printable Action Bar */}
            <div className="kril-no-print px-6 py-3.5 bg-[#102c40] text-[#f7fafc] flex items-center justify-between gap-3 shrink-0">
              <span className="font-mono text-xs font-bold text-[#dbff00]">
                {booking.referenceCode || booking.id}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="kril-btn-primary inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.contract.printBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.contract.closeBtn}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-[12px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Contract Document */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-xs sm:text-sm">
              {/* Brand Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-[#102c40]">
                <div>
                  <div className="font-display text-2xl font-bold tracking-[-0.03em] text-[#102c40]">
                    kril <span className="text-xs font-mono uppercase text-[#14907f]">Li 3andek ynf3 ghirek</span>
                  </div>
                  <h2
                    id="printable-contract-title"
                    className="font-display text-lg font-bold text-[#102c40] mt-1"
                  >
                    {t.contract.modalTitle}
                  </h2>
                  <p className="text-xs text-[#102c40]/70">{t.contract.subtitle}</p>
                </div>

                <div className="text-end space-y-1 font-mono text-xs">
                  <div>
                    <span className="text-[#102c40]/60">{t.contract.referenceLabel}: </span>
                    <span className="font-bold">{booking.referenceCode || booking.id}</span>
                  </div>
                  <div>
                    <span className="text-[#102c40]/60">{t.contract.issuedAtLabel}: </span>
                    <span>{booking.createdAt.slice(0, 10)}</span>
                  </div>
                  <div>
                    <span className="text-[#102c40]/60">{t.contract.statusLabel}: </span>
                    <span className="font-bold">
                      {STATUS_LABELS[booking.status][language]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Parties & Period */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f7fafc] p-4 rounded-[14px] border border-[#102c40]/12">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase text-[#102c40]/60 font-bold">
                    {t.contract.ownerLabel}
                  </div>
                  <div className="font-bold text-sm text-[#102c40]">
                    {ownerName ? getPersonName(ownerName) : 'Propriétaire KriL'}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase text-[#102c40]/60 font-bold">
                    {t.contract.renterLabel}
                  </div>
                  <div className="font-bold text-sm text-[#102c40]">
                    {getPersonName(booking.fullName)}
                  </div>
                  <div className="font-mono text-xs text-[#102c40]/75">
                    {booking.phone}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase text-[#102c40]/60 font-bold">
                    {t.contract.cityLabel}
                  </div>
                  <div className="font-semibold">{booking.city}</div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase text-[#102c40]/60 font-bold">
                    {t.contract.periodLabel}
                  </div>
                  <div className="font-mono font-semibold tabular-nums">
                    {booking.startDate} →{' '}
                    {booking.endDate ||
                      computeEndDate(booking.startDate, booking.rentalDays)}{' '}
                    ({t.cart.daysUnit(booking.rentalDays)})
                  </div>
                </div>
              </div>

              {/* Itemized Equipment Table */}
              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[#102c40]">
                  {t.contract.itemsHeading}
                </h3>
                <div className="overflow-x-auto border border-[#102c40]/15 rounded-[12px]">
                  <table className="w-full text-start border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#102c40]/6 border-b border-[#102c40]/12 text-[#102c40]/75 font-mono">
                        <th className="py-2.5 px-3 text-start">{t.contract.itemCol}</th>
                        <th className="py-2.5 px-3 text-center">{t.contract.qtyCol}</th>
                        <th className="py-2.5 px-3 text-end">{t.contract.rateCol}</th>
                        <th className="py-2.5 px-3 text-end">{t.contract.subtotalCol}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#102c40]/10">
                      {booking.items.map((line) => (
                        <tr key={line.equipmentId}>
                          <td className="py-2.5 px-3 font-semibold">{line.title}</td>
                          <td className="py-2.5 px-3 text-center font-mono">
                            {line.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums">
                            {formatMad(line.dailyPriceMad)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums">
                            {formatMad(
                              line.dailyPriceMad *
                                line.quantity *
                                booking.rentalDays
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-[#f7fafc] p-4 rounded-[14px] border border-[#102c40]/12 space-y-2 text-xs">
                {typeof booking.rawSubtotalMad === 'number' &&
                  typeof booking.discountPercent === 'number' &&
                  booking.discountPercent > 0 && (
                    <>
                      <div className="flex justify-between gap-2 text-[#102c40]/75">
                        <span>{t.contract.rawSubtotalLabel}</span>
                        <span className="font-mono tabular-nums">
                          {formatMad(booking.rawSubtotalMad)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-[#14907f] font-bold">
                        <span>{t.contract.discountLabel(booking.discountPercent)}</span>
                        <span className="font-mono tabular-nums">
                          -{formatMad(booking.discountMad ?? 0)}
                        </span>
                      </div>
                    </>
                  )}
                <div className="flex justify-between gap-2 font-bold text-sm">
                  <span>{t.contract.netRentalLabel}</span>
                  <span className="font-mono tabular-nums">
                    {formatMad(booking.rentalSubtotalMad)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-[#102c40]/80">
                  <span>{t.contract.cautionLabel}</span>
                  <span className="font-mono tabular-nums">
                    {formatMad(booking.totalCautionMad)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-[#102c40]/15 font-bold text-sm">
                  <span>{t.contract.totalLabel}</span>
                  <span className="font-mono tabular-nums">
                    {formatMad(booking.rentalSubtotalMad + booking.totalCautionMad)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-1 text-[#102c40]/75">
                  <span>{t.contract.paymentMethodLabel}</span>
                  <span className="font-semibold">
                    {(() => {
                      const prov = getPaymentProvider(booking.paymentMethod);
                      return language === 'darija'
                        ? prov.labelDarija
                        : prov.labelFr;
                    })()}
                  </span>
                </div>
              </div>

              {/* Clauses */}
              <div className="space-y-1.5 text-[11px] text-[#102c40]/80 leading-relaxed">
                <h3 className="font-display text-xs font-bold text-[#102c40]">
                  {t.contract.clausesTitle}
                </h3>
                {t.contract.clauses.map((clause) => (
                  <p key={clause}>{clause}</p>
                ))}
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-[#102c40]/15">
                <div className="space-y-8">
                  <div className="text-xs font-bold text-[#102c40]/75">
                    {t.contract.ownerSignature}
                  </div>
                  <div className="border-b border-dashed border-[#102c40]/35" />
                </div>
                <div className="space-y-8">
                  <div className="text-xs font-bold text-[#102c40]/75">
                    {t.contract.renterSignature}
                  </div>
                  <div className="border-b border-dashed border-[#102c40]/35" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
