import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import { PROJECTS_PAGE, completedProjects, fedShieldProject, lauraProject } from '../content/projects';
import { EASE, hasFinePointer } from '../lib/motion';
import LauraArt from '../components/ui/LauraArt';
import { scrollToElement, useLenis } from '../lib/smoothScroll';
import { SplitChars } from '../components/ui/Fx';
import { BuildingProject, ProjectRow, ResearchProject } from '../components/sections/projects/ProjectShowcase';
import TechStack from '../components/sections/projects/TechStack';

// FedShield (published research) leads, followed by the shipped products.
const ALL = [fedShieldProject, ...completedProjects, lauraProject];

// Floating preview that trails the pointer over the project index and leans
// with its horizontal velocity (fine pointers only; purely decorative).
function useIndexPreview() {
  const reduce = useReducedMotion();
  const [slug, setSlug] = useState(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 26, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 220, damping: 26, mass: 0.6 });
  const vx = useVelocity(sx);
  const rotate = useSpring(useTransform(vx, [-1500, 0, 1500], [-10, 0, 10], { clamp: true }), { stiffness: 200, damping: 25 });
  const enabled = !reduce && typeof window !== 'undefined' && hasFinePointer();
  const bind = (s) =>
    enabled
      ? {
          onPointerEnter: (e) => {
            x.jump(e.clientX);
            y.jump(e.clientY);
            setSlug(s);
          },
          onPointerMove: (e) => {
            x.set(e.clientX);
            y.set(e.clientY);
          },
          onPointerLeave: () => setSlug(null),
        }
      : {};
  const preview = enabled ? (
    <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[45]" style={{ x: sx, y: sy, rotate }}>
      <AnimatePresence>
        {slug && (
          <motion.div
            key={slug}
            className="absolute -left-[150px] -top-[210px] w-[300px] overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-float"
            initial={{ opacity: 0, scale: 0.6, clipPath: 'inset(50% 50% 50% 50% round 16px)' }}
            animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)' }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            {slug === 'laura-fl' ? (
              <LauraArt className="aspect-[16/10]" />
            ) : (
              <img src={`/projects/${slug}.png`} alt="" className="aspect-[16/10] w-full object-cover object-top" />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  ) : null;
  return { bind, preview };
}

const Projects = () => {
  const { bind, preview } = useIndexPreview();
  // stacking cards (desktop): each card recedes as the next one slides over it
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const markers = useRef([]);
  const markerRefs = useMemo(
    () =>
      completedProjects.map((_, i) => ({
        get current() {
          return markers.current[i + 1] ?? null;
        },
      })),
    []
  );
  const [expandedProject, setExpandedProject] = useState(null);
  const projectRefs = useRef({});
  const lenis = useLenis();

  // One case study open at a time. When switching, bring the newly opened
  // project's top into view so collapsing another never strands the reader.
  const toggleProject = (id) => {
    const opening = id !== expandedProject;
    setExpandedProject(opening ? id : null);
    if (opening && expandedProject !== null) {
      setTimeout(() => scrollToElement(lenis, projectRefs.current[id], -96), 650);
    }
  };

  const jump = (slug) => (e) => {
    e.preventDefault();
    scrollToElement(lenis, document.getElementById(slug), -96);
  };

  // Deep links (/projects#fedshield) — land on the requested project.
  useEffect(() => {
    const go = (slug) => setTimeout(() => scrollToElement(lenis, document.getElementById(slug), -96), 120);
    if (window.location.hash) go(window.location.hash.slice(1));
    const onReq = (e) => go(e.detail);
    window.addEventListener('app:scrollto', onReq);
    return () => window.removeEventListener('app:scrollto', onReq);
  }, [lenis]);

  const refFor = (id) => (el) => {
    projectRefs.current[id] = el;
  };

  return (
    <div className="pb-8">
      {preview}
      {/* ── Header: dark cinematic band ─────────────────────────── */}
      <header className="relative px-2 pt-24 sm:px-4 sm:pt-28">
        <div className="relative isolate overflow-hidden rounded-[32px] border border-ink/10 bg-gradient-to-br from-white via-paper-50 to-cobalt-100/40 pb-16 pt-16 text-ink shadow-float sm:rounded-[44px] sm:pb-20 sm:pt-24">
          <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_70%_70%_at_70%_30%,#000,transparent_75%)]" />
          <div aria-hidden="true" className="absolute -left-40 -top-40 -z-10 h-[620px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(229,69,44,0.12),transparent)]" />
          <div aria-hidden="true" className="absolute -bottom-48 right-0 -z-10 h-[620px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(47,75,255,0.10),transparent)]" />
          <div className="shell grid gap-14 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="label mb-6 flex items-center gap-3 text-ink-500">
                <span className="text-signal-600">(Index)</span>
                <span aria-hidden="true" className="h-px w-8 bg-ink/25" />
                <span>Work</span>
              </p>
              <h1 className="font-display text-[clamp(3.6rem,10vw,8.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
                <SplitChars text="My" onMount delay={0.15} /> <SplitChars text="Projects" onMount delay={0.25} className="text-signal-600" />
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.55 }}
                className="mt-6 max-w-[48ch] text-[17px] leading-relaxed text-ink-500 text-pretty"
              >
                {PROJECTS_PAGE.subtitle}
              </motion.p>
            </div>

            {/* Quick index of every project on the page */}
            <motion.nav
              aria-label="Projects on this page"
              className="lg:col-span-5"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.4 }}
            >
              <ol className="border-t border-ink/10">
                {ALL.map((p, i) => (
                  <li key={p.slug} className="border-b border-ink/10" {...bind(p.slug)}>
                    <a
                      href={`#${p.slug}`}
                      onClick={jump(p.slug)}
                      className="group flex items-center justify-between gap-4 py-4 transition-[padding] duration-300 ease-expo hover:pl-2"
                    >
                      <span className="flex items-baseline gap-5">
                        <span className="label text-ink-300" aria-hidden="true">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="font-display text-xl font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-signal-600">{p.title}</span>
                        {p.publication && (
                          <span className="rounded-full bg-signal-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-signal-600">
                            IEEE
                          </span>
                        )}
                      </span>
                      <ArrowDownRight
                        className="h-4 w-4 text-ink-300 transition-all duration-300 group-hover:rotate-[-45deg] group-hover:text-signal"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ol>
            </motion.nav>
          </div>
        </div>
      </header>

      {/* ── FedShield (published research) ─────────────────────── */}
      <section aria-label={fedShieldProject.title} className="pt-16 sm:pt-24">
        <ResearchProject
          project={fedShieldProject}
          open={expandedProject === fedShieldProject.id}
          onToggle={() => toggleProject(fedShieldProject.id)}
          cardRef={refFor(fedShieldProject.id)}
        />
      </section>


      {/* ── Shipped products ───────────────────────────────── */}
      <section aria-label="Completed projects" className="shell mt-16 sm:mt-24">
        {completedProjects.map((project, idx) => (
          <div key={project.id} className="contents">
            <div ref={(el) => (markers.current[idx] = el)} aria-hidden="true" />
            <ProjectRow
              project={project}
              index={idx + 1}
              open={expandedProject === project.id}
              onToggle={() => toggleProject(project.id)}
              cardRef={refFor(project.id)}
              stack={false}
              marker={idx < completedProjects.length - 1 ? markerRefs[idx] : undefined}
            />
          </div>
        ))}
      </section>

      {/* ── Latest research (at the end) ─────────────────────── */}
      <section className="shell pt-24 sm:pt-32" aria-label="Latest research">
        <BuildingProject
          heading="Latest Research"
          project={lauraProject}
          open={expandedProject === lauraProject.id}
          onToggle={() => toggleProject(lauraProject.id)}
          cardRef={refFor(lauraProject.id)}
        />
      </section>

      <TechStack />
    </div>
  );
};

export default Projects;
