import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { FEATURED } from '../../../content/home';
import { RouteLink } from '../../../lib/router';
import SectionHeader from '../../ui/SectionHeader';
import { Reveal } from '../../ui/Reveal';
import TiltMedia from '../../ui/TiltMedia';
import Magnetic from '../../ui/Magnetic';
import { RollText, TiltCard, trackPointer } from '../../ui/Fx';
import { DEMOS } from '../../../content/demos';

function useWide() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useLayoutEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

// Stacking case-study cards (desktop): each card pins once its bottom reaches
// the viewport, then the next one slides over it while it recedes and dims.
function CaseStudy({ project, index, total, marker, stack }) {
  const cardRef = useRef(null);
  const reduce = useReducedMotion();
  const [top, setTop] = useState(96);
  const dark = false; // one light theme throughout
  const last = index === total - 1;

  useLayoutEffect(() => {
    if (!stack || !cardRef.current) return undefined;
    const measure = () => setTop(Math.min(96, window.innerHeight - cardRef.current.offsetHeight - 24));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(cardRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [stack]);

  // progress of the NEXT card sliding over this one
  const { scrollYProgress } = useScroll({ target: marker, offset: ['start end', 'start start'] });
  const active = stack && !last && !reduce;
  const scale = useTransform(scrollYProgress, [0, 1], active ? [1, 0.9] : [1, 1]);
  const dim = useTransform(scrollYProgress, [0, 1], active ? [0, 0.55] : [0, 0]);

  const muted = dark ? 'text-white/55' : 'text-ink-500';
  return (
    <div ref={cardRef} style={stack ? { top } : undefined} className={`${stack ? 'sticky' : ''} pb-6`}>
      <motion.article
        style={{ scale }}
        className={`relative isolate origin-[50%_100%] overflow-hidden rounded-[32px] border p-6 shadow-float sm:rounded-[40px] sm:p-10 lg:p-12 ${
          dark ? 'border-white/10 bg-ink text-white' : 'border-ink/10 bg-white text-ink'
        }`}
      >
        <div aria-hidden="true" className={`${dark ? 'dot-grid-dark' : 'dot-grid'} absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_0%_0%,#000,transparent_70%)]`} />
        <div
          aria-hidden="true"
          className={`absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] rounded-full ${
            dark ? 'bg-[radial-gradient(closest-side,rgba(229,69,44,0.28),transparent)]' : 'bg-[radial-gradient(closest-side,rgba(47,75,255,0.10),transparent)]'
          }`}
        />
        <span
          aria-hidden="true"
          className={`${dark ? 'text-outline-dark' : 'text-outline'} pointer-events-none absolute -bottom-10 right-6 -z-10 select-none font-display text-[clamp(8rem,18vw,16rem)] font-semibold leading-none tracking-[-0.06em]`}
        >
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Meta */}
          <div className="lg:col-span-5">
            <Reveal className="flex flex-wrap items-center gap-3">
              <span className={`label ${dark ? 'text-white/40' : 'text-ink-400'}`} aria-hidden="true">
                Case {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] ${
                  dark ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-emerald-600/20 bg-emerald-50 text-emerald-700'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {project.status}
              </span>
            </Reveal>
            <Reveal as="h3" delay={0.05} className="mt-5 font-display text-[clamp(2.6rem,5vw,4.4rem)] font-semibold leading-[1.02] tracking-[-0.03em]">
              {project.title}
            </Reveal>
            <Reveal as="p" delay={0.1} className={`mt-5 max-w-[46ch] text-[17px] leading-relaxed text-pretty ${muted}`}>
              {project.tagline}
            </Reveal>
            <Reveal delay={0.15} className="mt-7 flex flex-wrap gap-2">
              {project.technologies.map((t) => (
                <span key={t} className={dark ? 'tag-dark' : 'tag'}>
                  {t}
                </span>
              ))}
            </Reveal>
            <Reveal as="p" delay={0.2} className={`mt-7 border-l-2 border-signal pl-4 text-[13.5px] leading-relaxed ${muted}`}>
              <strong className={`font-semibold ${dark ? 'text-white' : 'text-ink'}`}>Deployment:</strong> {project.deployment}
            </Reveal>

            <div className="mt-8 grid gap-3">
              {[
                ['The Challenge', project.challenge, 'bg-signal'],
                ['The Solution', project.solution, 'bg-emerald-500'],
              ].map(([label, text, dot], i) => (
                <Reveal key={label} delay={0.1 + i * 0.06}>
                  <TiltCard
                    max={3}
                    className={`glow-card h-full rounded-2xl border p-5 transition-shadow duration-500 hover:shadow-lift ${
                      dark ? 'glow-card-dark border-white/10 bg-white/[0.04]' : 'border-ink/10 bg-paper-50'
                    }`}
                  >
                    <h4 className={`label mb-2.5 flex items-center gap-2 ${dark ? 'text-white/45' : 'text-ink-400'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
                      {label}
                    </h4>
                    <p className={`text-[14.5px] leading-relaxed ${dark ? 'text-white/80' : 'text-ink-700'}`}>{text}</p>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Evidence */}
          <div className="lg:col-span-7">
            <Reveal y={40}>
              <TiltMedia
                src={`/projects/${project.slug}.png`}
                alt={`${project.title} preview`}
                label={project.title}
                dark={dark}
                height={project.slug === 'saarthi' ? 875 : 790}
                demo={DEMOS[project.slug]}
              />
            </Reveal>

            <Reveal
              onPointerMove={trackPointer}
              className="glow-card relative mt-5 overflow-hidden rounded-2xl border border-ink/10 bg-paper-50 p-6 sm:p-7"
            >
              <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,#000,transparent_70%)]" />
              <h4 className="label relative mb-4 text-signal-600">{project.featuresLabel}</h4>
              <ul className="relative divide-y divide-ink/10">
                {project.features.map((f, i) => (
                  <li key={i} className="flex gap-4 py-3 transition-transform duration-500 ease-expo first:pt-0 last:pb-0 hover:translate-x-1.5">
                    <span className="mt-[3px] font-mono text-[11px] text-signal-600" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[14.5px] leading-relaxed text-ink-700">{f}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>

        {/* dims as the next card slides over */}
        <motion.div aria-hidden="true" style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-paper" />
      </motion.article>
    </div>
  );
}

export default function FeaturedProjects() {
  const wide = useWide();
  const markers = useRef([]);
  const list = FEATURED.projects;
  // ref-like handles pointing at the marker that starts the NEXT card
  const markerRefs = useMemo(
    () =>
      list.map((_, i) => ({
        get current() {
          return markers.current[i + 1] ?? null;
        },
      })),
    [list]
  );

  return (
    <section className="relative py-28 sm:py-40" aria-labelledby="featured-title">
      <div className="shell">
        <SectionHeader
          id="featured-title"
          index="02"
          kicker="In depth"
          lead={FEATURED.title}
          subtitle={FEATURED.subtitle}
          className="mb-14 sm:mb-20"
        />
        <div className="relative">
          {list.map((p, i) => (
            <div key={p.slug} className="contents">
              {/* zero-height marker where this card starts — drives the previous card's recede */}
              <div ref={(el) => (markers.current[i] = el)} aria-hidden="true" />
              <CaseStudy
                project={p}
                index={i}
                total={list.length}
                stack={wide}
                marker={i < list.length - 1 ? markerRefs[i] : undefined}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-center pt-14">
          <Magnetic>
            <RouteLink to="projects" className="btn-primary group px-8 py-4 text-[15px]">
              <RollText>{FEATURED.cta}</RollText>
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </RouteLink>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
