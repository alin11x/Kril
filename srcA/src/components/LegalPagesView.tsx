import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { COPY } from '../i18n/translations';
import { clientEnv } from '../lib/env';
import type { Language } from '../types';

export type LegalPageType = 'cgu' | 'privacy' | 'legal' | 'contact';

interface LegalPagesViewProps {
  view: LegalPageType;
  language: Language;
  onBackToMarketplace: () => void;
  onSubmitContactMessage?: (input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<void>;
}

export function LegalPagesView({
  view,
  language,
  onBackToMarketplace,
  onSubmitContactMessage,
}: LegalPagesViewProps) {
  const t = COPY[language];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (view === 'contact') {
    const whatsappDigits = clientEnv.supportWhatsapp.replace(/[^0-9]/g, '');
    const handleContactSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const cleanName = name.trim();
      const cleanEmail = email.trim();
      const cleanSubject = subject.trim();
      const cleanMessage = message.trim();
      if (
        cleanName.length < 2 ||
        !cleanEmail ||
        cleanSubject.length < 2 ||
        cleanMessage.length < 5
      ) {
        setErrorMsg(t.legalPages.contact.errorMessage);
        return;
      }
      setErrorMsg(null);
      setSent(false);
      setSubmitting(true);
      try {
        if (onSubmitContactMessage) {
          await onSubmitContactMessage({
            name: cleanName,
            email: cleanEmail,
            subject: cleanSubject,
            message: cleanMessage,
          });
        }
        setSent(true);
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      } catch {
        setErrorMsg(t.legalPages.contact.errorMessage);
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-6"
      >
        <button
          type="button"
          onClick={onBackToMarketplace}
          className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t.legalPages.backBtn}</span>
        </button>

        <div className="kril-glass rounded-[24px] p-6 sm:p-8 space-y-5 kril-shadow-2">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.legalPages.contact.title}
            </h1>
            <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
              {t.legalPages.contact.subtitle}
            </p>
          </div>

          <div className="p-4 rounded-[16px] bg-[#102c40] text-[#f7fafc] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono">
              <Mail className="w-4 h-4 text-[#dbff00]" aria-hidden="true" />
              {t.footer.supportEmail}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span dir="ltr" className="font-mono text-[#dbff00]">
                +212 5 39 00 42 10 · {t.footer.supportHours}
              </span>
              {whatsappDigits && (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#dbff00] text-[#102c40] font-bold hover:opacity-90"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp Support</span>
                </a>
              )}
            </div>
          </div>

          {sent && (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 rounded-[14px] px-4 py-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.legalPages.contact.sentMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-500/40 rounded-[14px] px-4 py-3"
            >
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleContactSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                >
                  {t.legalPages.contact.nameLabel}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                >
                  {t.legalPages.contact.emailLabel}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={160}
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
              >
                {t.legalPages.contact.subjectLabel}
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={2}
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t.legalPages.contact.subjectPlaceholder}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
              >
                {t.legalPages.contact.messageLabel}
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                minLength={5}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="kril-btn-primary px-6 py-3 min-h-[44px] text-sm cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? t.legalPages.contact.submittingBtn
                : t.legalPages.contact.submitBtn}
            </button>
          </form>
        </div>
      </motion.div>
    );
  }

  const docData = t.legalPages[view];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-6"
    >
      <button
        type="button"
        onClick={onBackToMarketplace}
        className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
        <span>{t.legalPages.backBtn}</span>
      </button>

      <article className="kril-glass rounded-[24px] p-6 sm:p-9 space-y-6 kril-shadow-2">
        <div className="space-y-2 pb-4 border-b border-[#102c40]/12 dark:border-white/12">
          <div className="inline-flex items-center gap-1.5 kril-mono-label text-[#14907f] dark:text-[#dbff00] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{docData.updated}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#f7fafc]">
            {docData.title}
          </h1>
        </div>

        <div className="space-y-5">
          {docData.sections.map((sec) => (
            <section key={sec.heading} className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                {sec.heading}
              </h2>
              <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </motion.div>
  );
}
