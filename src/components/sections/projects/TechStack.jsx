import { motion } from 'framer-motion';
import { TECH_STACK } from '../../../content/projects';
import { EASE, VIEWPORT } from '../../../lib/motion';
import SectionHeader from '../../ui/SectionHeader';
import Icon from '../../ui/Icon';

const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

// A 3×3 specimen matrix: one hairline grid, each cell a category.
export default function TechStack() {
  return (
    <section className="px-2 py-16 sm:px-4 sm:py-24" aria-labelledby="stack-title">
      <div className="relative isolate overflow-hidden rounded-[32px] border border-ink/10 bg-gradient-to-br from-white via-[#FBFAF7] to-[#F4F1EC] py-20 text-ink shadow-float sm:rounded-[44px] sm:py-28">
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_70%_60%_at_30%_20%,#000,transparent_75%)]" />
      <div aria-hidden="true" className="absolute -right-40 -top-40 -z-10 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(229,69,44,0.10),transparent)]" />
      <div aria-hidden="true" className="absolute -bottom-40 -left-40 -z-10 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(16,18,23,0.04),transparent)]" />
      <div className="shell">
        <SectionHeader
          id="stack-title"
          kicker="Stack"
          lead={TECH_STACK.title}
          subtitle={TECH_STACK.subtitle}
          titleClassName="text-[clamp(2.2rem,5vw,4.2rem)]"
          className="mb-14"
        />
        <div className="grid gap-px overflow-hidden rounded-[24px] border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
          {TECH_STACK.categories.map((c, i) => (
            <motion.div
              key={c.category}
              onPointerMove={spotlight}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.55, ease: EASE, delay: (i % 3) * 0.08 }}
              className="glow-card group relative bg-white/90 p-7 transition-colors duration-500 hover:bg-white"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background: 'radial-gradient(320px circle at var(--mx,50%) var(--my,0%), rgba(229,69,44,0.07), transparent 65%)',
                }}
              />
              <div className="relative">
                <div className="mb-8 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink/10 bg-paper-50 text-ink transition-all duration-500 group-hover:-rotate-6 group-hover:scale-110 group-hover:border-signal group-hover:bg-signal group-hover:text-white">
                    <Icon name={c.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="label text-ink-300" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold tracking-[-0.025em] text-ink">{c.category}</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {c.items.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
