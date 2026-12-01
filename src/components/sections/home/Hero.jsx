import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HERO } from '../../../content/home';
import { SOCIAL_LINKS } from '../../../content/site';
import { RouteLink } from '../../../lib/router';
import { EASE } from '../../../lib/motion';
import { scrollToElement, useLenis } from '../../../lib/smoothScroll';
import { HandArrow, RollText, Scribble, SplitChars } from '../../ui/Fx';
import Magnetic from '../../ui/Magnetic';
import Icon from '../../ui/Icon';
import LazyScene from '../../three/LazyScene';
import { loadWorkspace } from '../../three/loaders';

// Second screen (after the portrait stage): the introduction with the
// interactive 3D workspace. Entrance plays as it scrolls into view.
const rise = (delay) => ({
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.7, ease: EASE, delay },
});

export default function Hero() {
  const ref = useRef(null);
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '-18%']);
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  // the diorama tips back and recedes as you scroll away (scene itself untouched)
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  const sceneRX = useTransform(p, [0, 1], reduce ? [0, 0] : [0, 14]);
  const sceneScale = useTransform(p, [0, 1], reduce ? [1, 1] : [1, 0.86]);
  const sceneY = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['0%', '10%']);

  return (
    <section ref={ref} className="relative isolate overflow-hidden" aria-labelledby="hero-title">
      {/* soft ambient light */}
      <div
        aria-hidden="true"
        className="absolute -z-20 h-[80vmin] w-[80vmin] bg-[radial-gradient(closest-side,rgba(47,75,255,0.08),rgba(229,69,44,0.05)_55%,transparent)] max-lg:left-1/2 max-lg:top-[45%] max-lg:-translate-x-1/2 lg:right-[2%] lg:top-[12%]"
      />
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-20 opacity-30 [mask-image:radial-gradient(ellipse_70%_60%_at_70%_50%,#000,transparent_75%)]" />

      <div className="shell grid min-h-[100svh] items-center gap-6 pb-24 pt-28 lg:grid-cols-12 lg:gap-4 lg:pb-16 lg:pt-24">
        {/* Copy */}
        <motion.div style={{ y: textY, opacity: fade }} className="relative z-10 lg:col-span-6">
          <motion.p
            {...rise(0.05)}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-ink/10 bg-paper-50/80 py-1.5 pl-2.5 pr-4 text-[13px] font-medium text-ink-700 shadow-hair backdrop-blur"
          >
            <span className="h-2 w-2 animate-pulsedot rounded-full bg-emerald-500" />
            {HERO.availability}
          </motion.p>

          <h1
            id="hero-title"
            className="mt-8 font-display text-[clamp(4rem,10.5vw,8.6rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink"
          >
            <SplitChars text={HERO.firstName} delay={0.05} />
            <br />
            <SplitChars text={HERO.lastName} delay={0.2} />
          </h1>

          <motion.p
            {...rise(0.3)}
            className="mt-7 font-display text-[clamp(1.35rem,2.2vw,1.8rem)] font-medium leading-snug tracking-[-0.015em] text-ink-600"
          >
            {HERO.roleLead}
            <span className="relative inline-block text-signal-600">
              {HERO.roleAccent}
              <Scribble className="-bottom-2 h-3" delay={1.1} />
            </span>
          </motion.p>
          <motion.p {...rise(0.38)} className="mt-4 max-w-[44ch] text-[17px] leading-[1.75] text-ink-500 text-pretty">
            {HERO.intro}
          </motion.p>

          <motion.div {...rise(0.46)} className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <RouteLink to="projects" className="btn-primary group">
                <RollText>{HERO.primaryCta}</RollText>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </RouteLink>
            </Magnetic>
            <Magnetic>
              <RouteLink to="resume" className="btn-ghost group">
                <RollText>{HERO.secondaryCta}</RollText>
              </RouteLink>
            </Magnetic>
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-ink/15 sm:block" />
            <div className="flex gap-2">
              {SOCIAL_LINKS.map((s) => (
                <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="icon-btn">
                  <Icon name={s.id} className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* 3D workspace */}
        <motion.div {...rise(0.2)} className="relative [perspective:1600px] lg:col-span-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-[10%] top-[18%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.9),rgba(255,255,255,0)_70%)]" />
          <motion.div style={{ rotateX: sceneRX, scale: sceneScale, y: sceneY }} className="origin-[50%_30%] will-change-transform">
            <LazyScene eager loader={loadWorkspace} className="h-[340px] sm:h-[480px] lg:h-[min(660px,78svh)]" />
          </motion.div>
          <p className="mt-1 flex -rotate-2 items-end justify-center gap-2 font-hand text-[1.45rem] leading-none text-ink-500 lg:-mt-4" aria-hidden="true">
            <HandArrow className="h-9 w-12 -translate-y-1 text-signal-600" />
            <span className="hidden sm:inline">Hover around the desk · click the lamp, mug or screens</span>
            <span className="sm:hidden">Tap things on the desk</span>
          </p>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <div className="absolute inset-x-0 bottom-6 hidden justify-center lg:flex">
        <motion.button
          type="button"
          {...rise(0.7)}
          onClick={() => scrollToElement(lenis, document.getElementById('work-title'), -140)}
          className="group flex flex-col items-center gap-2 text-ink-500"
          aria-label="Scroll to selected work"
        >
          <span className="label">Scroll</span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 bg-paper-50/80 backdrop-blur transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
            <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
          </span>
        </motion.button>
      </div>
    </section>
  );
}
