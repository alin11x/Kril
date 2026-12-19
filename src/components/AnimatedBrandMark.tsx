import type { Language } from '../types';
import { KrilWordmark, type KrilWordmarkTone } from './brand/KrilWordmark';

interface AnimatedBrandMarkProps {
  onClick: () => void;
  tone?: 'adaptive' | 'dark' | KrilWordmarkTone;
  language?: Language;
}

export function AnimatedBrandMark({
  onClick,
  tone = 'adaptive',
}: AnimatedBrandMarkProps) {
  const resolvedTone: KrilWordmarkTone | 'adaptive' =
    tone === 'dark' || tone === 'on-dark'
      ? 'on-dark'
      : tone === 'on-light'
        ? 'on-light'
        : 'adaptive';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="KriL — Retour à l'accueil"
      className="group relative inline-flex items-center py-1 px-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt rounded-[14px]"
    >
      {resolvedTone === 'adaptive' ? (
        <>
          <KrilWordmark
            tone="on-light"
            size="md"
            hoverRevealTail
            className="dark:hidden"
          />
          <KrilWordmark
            tone="on-dark"
            size="md"
            hoverRevealTail
            className="hidden dark:inline-flex"
          />
        </>
      ) : (
        <KrilWordmark tone={resolvedTone} size="md" hoverRevealTail />
      )}
    </button>
  );
}
