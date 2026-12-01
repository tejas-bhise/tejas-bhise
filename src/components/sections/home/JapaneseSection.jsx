import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { JP_CONTENT, JP_HEADER } from '../../../content/japanese';
import { EASE, VIEWPORT } from '../../../lib/motion';
import { Reveal } from '../../ui/Reveal';

// The Japanese recruiter letter. Content is frozen (see content/japanese.js);
// only its presentation is designed here — washi paper, a sun rising from the
// bottom edge, seigaiha waves, drifting sakura and a hanko seal.

// Seigaiha (青海波) wave pattern, faded upward from the bottom edge.
function Seigaiha({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" className={className} preserveAspectRatio="none">
      <defs>
        <pattern id={`sg-${id}`} width="40" height="20" patternUnits="userSpaceOnUse">
          {[18, 13, 8, 3].map((r) => (
            <g key={r} fill="none" stroke="rgba(229,69,44,0.22)" strokeWidth="1">
              <circle cx="20" cy="20" r={r} />
              <circle cx="0" cy="0" r={r} />
              <circle cx="40" cy="0" r={r} />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#sg-${id})`} />
    </svg>
  );
}

// Slowly drifting sakura petals (decorative).
const PETALS = [
  { l: '8%', d: 0, t: 13, s: 1 },
  { l: '22%', d: 3.5, t: 15, s: 0.8 },
  { l: '38%', d: 7, t: 12, s: 1.1 },
  { l: '55%', d: 1.5, t: 16, s: 0.7 },
  { l: '68%', d: 5, t: 14, s: 0.9 },
  { l: '82%', d: 9, t: 13, s: 1 },
  { l: '93%', d: 2.5, t: 17, s: 0.75 },
];
function Petals() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {PETALS.map((p, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 20 20"
          className="absolute -top-6 h-4 w-4"
          style={{ left: p.l, scale: p.s }}
          initial={{ y: '-10%', x: 0, rotate: 0, opacity: 0 }}
          animate={{ y: ['0px', '420px'], x: [0, 30, -20, 25], rotate: [0, 180, 300, 420], opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: p.t, delay: p.d, repeat: Infinity, ease: 'linear' }}
        >
          <path d="M10 1 C14 5 16 10 10 19 C4 10 6 5 10 1 Z" fill="#F7B9B4" />
          <path d="M10 4 L10 15" stroke="#EE9A93" strokeWidth="0.8" />
        </motion.svg>
      ))}
    </div>
  );
}

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: VIEWPORT,
  transition: { duration: 0.6, ease: EASE, delay: i * 0.06 },
});

function Letter({ c, lang }) {
  return (
    <div lang={lang} className={`space-y-10 leading-relaxed text-ink-700 ${lang === 'ja' ? 'font-jp' : ''}`}>
      {/* Letterhead */}
      <motion.div {...rise()} className="flex flex-col items-center pb-2 text-center">
        <p className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">{c.name}</p>
        <p className="mt-2 text-sm text-ink-500">{c.role}</p>
        <span aria-hidden="true" className="mt-6 block h-[3px] w-20 rounded-full bg-gradient-to-r from-transparent via-signal to-transparent" />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Core strengths */}
        <motion.section {...rise(1)} className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-signal-50 to-[#FBEFEA] p-6 ring-1 ring-signal/15 sm:p-7">
          <span aria-hidden="true" className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-signal/10" />
          <h4 className="relative mb-5 font-semibold text-signal-700">{c.strengthsTitle}</h4>
          <div className="relative space-y-5">
            {c.strengths.map((s) => (
              <div key={s.title} className="border-l-2 border-signal/40 pl-4">
                <p className="text-[15px] font-semibold text-ink">{s.title}</p>
                <p className="mt-1 text-[13.5px] text-ink-600">{s.body}</p>
                {s.note && <p className="mt-1.5 text-[13px] italic text-ink-500">{s.note}</p>}
              </div>
            ))}
          </div>
        </motion.section>

        {/* Work style */}
        <motion.section {...rise(2)}>
          <h4 className="mb-4 text-[15px] font-semibold text-ink">{c.workStyleTitle}</h4>
          <div className="space-y-3">
            {c.workStyle.map((w, i) => (
              <div
                key={w.title}
                className="group flex gap-4 rounded-xl border border-ink/10 bg-white p-4 transition-all duration-500 ease-expo hover:-translate-y-0.5 hover:border-signal/30 hover:shadow-lift"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-signal-50 font-mono text-[11px] font-semibold text-signal-600 transition-colors duration-300 group-hover:bg-signal group-hover:text-white" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{w.title}</p>
                  <p className="mt-1 text-[13px] text-ink-600">{w.body}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Attitude — indigo (藍) panel */}
        <motion.section {...rise(1)} className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2B3A5C] via-[#25324F] to-[#1C2640] p-6 text-white/80 shadow-float sm:p-7">
          <Seigaiha className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full opacity-40 [mask-image:linear-gradient(to_top,#000,transparent)]" />
          <h4 className="relative mb-3 text-[15px] font-semibold text-white">{c.attitudeTitle}</h4>
          <p className="relative mb-4 text-[14.5px]">{c.attitudeIntro}</p>
          <p className="relative mb-2 text-[14.5px]">
            <strong className="text-white">{c.attitudeLead}</strong>
          </p>
          <ul className="relative ml-1 space-y-1.5 text-[13.5px]">
            {c.attitudeList.map((li) => (
              <li key={li} className="flex gap-2">
                <span className="text-signal-400">•</span> {li}
              </li>
            ))}
          </ul>
          <p className="relative mt-4 text-[14.5px]">
            {c.attitudeClosing[0]}
            <strong className="text-white">{c.attitudeClosing[1]}</strong>
            {c.attitudeClosing[2]}
          </p>
        </motion.section>

        {/* Commitment */}
        <motion.section {...rise(2)}>
          <h4 className="mb-4 text-[15px] font-semibold text-ink">{c.commitTitle}</h4>
          <ul className="space-y-2.5 text-[14px]">
            {c.commitments.map(([k, v]) => (
              <li key={k} className="flex items-start gap-3 border-b border-ink/10 pb-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-signal text-white" aria-hidden="true">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span className="text-ink-600">
                  <strong className="text-ink">{k}</strong>
                  {c.commitSeparator}
                  {v}
                </span>
              </li>
            ))}
          </ul>
        </motion.section>
      </div>

      {/* Closing — motto stamped over a soft rising sun */}
      <motion.div {...rise()} className="relative border-t border-ink/10 pt-10 text-center">
        <p className="mx-auto max-w-[60ch] text-[14.5px] text-ink-600">{c.finalMessage}</p>
        <div className="relative mx-auto mt-8 w-fit px-6">
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(229,69,44,0.18),rgba(229,69,44,0.04)_70%,transparent)] sm:h-36 sm:w-36" />
          <motion.p
            lang="ja"
            initial={{ opacity: 0, scale: 1.4 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
            className="relative font-jp text-3xl font-bold tracking-[0.06em] text-signal-700 sm:text-[2.6rem]"
          >
            {c.motto}
          </motion.p>
        </div>
        <p className="mt-3 text-[13px] text-ink-500">{c.mottoTranslation}</p>
        <p lang="ja" className="mt-4 font-jp text-[13px] text-ink-400">
          {c.signOff}
        </p>
      </motion.div>
    </div>
  );
}

export default function JapaneseSection() {
  const [japaneseExpanded, setJapaneseExpanded] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const panelId = useId();

  return (
    <section className="py-28 sm:py-40" aria-label={JP_HEADER.title}>
      <div className="shell">
        <Reveal className="relative overflow-hidden rounded-[32px] border border-ink/10 bg-gradient-to-br from-[#FBF7F0] via-[#F7F1E7] to-[#EFE6D8] shadow-float">
          {/* washi fibres */}
          <div aria-hidden="true" className="grain pointer-events-none absolute inset-0" />
          {/* rising sun */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-44 right-[18%] h-64 w-64 rounded-full bg-[radial-gradient(circle_at_45%_35%,#F07A62,#E5452C_55%,#C7361F)] opacity-90 shadow-[0_0_80px_rgba(229,69,44,0.35)] max-sm:hidden sm:h-72 sm:w-72"
            initial={{ y: 90, opacity: 0 }}
            whileInView={{ y: 0, opacity: 0.9 }}
            viewport={VIEWPORT}
            transition={{ duration: 1.4, ease: EASE }}
          />
          {/* waves */}
          <Seigaiha className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full [mask-image:linear-gradient(to_top,rgba(0,0,0,0.9),transparent)]" />
          <Petals />

          <button
            type="button"
            onClick={() => setJapaneseExpanded(!japaneseExpanded)}
            aria-expanded={japaneseExpanded}
            aria-controls={panelId}
            className="group relative flex w-full items-center justify-between gap-4 px-5 py-10 text-left sm:px-10 sm:py-16"
          >
            <div className="flex items-center gap-5 sm:gap-8">
              {/* hanko seal — stamps in */}
              <motion.span
                initial={{ scale: 1.8, opacity: 0, rotate: -20 }}
                whileInView={{ scale: 1, opacity: 1, rotate: -6 }}
                viewport={VIEWPORT}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.3 }}
                className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-signal text-white shadow-[0_12px_30px_-10px_rgba(229,69,44,0.8)] ring-4 ring-signal/15 transition-transform duration-500 ease-expo group-hover:rotate-0 sm:h-[72px] sm:w-[72px]"
              >
                <Globe className="h-7 w-7" aria-hidden="true" />
              </motion.span>
              <div>
                <h3 lang="ja" className="font-jp text-2xl font-bold leading-tight text-ink sm:text-[34px]">
                  {JP_HEADER.title}
                </h3>
                <p lang="en" className="mt-2 font-mono text-[12px] uppercase tracking-[0.2em] text-signal-700">
                  {JP_HEADER.subtitle}
                </p>
              </div>
            </div>
            <span
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border shadow-lift transition-all duration-500 ease-expo ${
                japaneseExpanded ? 'rotate-180 border-ink bg-ink text-white' : 'border-white bg-white text-ink-600 group-hover:scale-110 group-hover:border-signal group-hover:text-signal-600'
              }`}
              aria-hidden="true"
            >
              <ChevronDown className="h-5 w-5" />
            </span>
          </button>

          <AnimatePresence initial={false}>
            {japaneseExpanded && (
              <motion.div
                id={panelId}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="relative overflow-hidden"
              >
                <div className="px-4 pb-5 sm:px-8 sm:pb-8">
                  {/* the letter: washi sheet with a vermilion margin rule */}
                  <div className="relative overflow-hidden rounded-[24px] border border-ink/10 bg-[#FFFDF8] p-6 shadow-float sm:p-12 sm:pl-16">
                    <div aria-hidden="true" className="grain pointer-events-none absolute inset-0" />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-8 hidden w-px bg-signal/25 sm:block" />
                    <div className="relative mb-8 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowEnglish(!showEnglish)}
                        className="btn-ghost btn-sm"
                        aria-pressed={showEnglish}
                      >
                        <Globe className="h-4 w-4" aria-hidden="true" />
                        {showEnglish ? JP_HEADER.toJapanese : JP_HEADER.toEnglish}
                      </button>
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={showEnglish ? 'en' : 'ja'}
                        className="relative"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.35, ease: EASE }}
                      >
                        {!showEnglish ? <Letter c={JP_CONTENT.ja} lang="ja" /> : <Letter c={JP_CONTENT.en} lang="en" />}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  );
}
