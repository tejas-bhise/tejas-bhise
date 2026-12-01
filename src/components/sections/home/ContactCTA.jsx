import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import { CTA } from '../../../content/home';
import { EMAIL_HREF } from '../../../content/site';
import { RouteLink } from '../../../lib/router';
import { Reveal, SplitWords } from '../../ui/Reveal';
import Magnetic from '../../ui/Magnetic';
import { RollText, ScrollWords, trackPointer } from '../../ui/Fx';

export default function ContactCTA() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.3'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.9, 1]);
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [80, 0]);

  return (
    <section ref={ref} className="px-2 pb-24 sm:px-4 sm:pb-32" aria-labelledby="cta-title">
      <motion.div
        style={{ scale, y }}
        onPointerMove={trackPointer}
        className="group relative isolate overflow-hidden rounded-[28px] bg-gradient-to-b from-[#232846] via-[#3B3563] to-[#7A4E6E] px-6 pb-48 pt-20 text-center text-white shadow-float will-change-transform sm:rounded-[40px] sm:pb-64 sm:pt-28"
      >
        {/* stars */}
        <div aria-hidden="true" className="dot-grid-dark absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_bottom,#000,transparent_60%)]" />
        {/* aurora */}
        <div aria-hidden="true" className="aurora absolute inset-0 -z-10 overflow-hidden opacity-70">
          <span className="-left-[10%] top-[-20%] h-[60%] w-[50%] bg-[#6C7BFF]/40" />
          <span className="right-[-10%] top-[0%] h-[55%] w-[45%] bg-[#C46BFF]/30" style={{ animationDelay: '-9s', animationDuration: '28s' }} />
        </div>
        {/* rising sun, clipped at the horizon */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-[16%] -z-10 flex h-[min(22vw,170px)] justify-center overflow-hidden">
          <motion.div
            className="aspect-square h-[200%] rounded-full bg-[linear-gradient(180deg,#FFD9A8_0%,#FF9E7A_40%,#E5452C_80%)] opacity-80 shadow-[0_0_140px_50px_rgba(255,140,100,0.35)]"
            initial={{ y: '60%' }}
            whileInView={{ y: '0%' }}
            viewport={{ once: true }}
            transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
            style={{ WebkitMaskImage: 'linear-gradient(to bottom,#000 0 30%,transparent 30% 31.5%,#000 31.5% 37%,transparent 37% 39%,#000 39% 43%,transparent 43% 45.5%,#000 45.5% 100%)', maskImage: 'linear-gradient(to bottom,#000 0 30%,transparent 30% 31.5%,#000 31.5% 37%,transparent 37% 39%,#000 39% 43%,transparent 43% 45.5%,#000 45.5% 100%)' }}
          />
        </div>
        {/* horizon glow + perspective grid floor */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-[16%] -z-10 h-px bg-gradient-to-r from-transparent via-[#FFB59E] to-transparent shadow-[0_0_30px_6px_rgba(255,150,120,0.45)]" />
        <div aria-hidden="true" className="absolute inset-x-[-30%] bottom-0 -z-10 h-[16%] overflow-hidden">
          <div className="grid-floor absolute inset-x-0 top-0 h-[300%] [mask-image:linear-gradient(to_bottom,#000,transparent_70%)]" />
        </div>
        {/* pointer light */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-60"
          style={{ background: 'radial-gradient(560px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.10), transparent 60%)' }}
        />

        <Reveal className="mx-auto mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 shadow-lift ring-1 ring-white/20 backdrop-blur-md">
          <Sparkles className="h-6 w-6 text-[#FFC2A8]" aria-hidden="true" />
        </Reveal>
        <h2
          id="cta-title"
          className="mx-auto max-w-[16ch] font-display text-[clamp(2.6rem,7vw,6rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white text-balance drop-shadow-[0_4px_30px_rgba(0,0,0,0.25)]"
        >
          <SplitWords text={CTA.title} stagger={0.06} />
        </h2>
        <ScrollWords
          text={CTA.body}
          className="mx-auto mt-8 max-w-[40ch] font-display text-[clamp(1.2rem,2.2vw,1.65rem)] font-medium leading-snug tracking-[-0.015em] text-white/85 text-pretty"
        />
        <Reveal delay={0.25} className="mt-11 flex flex-wrap justify-center gap-3">
          <Magnetic>
            <a href={EMAIL_HREF} className="btn-signal group px-8 py-4 text-[15px] shadow-lift">
              <RollText>{CTA.primary}</RollText>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </Magnetic>
          <Magnetic>
            <RouteLink to="resume" className="btn-ghost-dark group px-8 py-4 text-[15px] backdrop-blur-md">
              <RollText>{CTA.secondary}</RollText>
            </RouteLink>
          </Magnetic>
        </Reveal>
      </motion.div>
    </section>
  );
}
