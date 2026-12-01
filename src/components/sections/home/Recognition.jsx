import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { RECOGNITION } from '../../../content/home';
import { EASE, VIEWPORT } from '../../../lib/motion';
import SectionHeader from '../../ui/SectionHeader';
import Icon from '../../ui/Icon';
import { TiltCard } from '../../ui/Fx';

// A soft aurora stage (peach · lavender · sky) that grows into place as it
// scrolls in; each achievement is a frosted-glass card with its own tint.
const TINTS = [
  { tile: 'from-[#F5876F] to-[#E5452C]', glow: 'rgba(229,69,44,0.18)' },
  { tile: 'from-[#8C9BFF] to-[#5468FF]', glow: 'rgba(84,104,255,0.16)' },
  { tile: 'from-[#F7B267] to-[#E8873A]', glow: 'rgba(232,135,58,0.18)' },
  { tile: 'from-[#5FD3A6] to-[#1FA67A]', glow: 'rgba(31,166,122,0.16)' },
];

export default function Recognition() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.2'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.94, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], reduce ? [36, 36] : [64, 36]);

  return (
    <section ref={ref} className="relative px-2 py-10 sm:px-4 sm:py-16" aria-labelledby="recognition-title">
      <motion.div
        style={{ scale, borderRadius: radius }}
        className="relative isolate overflow-clip border border-white/60 bg-gradient-to-br from-[#F6E6DC] via-[#EFE3EE] to-[#DFE6F4] py-24 text-ink shadow-float will-change-transform sm:py-32"
      >
        {/* aurora */}
        <div aria-hidden="true" className="aurora absolute inset-0 -z-10 overflow-hidden">
          <span className="-left-[10%] top-[-10%] h-[55%] w-[45%] bg-[#FFB59E]/60" />
          <span className="right-[-8%] top-[10%] h-[60%] w-[45%] bg-[#B9B7FF]/55" style={{ animationDelay: '-7s', animationDuration: '26s' }} />
          <span className="bottom-[-15%] left-[25%] h-[55%] w-[50%] bg-[#A9DDF5]/55" style={{ animationDelay: '-13s', animationDuration: '30s' }} />
        </div>
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_25%_30%,#000,transparent_75%)]" />

        <div className="shell grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <SectionHeader
                id="recognition-title"
                index="03"
                kicker="Recognition"
                lead={RECOGNITION.titleLead}
                accent={RECOGNITION.titleAccent}
                subtitle={RECOGNITION.subtitle}
              />
            </div>
          </div>

          <ol className="space-y-4 lg:col-span-7">
            {RECOGNITION.items.map((item, i) => {
              const t = TINTS[i % TINTS.length];
              return (
                <motion.li
                  key={item.title}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.8, ease: EASE, delay: i * 0.08 }}
                >
                  <TiltCard
                    as="article"
                    max={3}
                    className="glow-card group relative overflow-hidden rounded-[26px] border border-white/70 bg-white/55 p-6 shadow-[0_20px_50px_-24px_rgba(40,30,60,0.35)] backdrop-blur-xl transition-[background-color,box-shadow] duration-500 hover:bg-white/75 sm:p-8"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      style={{ background: `radial-gradient(420px circle at var(--mx,50%) var(--my,50%), ${t.glow}, transparent 65%)` }}
                    />
                    <div className="relative grid grid-cols-[auto,1fr] gap-x-5 gap-y-3 sm:gap-x-7">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${t.tile} text-white shadow-lift transition-transform duration-500 ease-expo group-hover:-rotate-6 group-hover:scale-110 sm:h-14 sm:w-14`}>
                        <Icon name={item.icon} className="h-5 w-5 sm:h-6 sm:w-6" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="font-display text-[clamp(1.45rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.025em] text-ink">
                            {item.title}
                          </h3>
                          <span className="label mt-2 shrink-0 text-ink-400" aria-hidden="true">
                            0{i + 1}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] font-semibold text-signal-600">{item.subtitle}</p>
                        <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-ink-600 text-pretty">{item.description}</p>
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <p className="label inline-flex rounded-full border border-white/80 bg-white/70 px-3 py-1.5 normal-case tracking-[0.04em] text-ink-600 [overflow-wrap:anywhere]">
                            {item.detail}
                          </p>
                          {item.href && (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group/l inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-signal-600 underline-offset-4 hover:underline"
                            >
                              View on IEEE Xplore
                              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/l:-translate-y-0.5 group-hover/l:translate-x-0.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </TiltCard>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </motion.div>
    </section>
  );
}
