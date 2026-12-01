import { Fragment, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { HERO } from '../../../content/home';

// The tagline-reveal moment: the existing intro line, set large. Each word brightens from a muted tone to
// full ink in reading order as the block crosses the viewport.

function Word({ progress, range, children, reduce }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return <motion.span style={{ opacity: reduce ? 1 : opacity }}>{children}</motion.span>;
}

export default function Statement() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end 0.45'] });
  const words = HERO.intro.split(' ');
  const n = words.length;

  return (
    <section ref={ref} className="relative py-28 sm:py-40" aria-label="Introduction">
      <div className="shell">
        <p className="label mb-10 flex items-center gap-3 text-ink-500" aria-hidden="true">
          <span className="h-2 w-2 animate-pulsedot rounded-full bg-signal" />
          {HERO.roleLead}
          {HERO.roleAccent}
        </p>
        <p className="max-w-[22ch] font-display text-[clamp(2rem,4.6vw,4.4rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink text-balance">
          <span>
            {words.map((w, i) => {
              const start = (i / n) * 0.92;
              return (
                <Fragment key={i}>
                  <Word progress={scrollYProgress} range={[start, start + 1.6 / n]} reduce={reduce}>
                    {w}
                  </Word>
                  {i < n - 1 ? ' ' : null}
                </Fragment>
              );
            })}
          </span>
        </p>
      </div>
    </section>
  );
}
