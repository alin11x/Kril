import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { COPY, getPersonName } from '../i18n/translations';
import type { Language, Review } from '../types';

interface TestimonialsSectionProps {
  language: Language;
  reviews?: Review[];
}

interface TestimonialDisplayCard {
  id: string;
  name: string;
  role: string;
  city: string;
  equipmentName: string;
  quote: string;
  rating?: number;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function TestimonialsSection({
  language,
  reviews = [],
}: TestimonialsSectionProps) {
  const t = COPY[language];

  const liveTopReviews: TestimonialDisplayCard[] = reviews
    .filter((r) => r.itemRating >= 4 && r.comment.trim().length > 0)
    .slice(0, 6)
    .map((r) => ({
      id: r.id,
      name: r.authorName,
      role: language === 'darija' ? 'مكتري موثق' : language === 'en' ? 'Verified renter' : 'Locataire vérifié',
      city: r.authorCity || 'Maroc',
      equipmentName: r.equipmentTitle,
      quote: r.comment,
      rating: r.itemRating,
    }));

  const fallbackCards: TestimonialDisplayCard[] = t.testimonials.items.map(
    (item, idx) => ({
      id: `static-${idx}`,
      name: item.name,
      role: item.role,
      city: item.city,
      equipmentName: item.equipmentName,
      quote: item.quote,
    })
  );

  const combinedBase =
    liveTopReviews.length >= 6
      ? liveTopReviews
      : [
          ...liveTopReviews,
          ...fallbackCards.slice(0, Math.max(0, 6 - liveTopReviews.length)),
        ];

  const rowOne = [...combinedBase, ...combinedBase];
  const reversed = [...combinedBase].reverse();
  const rowTwo = [...reversed, ...reversed];
  const cardDir = language === 'darija' ? 'rtl' : 'ltr';

  return (
    <section className="kril-scrim border-t border-[#102c40]/10 dark:border-white/12 py-20 sm:py-24 lg:py-32 transition-colors duration-300">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 mb-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl space-y-3"
        >
          <span className="kril-mono-label inline-block px-2.5 py-1 rounded-[6px] bg-[#102c40]/10 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] font-bold">
            {t.testimonials.kicker}
          </span>
          <h2
            className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#102c40] dark:text-[#f7fafc]"
            style={{ textWrap: 'balance' }}
          >
            {t.testimonials.heading}
          </h2>
          <p className="text-sm sm:text-base text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed">
            {t.testimonials.subheading}
          </p>
        </motion.div>
      </div>

      {/* 2-Row Infinite Horizontal Marquee (LTR track geometry + RTL-aware card content) */}
      <div
        dir="ltr"
        className="kril-marquee-group space-y-5 overflow-hidden py-2"
      >
        <div className="kril-marquee-track-left">
          {rowOne.map((review, idx) => {
            const name = getPersonName(review.name);
            return (
              <article
                key={`row1-${review.id}-${idx}`}
                dir={cardDir}
                className="w-[310px] sm:w-[370px] shrink-0 mx-2.5 p-6 kril-glass rounded-[24px] flex flex-col justify-between gap-5 kril-shadow-1"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520] font-mono text-xs font-bold inline-flex items-center justify-center shrink-0">
                        {getInitials(name)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#102c40] dark:text-[#f7fafc] truncate">
                          {name}
                        </div>
                        <div className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 truncate">
                          {review.role}
                        </div>
                      </div>
                    </div>
                    <span className="kril-mono-label px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#102c40] dark:text-[#a3f5e6] shrink-0">
                      {review.city}
                    </span>
                  </div>

                  <p className="text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85 leading-relaxed">
                    « {review.quote} »
                  </p>
                </div>

                <div className="pt-3 border-t border-[#102c40]/10 dark:border-white/10 flex items-center justify-between gap-2">
                  <span className="inline-block max-w-full truncate font-mono text-[11px] font-semibold px-2.5 py-1 rounded-[6px] bg-[#14907f]/12 dark:bg-[#dbff00]/15 text-[#102c40] dark:text-[#dbff00]">
                    {review.equipmentName}
                  </span>
                  {review.rating && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#102c40] dark:text-[#dbff00] shrink-0">
                      <Star className="w-3 h-3 fill-[#dbff00] text-[#102c40] dark:text-[#dbff00]" />
                      {review.rating}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="kril-marquee-track-right">
          {rowTwo.map((review, idx) => {
            const name = getPersonName(review.name);
            return (
              <article
                key={`row2-${review.id}-${idx}`}
                dir={cardDir}
                className="w-[310px] sm:w-[370px] shrink-0 mx-2.5 p-6 kril-glass rounded-[24px] flex flex-col justify-between gap-5 kril-shadow-1"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-[#14907f] text-[#f7fafc] dark:bg-[#a3f5e6] dark:text-[#071520] font-mono text-xs font-bold inline-flex items-center justify-center shrink-0">
                        {getInitials(name)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#102c40] dark:text-[#f7fafc] truncate">
                          {name}
                        </div>
                        <div className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 truncate">
                          {review.role}
                        </div>
                      </div>
                    </div>
                    <span className="kril-mono-label px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#102c40] dark:text-[#a3f5e6] shrink-0">
                      {review.city}
                    </span>
                  </div>

                  <p className="text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85 leading-relaxed">
                    « {review.quote} »
                  </p>
                </div>

                <div className="pt-3 border-t border-[#102c40]/10 dark:border-white/10 flex items-center justify-between gap-2">
                  <span className="inline-block max-w-full truncate font-mono text-[11px] font-semibold px-2.5 py-1 rounded-[6px] bg-[#14907f]/12 dark:bg-[#dbff00]/15 text-[#102c40] dark:text-[#dbff00]">
                    {review.equipmentName}
                  </span>
                  {review.rating && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#102c40] dark:text-[#dbff00] shrink-0">
                      <Star className="w-3 h-3 fill-[#dbff00] text-[#102c40] dark:text-[#dbff00]" />
                      {review.rating}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
