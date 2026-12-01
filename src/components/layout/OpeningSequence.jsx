import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { HERO } from '../../content/home';
import { SITE_NAME } from '../../content/site';
import { EASE } from '../../lib/motion';
import Magnetic from '../ui/Magnetic';

export const PORTRAIT = {
  src: '/portrait/portrait-1100.webp',
  srcSet: '/portrait/portrait-420.webp 420w, /portrait/portrait-720.webp 720w, /portrait/portrait-1100.webp 1100w',
  alt: `Portrait of ${SITE_NAME}`,
};

// Beats: black → opening title → name → subtitle → portrait reveal → role → ENTER
const TIMELINE = [
  { at: 300, beat: 1 },
  { at: 1700, beat: 2 },
  { at: 2500, beat: 3 },
  { at: 3200, beat: 4 },
  { at: 4100, beat: 5 },
  { at: 4800, beat: 6 },
];

export default function OpeningSequence({ onDone }) {
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(reduced ? 6 : 0);
  const enterRef = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    const timers = TIMELINE.map(({ at, beat: b }) => window.setTimeout(() => setBeat(b), at));
    return () => timers.forEach(clearTimeout);
  }, [reduced]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  useEffect(() => {
    if (beat >= 6) enterRef.current?.focus({ preventScroll: true });
  }, [beat]);

  return (
    <motion.div
      className="fixed inset-0 z-[120] overflow-hidden bg-[#08090C] text-paper"
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(12px)' }}
      transition={{ duration: 0.9, ease: EASE }}
      role="dialog"
      aria-modal="true"
      aria-label="Opening titles"
    >
      {/* cinematic letterbox bars */}
      <motion.div className="absolute inset-x-0 top-0 z-30 h-[7vh] bg-black" initial={{ y: 0 }} animate={{ y: beat >= 6 ? '-100%' : 0 }} transition={{ duration: 1.2, ease: EASE }} />
      <motion.div className="absolute inset-x-0 bottom-0 z-30 h-[7vh] bg-black" initial={{ y: 0 }} animate={{ y: beat >= 6 ? '100%' : 0 }} transition={{ duration: 1.2, ease: EASE }} />

      {/* atmospheric light (brand vermilion + cobalt) */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: 'radial-gradient(60% 50% at 50% 58%, rgba(229,69,44,0.26), transparent 70%), radial-gradient(40% 40% at 80% 20%, rgba(47,75,255,0.14), transparent 70%)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: beat >= 2 ? [0, 0.9, 0.55, 1] : 0 }}
        transition={{ duration: 1.4 }}
      />

      {/* beat 1 — opening title */}
      <AnimatePresence>
        {beat === 1 && (
          <motion.div
            key="title"
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.6 }}
          >
            <motion.p
              className="font-mono text-xs font-medium uppercase text-paper/60 sm:text-sm"
              initial={{ letterSpacing: '0.2em', opacity: 0 }}
              animate={{ letterSpacing: '0.6em', opacity: 1 }}
              transition={{ duration: 1.4, ease: EASE }}
            >
              AI · Backend · Research
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* beat 4 — portrait reveal */}
      <motion.div
        className="absolute inset-x-0 bottom-0 z-0 mx-auto flex h-[68vh] max-w-[900px] items-end justify-center"
        initial={{ opacity: 0, scale: 1.12, filter: 'blur(18px) brightness(0.3)' }}
        animate={beat >= 4 ? { opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)' } : {}}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <img
          src={PORTRAIT.src}
          srcSet={PORTRAIT.srcSet}
          sizes="(max-width: 768px) 100vw, 900px"
          alt={PORTRAIT.alt}
          fetchpriority="high"
          className="h-full w-auto max-w-none object-contain object-bottom portrait-fade"
        />
      </motion.div>
      <div aria-hidden="true" className="absolute inset-0 z-[1] bg-[radial-gradient(70%_60%_at_50%_40%,transparent_30%,rgba(0,0,0,0.85)_100%)]" />

      {/* beats 2–3 — name + subtitle (rise above the portrait at beat 4) */}
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
        <motion.h1
          className="font-display font-semibold leading-[0.85] tracking-[-0.03em] text-paper drop-shadow-[0_8px_40px_rgba(0,0,0,0.8)]"
          style={{ fontSize: 'clamp(3.6rem, 14vw, 11rem)' }}
          initial={{ opacity: 0, scale: 1.25, filter: 'blur(20px)', letterSpacing: '0.35em' }}
          animate={beat >= 2 ? { opacity: 1, scale: 1, filter: 'blur(0px)', letterSpacing: '-0.03em', y: beat >= 4 ? '-30vh' : 0 } : {}}
          transition={{ duration: 1.3, ease: EASE }}
        >
          {HERO.firstName} <span className="text-signal-400">{HERO.lastName}</span>
        </motion.h1>
        <motion.p
          className="mt-3 font-mono text-xs font-medium uppercase text-paper/70 [text-shadow:0_2px_20px_rgba(0,0,0,0.9)] sm:text-sm"
          initial={{ opacity: 0, letterSpacing: '1.4em' }}
          animate={beat >= 3 ? { opacity: 1, letterSpacing: '0.7em', y: beat >= 4 ? '-30vh' : 0 } : {}}
          transition={{ duration: 1.1, ease: EASE }}
        >
          Portfolio
        </motion.p>
      </div>

      {/* beats 5–6 — role + enter */}
      <div className="absolute inset-x-0 bottom-[9vh] z-20 flex flex-col items-center gap-6 px-4 text-center">
        <motion.p
          className="font-display text-lg font-medium tracking-[-0.01em] text-paper/90 [text-shadow:0_2px_20px_rgba(0,0,0,0.9)] sm:text-2xl"
          initial={{ opacity: 0, y: 14 }}
          animate={beat >= 5 ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: EASE }}
        >
          {HERO.roleLead}
          <span className="text-signal-400">{HERO.roleAccent}</span>
        </motion.p>
        <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={beat >= 6 ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, ease: EASE }}>
          <Magnetic>
            <button
              ref={enterRef}
              type="button"
              onClick={onDone}
              tabIndex={beat >= 6 ? 0 : -1}
              className="group flex items-center gap-3 rounded-full bg-paper px-9 py-4 font-display text-base font-semibold tracking-[0.02em] text-ink shadow-[0_0_60px_rgba(229,69,44,0.45)] transition hover:bg-white"
            >
              Enter
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </Magnetic>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={onDone}
        className="absolute right-4 top-[calc(7vh+12px)] z-40 rounded-full border border-white/20 px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-paper/60 transition hover:border-white/60 hover:text-paper"
      >
        Skip intro
      </button>
    </motion.div>
  );
}
