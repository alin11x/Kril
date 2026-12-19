import { useState } from 'react';
import { ArrowLeft, Check, Copy, Moon, Sun, Type } from 'lucide-react';

interface TypographyComparisonViewProps {
  onExit: () => void;
}

interface FontCandidate {
  id: string;
  name: string;
  classification: string;
  supportedWeights: number[];
  notes: string;
  cssStack: string;
}

const FONT_CANDIDATES: readonly FontCandidate[] = [
  {
    id: 'noto-kufi',
    name: 'Noto Kufi Arabic',
    classification: 'Geometric Kufi · Default',
    supportedWeights: [600, 700, 800, 900],
    notes: 'Wide architectural proportions, full 600–900 range, balanced with Clash Display.',
    cssStack:
      '"Noto Kufi Arabic", "IBM Plex Sans Arabic", "Noto Sans Arabic", system-ui, sans-serif',
  },
  {
    id: 'alexandria',
    name: 'Alexandria',
    classification: 'Contemporary Editorial',
    supportedWeights: [600, 700, 800, 900],
    notes: 'Sharp terminals and tight vertical rhythm across 600–900.',
    cssStack:
      '"Alexandria", "Noto Kufi Arabic", "Noto Sans Arabic", system-ui, sans-serif',
  },
  {
    id: 'readex-pro',
    name: 'Readex Pro',
    classification: 'Modern Neo-Grotesque',
    supportedWeights: [600, 700],
    notes: 'Friendly open counters; supports up to weight 700.',
    cssStack:
      '"Readex Pro", "Noto Kufi Arabic", "Noto Sans Arabic", system-ui, sans-serif',
  },
  {
    id: 'ibm-plex',
    name: 'IBM Plex Sans Arabic',
    classification: 'Precision Technical Sans',
    supportedWeights: [600, 700],
    notes: 'Crisp engineered geometry; pairs smoothly with JetBrains Mono.',
    cssStack:
      '"IBM Plex Sans Arabic", "Noto Kufi Arabic", "Noto Sans Arabic", system-ui, sans-serif',
  },
  {
    id: 'amiri',
    name: 'Amiri',
    classification: 'High-Contrast Editorial Naskh',
    supportedWeights: [700],
    notes: 'Classic calligraphic authority; bold weight 700.',
    cssStack:
      '"Amiri", "Noto Kufi Arabic", "Noto Sans Arabic", system-ui, sans-serif',
  },
];

const SAMPLE_HEADINGS = {
  heroLine1: 'أحسن ماتريال فالمغرب،',
  heroAccent: 'كريه!',
  sectionTitle: 'الماتريال اللي خاصك، بلا ما تشري.',
  cardTitle: 'Sony A7 IV + عدسة 24-70mm للتصوير الاحترافي',
};

function resolveNearestWeight(requested: number, supported: number[]): number {
  return supported.reduce((closest, curr) =>
    Math.abs(curr - requested) < Math.abs(closest - requested) ? curr : closest
  );
}

export default function TypographyComparisonView({
  onExit,
}: TypographyComparisonViewProps) {
  const [weights, setWeights] = useState<Record<string, number>>({
    'noto-kufi': 700,
    alexandria: 700,
    'readex-pro': 700,
    'ibm-plex': 700,
    amiri: 700,
  });
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const selectedCandidate =
    FONT_CANDIDATES.find((c) => c.id === selectedCandidateId) ?? null;

  const snippetText = selectedCandidate
    ? `@theme {\n  --font-display-ar: ${selectedCandidate.cssStack};\n}`
    : '';

  const handleCopySnippet = async () => {
    if (!snippetText || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(snippetText);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#f7fafc] text-[#102c40] dark:bg-[#071520] dark:text-[#f7fafc] py-8 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1360px] mx-auto space-y-8">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#102c40]/12 dark:border-white/14">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[6px] bg-[#102c40] text-[#dbff00] font-mono text-[11px] font-bold uppercase tracking-wider">
              <Type className="w-3.5 h-3.5" aria-hidden="true" />
              <span>DEV ONLY · ?typography=1</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              KriL Arabic Editorial Heading Lab
            </h1>
            <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
              Side-by-side comparison across the 5 Google Fonts Arabic display
              candidates in Light &amp; Dark modes. Zero faux bold,{' '}
              <code className="font-mono text-xs">letter-spacing: 0</code>,{' '}
              <code className="font-mono text-xs">&quot;liga&quot; 1, &quot;calt&quot; 1</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] bg-[#102c40] text-[#f7fafc] dark:bg-white/10 dark:text-[#f7fafc] text-xs font-bold hover:opacity-90 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to KriL</span>
          </button>
        </header>

        {/* Generated CSS Token Snippet Drawer (display-only, never edits files) */}
        {selectedCandidate && (
          <section
            aria-live="polite"
            className="rounded-[20px] bg-[#102c40] text-[#f7fafc] p-5 sm:p-6 border border-[#dbff00]/50 space-y-3 kril-shadow-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#dbff00] font-bold">
                  Copy &amp; paste into src/index.css (@theme)
                </div>
                <div className="text-sm font-semibold mt-0.5">
                  Selected font: {selectedCandidate.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopySnippet()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy CSS</span>
                  </>
                )}
              </button>
            </div>

            <pre className="p-4 rounded-[14px] bg-[#071520] text-[#a3f5e6] font-mono text-xs overflow-x-auto border border-white/10">
              <code>{snippetText}</code>
            </pre>
          </section>
        )}

        {/* 5 Candidate Cards */}
        <div className="space-y-6">
          {FONT_CANDIDATES.map((candidate) => {
            const sliderWeight = weights[candidate.id] ?? 700;
            const lightWeight = resolveNearestWeight(
              sliderWeight,
              candidate.supportedWeights
            );
            const darkWeight = resolveNearestWeight(
              Math.max(600, lightWeight - 100),
              candidate.supportedWeights
            );

            const headingStyleBase = {
              fontFamily: candidate.cssStack,
              letterSpacing: 0,
              fontFeatureSettings: 'var(--ar-display-features)',
              fontSynthesis: 'none' as const,
              fontStyle: 'normal',
            };

            return (
              <article
                key={candidate.id}
                className="rounded-[24px] border border-[#102c40]/14 dark:border-white/16 bg-white/80 dark:bg-[#0b1f2e]/80 backdrop-blur-md p-5 sm:p-6 space-y-5 kril-shadow-1"
              >
                {/* Candidate Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-xl font-bold">
                        {candidate.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-[6px] bg-[#14907f]/12 text-[#14907f] dark:bg-[#dbff00]/15 dark:text-[#dbff00] font-mono text-[11px] font-bold">
                        {candidate.classification}
                      </span>
                      <span className="font-mono text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                        Available: {candidate.supportedWeights.join(' · ')}
                      </span>
                    </div>
                    <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70">
                      {candidate.notes}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-3 text-xs font-mono">
                      <span className="text-[#102c40]/75 dark:text-[#f7fafc]/75">
                        Weight: <strong>{sliderWeight}</strong>
                        {lightWeight !== sliderWeight
                          ? ` (true ${lightWeight})`
                          : ''}
                      </span>
                      <input
                        type="range"
                        min={600}
                        max={900}
                        step={100}
                        value={sliderWeight}
                        onChange={(e) =>
                          setWeights((prev) => ({
                            ...prev,
                            [candidate.id]: Number(e.target.value),
                          }))
                        }
                        aria-label={`${candidate.name} weight`}
                        className="w-28 accent-[#14907f] dark:accent-[#dbff00] cursor-pointer"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCandidateId(candidate.id);
                        setCopiedSnippet(false);
                      }}
                      className={`px-4 py-2 rounded-[12px] text-xs font-bold cursor-pointer transition-colors ${
                        selectedCandidateId === candidate.id
                          ? 'bg-[#dbff00] text-[#102c40]'
                          : 'bg-[#102c40] text-[#f7fafc] dark:bg-white/12 dark:text-[#f7fafc] hover:bg-[#14907f] dark:hover:bg-[#dbff00] dark:hover:text-[#102c40]'
                      }`}
                    >
                      Use this font
                    </button>
                  </div>
                </div>

                {/* Light vs Dark Side-by-Side Previews */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Light Mode Preview */}
                  <div
                    dir="rtl"
                    lang="ar"
                    className="rounded-[18px] bg-[#f7fafc] text-[#102c40] border border-[#102c40]/14 p-5 sm:p-6 space-y-5"
                  >
                    <div
                      dir="ltr"
                      className="flex items-center justify-between text-[11px] font-mono text-[#102c40]/65 pb-2 border-b border-[#102c40]/10"
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                        Light · weight {lightWeight}
                      </span>
                      <span>#f7fafc / #102c40</span>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#14907f] mb-1" dir="ltr">
                          1. Hero Headline
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: lightWeight,
                            fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                            lineHeight: 1.15,
                            textWrap: 'balance',
                          }}
                        >
                          <span>{SAMPLE_HEADINGS.heroLine1} </span>
                          <span className="inline-block px-2 rounded-[8px] bg-[#102c40] text-[#dbff00]">
                            {SAMPLE_HEADINGS.heroAccent}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#14907f] mb-1" dir="ltr">
                          2. Section Title
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: lightWeight,
                            fontSize: '1.5rem',
                            lineHeight: 1.22,
                            textWrap: 'balance',
                          }}
                        >
                          {SAMPLE_HEADINGS.sectionTitle}
                        </div>
                      </div>

                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#14907f] mb-1" dir="ltr">
                          3. Catalog Card Title
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: lightWeight,
                            fontSize: '1.125rem',
                            lineHeight: 1.3,
                          }}
                        >
                          {SAMPLE_HEADINGS.cardTitle}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dark Mode Preview (auto -1 weight step) */}
                  <div
                    dir="rtl"
                    lang="ar"
                    className="rounded-[18px] bg-[#071520] text-[#f7fafc] border border-white/16 p-5 sm:p-6 space-y-5"
                  >
                    <div
                      dir="ltr"
                      className="flex items-center justify-between text-[11px] font-mono text-[#f7fafc]/65 pb-2 border-b border-white/12"
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#a3f5e6]">
                        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                        Dark · weight {darkWeight} (−1 step)
                      </span>
                      <span>#071520 / #f7fafc</span>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#a3f5e6] mb-1" dir="ltr">
                          1. Hero Headline
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: darkWeight,
                            fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                            lineHeight: 1.15,
                            textWrap: 'balance',
                          }}
                        >
                          <span>{SAMPLE_HEADINGS.heroLine1} </span>
                          <span className="text-[#dbff00]">
                            {SAMPLE_HEADINGS.heroAccent}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#a3f5e6] mb-1" dir="ltr">
                          2. Section Title
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: darkWeight,
                            fontSize: '1.5rem',
                            lineHeight: 1.22,
                            textWrap: 'balance',
                          }}
                        >
                          {SAMPLE_HEADINGS.sectionTitle}
                        </div>
                      </div>

                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#a3f5e6] mb-1" dir="ltr">
                          3. Catalog Card Title
                        </span>
                        <div
                          data-ar-weight-preview="true"
                          style={{
                            ...headingStyleBase,
                            fontWeight: darkWeight,
                            fontSize: '1.125rem',
                            lineHeight: 1.3,
                          }}
                        >
                          {SAMPLE_HEADINGS.cardTitle}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
