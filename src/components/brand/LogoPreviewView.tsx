import { useState } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import { BrandIntroDock } from '../BrandIntroDock';
import {
  KRIL_BRAND_TOKENS,
  KrilWordmark,
  type KrilWordmarkSize,
} from './KrilWordmark';

interface LogoPreviewViewProps {
  onExit: () => void;
}

const SIZES: readonly KrilWordmarkSize[] = ['sm', 'md', 'lg'];
const FAVICON_SIZES = [16, 32, 64] as const;

export function LogoPreviewView({ onExit }: LogoPreviewViewProps) {
  const [replayKey, setReplayKey] = useState(1);
  const [playingIntro, setPlayingIntro] = useState(true);
  const [dockedInFrame, setDockedInFrame] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleReplay = () => {
    setDockedInFrame(false);
    setPlayingIntro(true);
    setReplayKey((prev) => prev + 1);
  };

  const handleCopyHex = (hex: string) => {
    setCopiedHex(hex);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(hex);
    }
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1500);
  };

  return (
    <div dir="ltr" className="min-h-screen bg-ink text-foam py-10 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-foam/12">
          <div className="flex items-center gap-4">
            <KrilWordmark tone="on-dark" size="md" />
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-mint px-2.5 py-1 rounded-[6px] bg-navy border border-mint/20">
              DEV · ?logo=1
            </span>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-volt text-navy text-xs font-bold hover:brightness-105 cursor-pointer transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retour à KriL</span>
          </button>
        </header>

        {/* 1. Framed Intro Animation + Rejouer */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mint/80">
                01 · Intro Choregraphy
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-foam mt-1">
                “Kri Li bghiti” → “KriL”
              </h1>
            </div>

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-navy border border-mint/25 hover:border-volt text-xs font-bold text-foam cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-volt" aria-hidden="true" />
              <span>Rejouer</span>
            </button>
          </div>

          {/* transform-gpu creates a fixed-position containing block so BrandIntroDock stays framed */}
          <div className="relative h-[430px] w-full overflow-hidden rounded-[24px] border border-foam/15 bg-navy transform-gpu">
            {/* Simulated header bar inside the framed box */}
            <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-foam/10 bg-ink/55 backdrop-blur-md">
              <div
                id="kril-logo-preview-target"
                className={`inline-flex items-center transition-opacity duration-200 ${
                  dockedInFrame ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <KrilWordmark tone="on-dark" size="md" />
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-mint/70">
                Header Dock Target
              </span>
            </div>

            {/* Frame body preview after intro completes */}
            <div className="flex h-[calc(100%-65px)] flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="font-display text-xl font-bold text-foam/85">
                Intro terminée — logo ancré dans l’en-tête
              </p>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-mint/65">
                Cliquez sur « Rejouer » pour relancer la séquence
              </p>
            </div>

            {playingIntro && (
              <BrandIntroDock
                key={replayKey}
                language="fr"
                targetId="kril-logo-preview-target"
                onDockStart={() => setDockedInFrame(true)}
                onComplete={() => setPlayingIntro(false)}
              />
            )}
          </div>
        </section>

        {/* 2. Static Wordmark Sizes on Dark & Light */}
        <section className="space-y-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mint/80">
              02 · Static Wordmark (sm / md / lg)
            </p>
            <h2 className="font-display text-xl font-bold text-foam mt-1">
              On-Dark & On-Light Tones
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* on-dark */}
            <div className="rounded-[20px] border border-foam/12 bg-navy p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-mint">
                  tone=&quot;on-dark&quot;
                </span>
                <span className="font-mono text-[11px] text-foam/65">
                  #f7fafc + #dbff00 on #102c40
                </span>
              </div>
              <div className="space-y-4">
                {SIZES.map((sz) => (
                  <div
                    key={`dark-${sz}`}
                    className="flex items-center justify-between rounded-[14px] bg-ink/60 px-5 py-4 border border-foam/8"
                  >
                    <span className="font-mono text-xs uppercase text-mint/75">
                      {sz}
                    </span>
                    <KrilWordmark tone="on-dark" size={sz} />
                  </div>
                ))}
              </div>
            </div>

            {/* on-light */}
            <div className="rounded-[20px] border border-navy/15 bg-foam text-navy p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-teal font-bold">
                  tone=&quot;on-light&quot;
                </span>
                <span className="font-mono text-[11px] text-navy/65">
                  #102c40 + #102c40 on #dbff00 block
                </span>
              </div>
              <div className="space-y-4">
                {SIZES.map((sz) => (
                  <div
                    key={`light-${sz}`}
                    className="flex items-center justify-between rounded-[14px] bg-white px-5 py-4 border border-navy/10"
                  >
                    <span className="font-mono text-xs uppercase text-navy/65">
                      {sz}
                    </span>
                    <KrilWordmark tone="on-light" size={sz} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Frozen Hover State (withTail) */}
        <section className="space-y-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mint/80">
              03 · Frozen Hover State (withTail)
            </p>
            <h2 className="font-display text-xl font-bold text-foam mt-1">
              Heavy Grotesk + Instrument Serif Italic
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-[20px] border border-foam/12 bg-ink p-8 flex flex-col gap-4 items-start justify-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-mint/70">
                Frozen Hover · On Dark
              </span>
              <KrilWordmark tone="on-dark" size="lg" withTail />
            </div>

            <div className="rounded-[20px] border border-navy/15 bg-foam text-navy p-8 flex flex-col gap-4 items-start justify-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-teal font-bold">
                Frozen Hover · On Light
              </span>
              <KrilWordmark tone="on-light" size="lg" withTail />
            </div>
          </div>
        </section>

        {/* 4. Favicon at 16 / 32 / 64 px + Color Tokens */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Favicon scale test */}
          <div className="lg:col-span-5 rounded-[20px] border border-foam/12 bg-navy p-6 space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mint/80">
                04 · Favicon (Extended L + Volt Dot)
              </p>
              <h2 className="font-display text-lg font-bold text-foam mt-1">
                16 px · 32 px · 64 px
              </h2>
            </div>

            <div className="flex flex-wrap items-end gap-6 rounded-[14px] bg-ink/70 p-6 border border-foam/10">
              {FAVICON_SIZES.map((px) => (
                <div key={px} className="flex flex-col items-center gap-2">
                  <img
                    src="/favicon.svg"
                    alt={`KriL favicon ${px}px`}
                    width={px}
                    height={px}
                    className="block"
                  />
                  <span className="font-mono text-[11px] text-mint/80">
                    {px}px
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-6 rounded-[14px] bg-foam p-6 border border-navy/10">
              {FAVICON_SIZES.map((px) => (
                <div key={`light-${px}`} className="flex flex-col items-center gap-2">
                  <img
                    src="/favicon.svg"
                    alt={`KriL favicon ${px}px on light`}
                    width={px}
                    height={px}
                    className="block"
                  />
                  <span className="font-mono text-[11px] text-navy/75">
                    {px}px
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Color Tokens */}
          <div className="lg:col-span-7 rounded-[20px] border border-foam/12 bg-navy p-6 space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mint/80">
                05 · Color Tokens (@theme)
              </p>
              <h2 className="font-display text-lg font-bold text-foam mt-1">
                Palette Tokens &amp; Hex Values
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {KRIL_BRAND_TOKENS.map((item) => (
                <button
                  key={item.token}
                  type="button"
                  onClick={() => handleCopyHex(item.hex)}
                  className="text-start rounded-[14px] border border-foam/12 bg-ink/55 hover:border-mint/45 p-3.5 flex items-center gap-3.5 cursor-pointer transition-colors"
                >
                  <span
                    aria-hidden="true"
                    className="h-11 w-11 shrink-0 rounded-[10px] border border-foam/20"
                    style={{ backgroundColor: item.hex }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-foam">
                        {item.name}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-mint">
                        {copiedHex === item.hex ? (
                          <>
                            <Check className="w-3 h-3 text-volt" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          item.hex
                        )}
                      </span>
                    </span>
                    <span className="block font-mono text-[11px] text-mint/70 truncate">
                      {item.token}
                    </span>
                    <span className="block text-[11px] text-foam/65 mt-0.5 truncate">
                      {item.role}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
