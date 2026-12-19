export type KrilWordmarkTone = 'on-dark' | 'on-light';
export type KrilWordmarkSize = 'sm' | 'md' | 'lg';

export interface KrilWordmarkProps {
  tone: KrilWordmarkTone;
  size?: KrilWordmarkSize;
  withTail?: boolean;
  hoverRevealTail?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<KrilWordmarkSize, string> = {
  sm: 'text-[19px]',
  md: 'text-[26px]',
  lg: 'text-[42px]',
};

export const KRIL_BRAND_TOKENS = [
  {
    token: '--color-ink',
    name: 'Ink',
    hex: '#071520',
    role: 'Deep background & dark canvas',
  },
  {
    token: '--color-navy',
    name: 'Navy',
    hex: '#102c40',
    role: 'Primary structure & light-mode ink',
  },
  {
    token: '--color-foam',
    name: 'Foam',
    hex: '#f7fafc',
    role: 'Main text on dark & light canvas',
  },
  {
    token: '--color-teal',
    name: 'Teal',
    hex: '#14907f',
    role: 'Calm radial glow & light-mode secondary accent',
  },
  {
    token: '--color-mint',
    name: 'Mint',
    hex: '#a3f5e6',
    role: 'Secondary tail text & soft underline on dark',
  },
  {
    token: '--color-volt',
    name: 'Volt',
    hex: '#dbff00',
    role: 'Signature L, terminal dot & marker block (max ~8%)',
  },
] as const;

export function KrilGlyphL({
  className = '',
  dotClassName = '',
}: {
  className?: string;
  dotClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 68 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`inline-block shrink-0 h-[0.72em] w-[0.68em] overflow-visible ${className}`}
    >
      <path
        d="M 2 1.5 C 2 0.67 2.67 0 3.5 0 H 14 C 14.83 0 15.5 0.67 15.5 1.5 V 59.5 H 51.5 C 52.33 59.5 53 60.17 53 61 V 70.5 C 53 71.33 52.33 72 51.5 72 H 3.5 C 2.67 72 2 71.33 2 70.5 Z"
        fill="currentColor"
      />
      <circle
        cx="61"
        cy="65.75"
        r="5.5"
        fill="currentColor"
        className={dotClassName}
      />
    </svg>
  );
}

export function KrilWordmark({
  tone,
  size = 'md',
  withTail = false,
  hoverRevealTail = false,
  className = '',
}: KrilWordmarkProps) {
  const isLight = tone === 'on-light';
  const showInteractiveTail = !withTail && hoverRevealTail;

  const tailContent = (
    <span
      aria-hidden="true"
      className={`font-display font-medium text-[1em] leading-none tracking-[-0.03em] select-none ${
        isLight ? 'text-navy/60' : 'text-foam/65'
      }`}
    >
      i bghiti
    </span>
  );

  return (
    <span
      dir="ltr"
      role="img"
      aria-label={withTail ? 'KriL — Kri li bghiti' : 'KriL'}
      className={`inline-flex items-baseline leading-none select-none whitespace-nowrap ${SIZE_CLASSES[size]} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`font-display font-bold tracking-[-0.03em] leading-none ${
          isLight ? 'text-navy' : 'text-foam'
        }`}
      >
        Kri
      </span>

      {isLight ? (
        <span
          aria-hidden="true"
          className="relative inline-flex items-baseline ml-[0.07em] px-[0.18em]"
        >
          <span className="absolute -inset-y-[0.1em] inset-x-0 rounded-[0.18em] bg-volt" />
          <KrilGlyphL className="relative z-10 text-navy" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex items-baseline ml-[0.03em]"
        >
          <KrilGlyphL className="text-volt" />
        </span>
      )}

      {withTail && (
        <span
          aria-hidden="true"
          className={`inline-flex items-baseline ${isLight ? 'ml-[0.12em]' : 'ml-[0.04em]'}`}
        >
          {tailContent}
        </span>
      )}

      {showInteractiveTail && (
        <span
          aria-hidden="true"
          className={`kril-brand-tail-slide ${isLight ? 'ml-[0.12em]' : 'ml-[0.04em]'}`}
        >
          {tailContent}
        </span>
      )}
    </span>
  );
}
