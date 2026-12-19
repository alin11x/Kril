import { useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import type { Language } from '../types';
import { ZelligePattern } from './ZelligePattern';

interface Hero3DShowcaseProps {
  language: Language;
  tagline: string;
  arabicTagline: string;
}

export function Hero3DShowcase({
  language,
  tagline,
  arabicTagline,
}: Hero3DShowcaseProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 180, damping: 22, mass: 0.6 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const floatCardX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const floatCardY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);
  const glareX = useTransform(smoothX, [-0.5, 0.5], ['15%', '85%']);
  const glareY = useTransform(smoothY, [-0.5, 0.5], ['15%', '85%']);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      className="relative h-80 sm:h-96 lg:h-full min-h-[340px]"
      style={{ perspective: 1200 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, rotateX: 4 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.64, ease: [0.16, 1, 0.3, 1] }}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full"
      >
        {/* Architectural Zellige Backplane */}
        <div
          aria-hidden="true"
          style={{ transform: 'translateZ(-24px)' }}
          className="hidden sm:block absolute inset-2 translate-x-3 translate-y-3 rounded-[28px] border border-[#14907f]/35 dark:border-[#dbff00]/30 bg-[#05302e]/65 overflow-hidden"
        >
          <ZelligePattern
            opacityClassName="opacity-[0.06]"
            className="text-[#a3f5e6]"
          />
        </div>

        {/* Primary Photography Stage */}
        <div
          style={{ transform: 'translateZ(0px)' }}
          className="relative w-full h-full rounded-[24px] overflow-hidden border border-white/18 bg-[#071520] kril-shadow-3"
        >
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_kril_gear_1797086770258.webp"
              alt="Matériel disponible sur KriL : caméra, perceuse sans fil, lanterne de camping et enceinte portable"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#102c40]">
              <span className="font-display text-2xl font-bold text-[#dbff00]">
                {tagline}
              </span>
              <span className="text-sm text-[#f7fafc]/80 mt-1">
                Casablanca · Rabat · Tanger · Marrakech
              </span>
            </div>
          )}

          {/* Subtle Dynamic Specular Sheen */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35 mix-blend-screen"
            style={{
              background: useTransform(
                [glareX, glareY],
                ([gx, gy]) =>
                  `radial-gradient(circle 240px at ${gx} ${gy}, rgba(163, 245, 230, 0.28), transparent 70%)`
              ),
            }}
          />

          {/* Contrast Scrim */}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#071520]/95 via-[#071520]/55 to-transparent" />
        </div>

        {/* Floating Foreground Glass Capsule */}
        <motion.div
          style={{
            transform: 'translateZ(34px)',
            x: floatCardX,
            y: floatCardY,
          }}
          className="absolute start-4 end-4 bottom-4 rounded-[18px] bg-[#071520]/82 backdrop-blur-md border border-white/18 p-3.5 sm:p-4 flex items-center justify-between gap-3 kril-shadow-2"
        >
          <div className="min-w-0">
            <div className="kril-mono-label text-[#dbff00] truncate">
              {tagline} · {arabicTagline}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[#f7fafc] truncate mt-1">
              {language === 'darija'
                ? 'كراء الماتريال فالمغرب بالدرهم (MAD)'
                : language === 'en' ? 'Verified rentals in Morocco · Deposit in MAD' : 'Location vérifiée au Maroc · Caution en MAD'}
            </div>
          </div>

          <div className="shrink-0 px-2.5 py-1.5 rounded-[6px] bg-[#dbff00] text-[#102c40] font-mono text-xs font-bold tabular-nums">
            MAD
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
