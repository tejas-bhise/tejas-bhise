import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion';
import { ChevronUp } from 'lucide-react';
import { EASE } from '../../lib/motion';
import { scrollToElement, useLenis } from '../../lib/smoothScroll';

// A floating "you are here" pill for long pages. It appears once you start
// scrolling, names the chapter you're in (text slides on change), shows overall
// progress as a ring, and opens into a chapter list to jump around.
// `chapters`: [{ label, find: () => Element | null }]
export default function ChapterPill({ chapters }) {
  const lenis = useLenis();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const ring = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });

  useMotionValueEvent(scrollY, 'change', (y) => {
    const doc = document.documentElement;
    const nearEnd = y + window.innerHeight > doc.scrollHeight - 260;
    setShown(y > window.innerHeight * 0.55 && !nearEnd);
    // active chapter = last one whose top has passed 40% of the viewport
    let idx = 0;
    chapters.forEach((c, i) => {
      const el = c.find();
      if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) idx = i;
    });
    setActive(idx);
  });

  useEffect(() => {
    if (!shown) setOpen(false);
  }, [shown]);

  const go = (i) => {
    setOpen(false);
    scrollToElement(lenis, chapters[i].find(), -110);
  };

  const n = chapters.length;
  const pad = (v) => String(v).padStart(2, '0');

  return (
    <AnimatePresence>
      {shown && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center sm:bottom-7">
        <motion.nav
          aria-label="Page chapters"
          className="pointer-events-auto relative"
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.9 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <AnimatePresence>
            {open && (
              <motion.ol
                className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(86vw,300px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-ink/10 bg-[#F6F3EE]/95 p-1.5 shadow-float backdrop-blur-xl"
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                {chapters.map((c, i) => (
                  <li key={c.label}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={i === active ? 'location' : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors duration-300 ${
                        i === active ? 'bg-ink text-white' : 'text-ink-600 hover:bg-white hover:text-ink'
                      }`}
                    >
                      <span className={`font-mono text-[11px] ${i === active ? 'text-signal-400' : 'text-ink-300'}`}>{pad(i + 1)}</span>
                      <span className="font-medium">{c.label}</span>
                    </button>
                  </li>
                ))}
              </motion.ol>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex items-center gap-3 rounded-full border border-ink/10 bg-[#F6F3EE]/90 py-1.5 pl-1.5 pr-4 shadow-float backdrop-blur-xl transition-colors duration-300 hover:bg-white"
          >
            {/* progress ring */}
            <span className="relative flex h-9 w-9 items-center justify-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(16,18,23,0.1)" strokeWidth="2.5" />
                <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="#E5452C" strokeWidth="2.5" strokeLinecap="round" style={{ pathLength: ring }} />
              </svg>
              <span className="font-mono text-[10.5px] font-medium tabular-nums text-ink">{pad(active + 1)}</span>
            </span>
            <span className="relative h-5 min-w-[9.5rem] overflow-hidden text-left sm:min-w-[11rem]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={active}
                  className="absolute inset-0 truncate text-[14px] font-medium text-ink"
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  exit={{ y: '-110%' }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  {chapters[active]?.label}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="font-mono text-[11px] text-ink-400">/ {pad(n)}</span>
            <ChevronUp className={`h-4 w-4 text-ink-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
