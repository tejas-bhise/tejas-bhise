import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import { ScrollProgress } from './components/layout/Chrome';
import Home from './pages/Home';
import Projects from './pages/Projects';
import Resume from './pages/Resume';
import { RouterProvider, useRouter } from './lib/router';
import { SmoothScrollProvider, scrollToTop, useLenis } from './lib/smoothScroll';
import { EASE, EASE_IN_OUT } from './lib/motion';
import { NAV_ITEMS } from './content/site';
import { IntroContext, markOpeningSeen, shouldPlayOpening } from './lib/intro';
import OpeningSequence from './components/layout/OpeningSequence';
import { AmbientBackdrop } from './components/ui/Fx';

const PAGES = { home: Home, projects: Projects, resume: Resume };
const LABEL = Object.fromEntries(NAV_ITEMS.map((n) => [n.page, n.name]));

function Shell() {
  const { page, navigate } = useRouter();
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const mainRef = useRef(null);

  // After the outgoing page fades: reset scroll and focus <main>
  // so keyboard / screen-reader users start at the top of the new page.
  const onPageExit = () => {
    scrollToTop(lenis);
    mainRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const onTop = () => scrollToTop(lenis, false);
    window.addEventListener('app:scrolltop', onTop);
    return () => window.removeEventListener('app:scrolltop', onTop);
  }, [lenis]);

  const Page = PAGES[page] ?? Home;

  // Cinematic opening on the first visit; the site waits underneath.
  const [opening, setOpening] = useState(() => shouldPlayOpening());
  useEffect(() => {
    if (!opening) return undefined;
    lenis?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = prev;
    };
  }, [opening, lenis]);
  const finishOpening = () => {
    markOpeningSeen();
    scrollToTop(lenis);
    setOpening(false);
  };

  return (
    <IntroContext.Provider value={!opening}>
    <div className="relative flex min-h-screen flex-col bg-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <AnimatePresence>{opening && <OpeningSequence key="opening" onDone={finishOpening} />}</AnimatePresence>
      <AmbientBackdrop />
      <ScrollProgress />
      <Navbar />

      <main id="main" ref={mainRef} tabIndex={-1} className="relative z-[1] flex-grow outline-none">
        <AnimatePresence mode="wait" initial={false} onExitComplete={onPageExit}>
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.35 } }}
            exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.05, ease: EASE_IN_OUT } }}
          >
            <Page setPage={navigate} />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Route transition — five slate columns rise in a stagger, the destination
          name rises with a drawing rule, then the columns lift away. */}
      <AnimatePresence initial={false}>
        {!reduce && (
          <motion.div key={page} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] flex">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                className="h-full flex-1 bg-gradient-to-b from-[#2B2F3A] to-[#1E2129]"
                style={{ marginLeft: i ? -1 : 0 }}
                initial={{ y: '100%' }}
                animate={{ y: ['100%', '0%', '0%', '-100%'] }}
                transition={{ duration: 1.15, ease: EASE_IN_OUT, times: [0, 0.32, 0.62, 1], delay: i * 0.045 }}
              />
            ))}
            <motion.div
              className="absolute inset-0 flex flex-col items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.15, times: [0, 0.3, 0.62, 0.78] }}
            >
              <span className="overflow-hidden">
                <motion.span
                  className="block font-display text-[clamp(3rem,10vw,8rem)] font-semibold leading-none tracking-[-0.035em] text-[#F4F2ED]"
                  initial={{ y: '110%' }}
                  animate={{ y: ['110%', '0%', '0%', '-110%'] }}
                  transition={{ duration: 1.15, ease: EASE_IN_OUT, times: [0.1, 0.38, 0.6, 0.8] }}
                >
                  {LABEL[page]}
                  <span className="text-signal-400">.</span>
                </motion.span>
              </span>
              <motion.span
                className="mt-6 block h-px w-40 origin-left bg-signal-400"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: [0, 0, 1, 1] }}
                transition={{ duration: 1.15, ease: EASE_IN_OUT, times: [0, 0.3, 0.58, 1] }}
              />
              <span className="label mt-4 text-white/40">Tejas Bhise · Portfolio</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
    </IntroContext.Provider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <SmoothScrollProvider>
          <Shell />
        </SmoothScrollProvider>
      </RouterProvider>
    </MotionConfig>
  );
}
