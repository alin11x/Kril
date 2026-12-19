import { useState } from 'react';
import {
  Camera,
  Compass,
  Cpu,
  Lightbulb,
  Wrench,
} from 'lucide-react';
import type { CategoryId, IllustrationKey } from '../types';

interface EquipmentVisualProps {
  title: string;
  category: CategoryId;
  categoryLabel?: string;
  imageUrl?: string;
  illustrationKey?: IllustrationKey;
  aspectClassName?: string;
  className?: string;
}

function CategoryFallbackIcon({ category }: { category: CategoryId }) {
  switch (category) {
    case 'Photography equipment':
      return <Camera className="w-8 h-8 text-[#102c40]/60 dark:text-[#f7fafc]/70" />;
    case 'DIY and construction tools':
      return <Wrench className="w-8 h-8 text-[#102c40]/60 dark:text-[#f7fafc]/70" />;
    case 'Electronics':
      return <Cpu className="w-8 h-8 text-[#102c40]/60 dark:text-[#f7fafc]/70" />;
    case 'Camping equipment':
      return <Compass className="w-8 h-8 text-[#102c40]/60 dark:text-[#f7fafc]/70" />;
    case 'Event equipment':
      return <Lightbulb className="w-8 h-8 text-[#102c40]/60 dark:text-[#f7fafc]/70" />;
  }
}

function TechnicalIllustration({
  illustrationKey,
  category,
  categoryLabel,
}: {
  illustrationKey?: IllustrationKey;
  category: CategoryId;
  categoryLabel?: string;
}) {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#f7fafc] via-[#f0f5f9] to-[#e4edf4] dark:from-[#0b1f2e] dark:via-[#102c40] dark:to-[#081723] flex items-center justify-center overflow-hidden transition-colors duration-200">
      <div
        className="absolute inset-0 opacity-35 dark:opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgb(16 44 64 / 0.22) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#102c40]/8 dark:from-[#dbff00]/6 to-transparent" />

      {illustrationKey === 'gimbal' && (
        <svg
          viewBox="0 0 240 180"
          className="relative z-10 w-4/5 h-4/5 text-[#102c40] dark:text-[#e2edf5] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="122" cy="158" rx="64" ry="8" className="fill-[#102c40]/12 dark:fill-black/30" />
          <path
            d="M120 144V98M120 144L92 158M120 144L148 158"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="112" y="82" width="16" height="36" rx="4" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <path
            d="M90 82V58C90 48 98 42 108 42H144"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="104" y="48" width="44" height="30" rx="5" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <circle cx="130" cy="63" r="10" fill="#dbff00" fillOpacity="0.35" stroke="#dbff00" strokeWidth="2.5" />
          <circle cx="130" cy="63" r="4" fill="#dbff00" />
          <rect x="164" y="54" width="22" height="30" rx="4" className="fill-[#f7fafc] dark:fill-[#0b1f2e]" stroke="currentColor" strokeWidth="2.5" />
          <rect x="170" y="60" width="10" height="8" rx="1.5" className="fill-[#102c40] dark:fill-[#dbff00]" />
        </svg>
      )}
      {illustrationKey === 'laser' && (
        <svg
          viewBox="0 0 240 180"
          className="relative z-10 w-4/5 h-4/5 text-[#102c40] dark:text-[#e2edf5] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="120" cy="160" rx="58" ry="7" className="fill-[#102c40]/12 dark:fill-black/30" />
          <path
            d="M120 108L88 158M120 108L152 158M120 108V160"
            stroke="currentColor"
            strokeOpacity="0.7"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="92" y="50" width="56" height="58" rx="8" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <rect x="100" y="58" width="40" height="18" rx="3" fill="#1a3e57" stroke="#dbff00" strokeOpacity="0.65" strokeWidth="1.5" />
          <circle cx="120" cy="90" r="8" fill="#dbff00" />
          <path
            d="M30 90H92M148 90H210M120 20V50M120 108V134"
            stroke="#dbff00"
            strokeOpacity="0.8"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <circle cx="120" cy="90" r="3.5" fill="#102c40" />
        </svg>
      )}
      {illustrationKey === 'drone' && (
        <svg
          viewBox="0 0 240 180"
          className="relative z-10 w-4/5 h-4/5 text-[#102c40] dark:text-[#e2edf5] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="120" cy="152" rx="54" ry="7" className="fill-[#102c40]/12 dark:fill-black/30" />
          <path
            d="M66 56L104 84M174 56L136 84M66 122L104 96M174 122L136 96"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <ellipse cx="66" cy="56" rx="28" ry="6" fill="#dbff00" fillOpacity="0.55" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="174" cy="56" rx="28" ry="6" fill="#dbff00" fillOpacity="0.55" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="66" cy="122" rx="28" ry="6" className="fill-[#102c40]/15 dark:fill-white/15" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="174" cy="122" rx="28" ry="6" className="fill-[#102c40]/15 dark:fill-white/15" stroke="currentColor" strokeWidth="2" />
          <rect x="98" y="72" width="44" height="36" rx="10" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <circle cx="120" cy="98" r="8" fill="#1a3e57" stroke="#dbff00" strokeWidth="2" />
          <circle cx="120" cy="98" r="3" fill="#dbff00" />
        </svg>
      )}
      {illustrationKey === 'bivouac' && (
        <svg
          viewBox="0 0 240 180"
          className="relative z-10 w-4/5 h-4/5 text-[#102c40] dark:text-[#e2edf5] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="120" cy="148" rx="84" ry="8" className="fill-[#102c40]/12 dark:fill-black/30" />
          <rect x="38" y="106" width="118" height="34" rx="17" fill="#dbff00" fillOpacity="0.45" stroke="currentColor" strokeWidth="2.5" />
          <path d="M52 106V140M72 106V140M92 106V140M112 106V140" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
          <rect x="44" y="64" width="106" height="32" rx="14" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <path d="M62 64V96M132 64V96" stroke="#dbff00" strokeOpacity="0.7" strokeWidth="2" />
          <rect x="172" y="96" width="32" height="42" rx="4" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <path d="M174 96H202M180 86L188 76L196 86" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M188 72C191 66 186 60 188 54" stroke="#dbff00" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
      {illustrationKey === 'lighting' && (
        <svg
          viewBox="0 0 240 180"
          className="relative z-10 w-4/5 h-4/5 text-[#102c40] dark:text-[#e2edf5] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="120" cy="158" rx="68" ry="7" className="fill-[#102c40]/12 dark:fill-black/30" />
          <path d="M44 54H196" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <path d="M120 54V152M120 124L96 156M120 124L144 156" stroke="currentColor" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
          <rect x="54" y="62" width="24" height="28" rx="4" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <rect x="108" y="62" width="24" height="28" rx="4" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <rect x="162" y="62" width="24" height="28" rx="4" className="fill-[#102c40] dark:fill-[#1d4b6e]" />
          <path d="M58 90L42 142H90L74 90H58Z" fill="#dbff00" fillOpacity="0.4" />
          <path d="M112 90L96 142H144L128 90H112Z" className="fill-[#102c40]/15 dark:fill-white/15" />
          <path d="M166 90L150 142H198L182 90H166Z" fill="#dbff00" fillOpacity="0.4" />
          <circle cx="66" cy="76" r="5" fill="#dbff00" />
          <circle cx="120" cy="76" r="5" fill="#f7fafc" />
          <circle cx="174" cy="76" r="5" fill="#dbff00" />
        </svg>
      )}
      {!illustrationKey && (
        <div className="relative z-10 flex flex-col items-center gap-2 text-[#102c40]/70 dark:text-[#f7fafc]/75">
          <CategoryFallbackIcon category={category} />
          <span className="text-xs font-medium px-3 text-center">
            {categoryLabel ?? category}
          </span>
        </div>
      )}
    </div>
  );
}

export function EquipmentVisual({
  title,
  category,
  categoryLabel,
  imageUrl,
  illustrationKey,
  aspectClassName = 'aspect-[4/5]',
  className = '',
}: EquipmentVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative ${aspectClassName} w-full overflow-hidden bg-[#f7fafc] dark:bg-[#0b1f2e] ${className}`}
    >
      {imageUrl && !imgFailed ? (
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />
      ) : (
        <TechnicalIllustration
          illustrationKey={illustrationKey}
          category={category}
          categoryLabel={categoryLabel}
        />
      )}
    </div>
  );
}
