import { useState } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import {
  DirectionAMonogram,
  DirectionBBubblePin,
  DirectionCLigature,
  KRIL_BRAND_COLORS,
  KrilLogo,
} from './KrilLogo';

interface BrandSheetProps {
  onExit: () => void;
}

export function BrandSheet({ onExit }: BrandSheetProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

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
    <div
      dir="ltr"
      className="min-h-screen bg-[#071520] text-[#f7fafc] py-10 px-4 sm:px-8"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Top Dev Navigation Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/12">
          <div className="flex items-center gap-4">
            <KrilLogo
              key={`header-${replayKey}`}
              variant="horizontal"
              theme="dark"
              size="md"
              animated
              showArabicLockup
            />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#a3f5e6] px-2.5 py-1 rounded-[6px] bg-white/8 border border-white/12">
              Brand System · ?brand=1
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] border border-white/16 bg-white/8 hover:bg-white/14 text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#dbff00]" aria-hidden="true" />
              <span>Replay Draw Motion</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[#dbff00] text-[#102c40] text-xs font-bold hover:brightness-105 cursor-pointer transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to KriL</span>
            </button>
          </div>
        </header>

        {/* Section 1: 3 Explored Directions & Selected Rationale */}
        <section className="space-y-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#dbff00]">
              01 · Explored SVG Directions
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Logo Exploration & Chosen Identity
            </h1>
            <p className="text-sm text-[#f7fafc]/75 mt-2 max-w-3xl">
              Direction A was selected because its 45° hand-off arrows and negative-space 8-point Moroccan zellige star translate peer-to-peer exchange directly into the letter K while staying crisp at 16px, outperforming the generic map-pin silhouette (B) and horizontal-only ligature (C).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Direction A */}
            <div className="rounded-[20px] border-2 border-[#dbff00] bg-[#0b1f2e] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#dbff00]">
                  DIRECTION A · CHOSEN
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] bg-[#dbff00] text-[#102c40] font-bold">
                  Selected
                </span>
              </div>
              <div className="h-28 rounded-[14px] bg-[#071520] border border-white/10 flex items-center justify-center">
                <DirectionAMonogram
                  key={`dir-a-${replayKey}`}
                  size={64}
                  theme="dark"
                  animated
                />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold">
                  Hand-Off Exchange K
                </h2>
                <p className="text-xs text-[#f7fafc]/70 leading-relaxed">
                  Clean vertical stem + two opposing 45° exchange arrows passing an 8-point zellige star object on a 32×32 grid.
                </p>
              </div>
            </div>

            {/* Direction B */}
            <div className="rounded-[20px] border border-white/14 bg-[#0b1f2e]/70 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#f7fafc]/65">
                  DIRECTION B · EXPLORED
                </span>
              </div>
              <div className="h-28 rounded-[14px] bg-[#071520] border border-white/10 flex items-center justify-center">
                <DirectionBBubblePin size={64} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold">
                  Bubble / Map-Pin Hybrid
                </h2>
                <p className="text-xs text-[#f7fafc]/70 leading-relaxed">
                  Combines local Moroccan city discovery with chat, but reads closer to delivery/maps than peer-to-peer gear exchange.
                </p>
              </div>
            </div>

            {/* Direction C */}
            <div className="rounded-[20px] border border-white/14 bg-[#0b1f2e]/70 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#f7fafc]/65">
                  DIRECTION C · EXPLORED
                </span>
              </div>
              <div className="h-28 rounded-[14px] bg-[#071520] border border-white/10 flex items-center justify-center text-[#f7fafc]">
                <DirectionCLigature height={46} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold">
                  Custom r-i Ligature Wordmark
                </h2>
                <p className="text-xs text-[#f7fafc]/70 leading-relaxed">
                  Distinctive typographic rhythm, yet lacks a standalone square monogram legible at 16px favicons and app icons.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: All Variants on Dark & Light */}
        <section className="space-y-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#dbff00]">
              02 · Lockup Variants & Surface Polarity
            </p>
            <h2 className="font-display text-xl font-bold mt-1">
              Full Color, Bilingual Darija Lockup & Monochrome Specs
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Dark Surface Variants */}
            <div className="rounded-[20px] border border-white/14 bg-[#102c40] p-6 space-y-6">
              <div className="font-mono text-xs uppercase tracking-wider text-[#a3f5e6]">
                Full Color on Navy (#102c40)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="p-4 rounded-[14px] bg-[#071520]/60 flex items-center justify-center min-h-[104px]">
                  <KrilLogo
                    key={`h-dark-${replayKey}`}
                    variant="horizontal"
                    theme="dark"
                    size="lg"
                    animated
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-[#071520]/60 flex items-center justify-center min-h-[104px]">
                  <KrilLogo
                    variant="horizontal"
                    theme="dark"
                    size="md"
                    showArabicLockup
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-[#071520]/60 flex items-center justify-center min-h-[124px]">
                  <KrilLogo
                    variant="stacked"
                    theme="dark"
                    size="lg"
                    showTagline
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-[#071520]/60 flex items-center justify-around min-h-[124px]">
                  <KrilLogo variant="mark" theme="mono" monoTone="white" size="lg" />
                  <KrilLogo variant="mark" theme="mono" monoTone="volt" size="lg" />
                </div>
              </div>
            </div>

            {/* Light Surface Variants */}
            <div className="rounded-[20px] border border-[#102c40]/15 bg-[#f7fafc] text-[#102c40] p-6 space-y-6">
              <div className="font-mono text-xs uppercase tracking-wider text-[#14907f] font-bold">
                Full Color & Mono Navy on Foam (#f7fafc)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="p-4 rounded-[14px] bg-white border border-[#102c40]/10 flex items-center justify-center min-h-[104px]">
                  <KrilLogo
                    key={`h-light-${replayKey}`}
                    variant="horizontal"
                    theme="light"
                    size="lg"
                    animated
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-white border border-[#102c40]/10 flex items-center justify-center min-h-[104px]">
                  <KrilLogo
                    variant="horizontal"
                    theme="light"
                    size="md"
                    showArabicLockup
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-white border border-[#102c40]/10 flex items-center justify-center min-h-[124px]">
                  <KrilLogo
                    variant="stacked"
                    theme="light"
                    size="lg"
                    showTagline
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-white border border-[#102c40]/10 flex items-center justify-around min-h-[124px]">
                  <KrilLogo variant="mark" theme="mono" monoTone="navy" size="lg" />
                  <KrilLogo variant="horizontal" theme="mono" monoTone="navy" size="sm" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Minimum Pixel Sizes & Clear-Space Rules */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Optical Size Ladder */}
          <div className="lg:col-span-7 rounded-[20px] border border-white/14 bg-[#0b1f2e] p-6 space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#dbff00]">
                03 · Optical Scale Legibility
              </p>
              <h2 className="font-display text-xl font-bold mt-1">
                16px Favicon to 512px App Icon
              </h2>
            </div>

            <div className="flex flex-wrap items-end gap-6 pt-2">
              {[
                { px: 16, label: '16px · Tab Favicon' },
                { px: 32, label: '32px · Header / PNG' },
                { px: 64, label: '64px · Drawer / Auth' },
                { px: 128, label: '128px · Splash / App (512px source)' },
              ].map((step) => (
                <div key={step.px} className="flex flex-col items-center gap-3">
                  <div className="p-3 rounded-[14px] bg-[#071520] border border-white/12 flex items-center justify-center">
                    <KrilLogo variant="mark" theme="dark" size={step.px} />
                  </div>
                  <span className="font-mono text-[11px] text-[#f7fafc]/75">
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Clear Space Grid */}
          <div className="lg:col-span-5 rounded-[20px] border border-white/14 bg-[#0b1f2e] p-6 space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#dbff00]">
                04 · Clear-Space Grid
              </p>
              <h2 className="font-display text-xl font-bold mt-1">
                Minimum Exclusion Zone = 1× Stem Width
              </h2>
            </div>

            <div className="flex items-center justify-center py-4">
              <div className="relative p-7 border border-dashed border-[#a3f5e6]/55 bg-[#071520] rounded-[12px]">
                <span className="absolute top-1.5 start-1/2 -translate-x-1/2 font-mono text-[10px] text-[#a3f5e6]">
                  x
                </span>
                <span className="absolute bottom-1.5 start-1/2 -translate-x-1/2 font-mono text-[10px] text-[#a3f5e6]">
                  x
                </span>
                <span className="absolute start-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#a3f5e6]">
                  x
                </span>
                <span className="absolute end-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#a3f5e6]">
                  x
                </span>
                <div className="border border-[#dbff00]/45 p-2">
                  <KrilLogo variant="horizontal" theme="dark" size="lg" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Brand Palette Swatches */}
        <section className="space-y-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#dbff00]">
              05 · Color Tokens & WCAG Contrast
            </p>
            <h2 className="font-display text-xl font-bold mt-1">
              Click any swatch to copy hex
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {KRIL_BRAND_COLORS.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => handleCopyHex(swatch.hex)}
                className="text-start rounded-[16px] border border-white/14 bg-[#0b1f2e] overflow-hidden hover:border-[#dbff00]/65 transition-colors cursor-pointer"
              >
                <div
                  className="h-20 w-full border-b border-white/10"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold">
                      {swatch.name}
                    </span>
                    <span className="font-mono text-xs text-[#dbff00] inline-flex items-center gap-1">
                      {copiedHex === swatch.hex ? (
                        <>
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        swatch.hex
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#f7fafc]/70">{swatch.role}</p>
                  <p className="font-mono text-[10px] text-[#a3f5e6]">
                    {swatch.contrastNote}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
