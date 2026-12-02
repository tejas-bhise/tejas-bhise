import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, BookOpen, Calendar, Download, ExternalLink, GraduationCap, MapPin } from 'lucide-react';
import {
  PUBLICATION,
  RESUME_PAGE,
  achievements,
  certifications,
  contactInfo,
  education,
  experience,
  featuredProjects,
  skillCategories,
} from '../content/resume';
import { RESUME_PDF } from '../content/site';
import { EASE, VIEWPORT } from '../lib/motion';
import { scrollToElement, useLenis } from '../lib/smoothScroll';
import { Reveal, SplitWords } from '../components/ui/Reveal';
import Magnetic from '../components/ui/Magnetic';
import Icon from '../components/ui/Icon';
import ChapterPill from '../components/ui/ChapterPill';
import { RollText, ScrollWords, SplitChars, trackPointer } from '../components/ui/Fx';

const S = RESUME_PAGE.sections;
const TOC = [
  { id: 'summary', label: RESUME_PAGE.summaryTitle },
  { id: 'publication', label: S.publication },
  { id: 'skills', label: S.skills },
  { id: 'education', label: S.education },
  { id: 'experience', label: S.experience },
  { id: 'projects', label: S.projects },
  { id: 'achievements', label: S.achievements },
  { id: 'certifications', label: S.certifications },
];

function DownloadButton({ children, large = false }) {
  return (
    <Magnetic>
      <a
        href={RESUME_PDF}
        download="Tejas_Bhise.pdf"
        className={`btn-signal group ${large ? 'px-8 py-4 text-[15px]' : ''}`}
      >
        <Download className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true" />
        <RollText>{children}</RollText>
      </a>
    </Magnetic>
  );
}

const TINT = [{ bg: 'from-white to-white', tile: 'from-[#2E323B] to-[#16181D]' }];

function ChapterHead({ id, n, title }) {
  return (
    <div className="mb-10 flex items-end gap-5">
      <span className="font-mono text-[13px] font-medium text-signal-600" aria-hidden="true">
        {String(n).padStart(2, '0')}
      </span>
      <h2 id={id} className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-none tracking-[-0.022em] text-ink">
        <SplitWords text={title} />
      </h2>
      <span aria-hidden="true" className="mb-2 h-px flex-1 bg-gradient-to-r from-ink/15 to-transparent" />
    </div>
  );
}

function Chapter({ id, n, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 py-14 sm:py-16">
      <ChapterHead id={`${id}-h`} n={n} title={title} />
      {children}
    </section>
  );
}

// Education: years on the left, a line that draws down as you scroll.
function EduTimeline() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end 0.55'] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return (
    <ol ref={ref} className="relative space-y-6 pl-8 sm:pl-0">
      <span aria-hidden="true" className="absolute bottom-4 left-[7px] top-4 w-[2px] bg-ink/10 sm:left-[167px]" />
      <motion.span aria-hidden="true" style={{ scaleY }} className="absolute bottom-4 left-[7px] top-4 w-[2px] origin-top bg-signal sm:left-[167px]" />
      {education.map((edu, i) => (
        <motion.li
          key={edu.degree}
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
          className="relative grid gap-3 sm:grid-cols-[150px,1fr] sm:gap-12"
        >
          <span aria-hidden="true" className={`absolute -left-8 top-7 h-4 w-4 rounded-full border-[3px] border-paper sm:left-[160px] ${i === 0 ? 'bg-signal shadow-[0_0_0_6px_rgba(229,69,44,0.15)]' : 'bg-ink-300'}`} />
          <div className="pt-5 sm:text-right">
            <p className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-semibold leading-none tracking-[-0.03em] text-ink">{edu.duration.split(' – ')[1] ?? edu.duration}</p>
            <p className="mt-1 font-mono text-[11.5px] text-ink-400">{edu.duration}</p>
          </div>
          <motion.div onPointerMove={trackPointer} whileHover={{ x: 6 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }} className="glass-card rounded-[22px] p-6 ring-1 ring-white/70">
            <div className="flex flex-col justify-between gap-4 lg:flex-row">
              <div>
                <h3 className="font-display text-xl font-semibold tracking-[-0.025em] text-ink">{edu.degree}</h3>
                <p className="mt-1.5 text-[15px] font-medium text-ink-700">{edu.institution}</p>
                {edu.university && <p className="mt-1 text-[14.5px] font-medium text-signal-600">{edu.university}</p>}
                {edu.status && (
                  <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-white">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> {edu.status}
                  </p>
                )}
              </div>
              {edu.score && (
                <div className="flex h-fit items-center gap-2 whitespace-nowrap rounded-full bg-paper-50 px-3 py-1.5 text-[13px] font-semibold text-ink-700 ring-1 ring-ink/10">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  {edu.score}
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 text-[13px] text-ink-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {edu.location}
            </div>
          </motion.div>
        </motion.li>
      ))}
    </ol>
  );
}

const item = (i = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: VIEWPORT,
  transition: { duration: 0.55, ease: EASE, delay: i * 0.06 },
});

function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    // The last chapter can't reach the detection band — activate it at the page bottom.
    const onScroll = () => {
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 600) {
        const last = document.getElementById(ids[ids.length - 1]);
        if (last && last.getBoundingClientRect().top < window.innerHeight * 0.75) setActive(ids[ids.length - 1]);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [ids]);
  return [active, setActive];
}

const TOC_IDS = TOC.map((t) => t.id);
const PILL = TOC.map((t) => ({ label: t.label, find: () => document.getElementById(t.id) }));

const GLANCE = [
  { k: 'Degree', v: education[0].degree, n: `${education[0].status} · ${education[0].university}` },
  { k: 'Copyright', v: 'Local E-Connect', n: 'Reg. No. L-133251/2023 · Govt. of India' },
  { k: 'Publication', v: PUBLICATION.venue, n: PUBLICATION.indexed },
  { k: 'Based in', v: education[0].location, n: 'Open to opportunities in India & internationally' },
];

const Resume = () => {
  const lenis = useLenis();
  const [active, setActive] = useActiveSection(TOC_IDS);

  return (
    <div className="relative">
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="relative px-2 pt-24 sm:px-4 sm:pt-28">
        <div className="relative isolate overflow-hidden rounded-[32px] border border-ink/[0.08] bg-gradient-to-br from-[#EEE8DE] via-[#EAE3D8] to-[#E3DBCE] pb-14 pt-16 text-ink shadow-lift sm:rounded-[44px] sm:pb-16 sm:pt-24">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_65%_70%_at_80%_25%,#000,transparent_72%)]" />
        <div aria-hidden="true" className="absolute -left-40 -top-40 -z-10 h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(229,69,44,0.08),transparent)]" />
        <div aria-hidden="true" className="absolute -bottom-52 right-0 -z-10 h-[640px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(47,75,255,0.06),transparent)]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_50%_0%,transparent_55%,rgba(60,45,30,0.07))]" />
        <div className="shell grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal y={12} className="label mb-6 flex items-center gap-3 text-ink-500">
              <span className="text-signal-600">(CV)</span>
              <span aria-hidden="true" className="h-px w-8 bg-ink/25" />
              <span>Resume</span>
            </Reveal>
            <h1 className="font-display text-[clamp(3.6rem,11vw,9rem)] font-semibold leading-[0.96] tracking-[-0.04em] text-ink">
              <SplitChars text={RESUME_PAGE.name} onMount delay={0.15} />
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.35 }}
              className="mt-6 font-display text-[clamp(1.4rem,2.6vw,2.1rem)] font-medium leading-snug tracking-[-0.015em] text-signal-600"
            >
              {RESUME_PAGE.role}
            </motion.p>
          </div>

          <motion.div
            className="lg:col-span-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.45 }}
          >
            <ul className="border-t border-ink/10">
              {contactInfo.map((contact) => (
                <li key={contact.label} className="border-b border-ink/10">
                  <a
                    href={contact.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between py-3.5 transition-[padding] duration-500 ease-expo hover:pl-2"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-[#F6F3EE] text-ink-600 transition-colors duration-300 group-hover:border-signal group-hover:bg-signal group-hover:text-white">
                        <Icon name={contact.icon} className="h-4 w-4" />
                      </span>
                      <span className="text-[15px] font-medium text-ink">{contact.label}</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-ink-300 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal-600" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <DownloadButton>{RESUME_PAGE.downloadTop}</DownloadButton>
            </div>
          </motion.div>
        </div>

        {/* At a glance */}
        <div className="shell mt-16">
        <motion.dl
          className="grid grid-cols-2 overflow-hidden rounded-[22px] border border-ink/10 bg-[#F4F0EA]/85 shadow-hair backdrop-blur lg:grid-cols-4"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.5 }}
        >
          {GLANCE.map((g, i) => (
            <div
              key={g.k}
              className={`p-5 transition-colors duration-500 hover:bg-[#FAF7F2] sm:p-6 ${i % 2 === 1 ? 'border-l border-ink/10' : ''} ${i > 1 ? 'border-t border-ink/10 lg:border-t-0' : ''} ${
                i === 2 ? 'lg:border-l lg:border-ink/10' : ''
              }`}
            >
              <dt className="label text-ink-400">{g.k}</dt>
              <dd className="mt-2 font-display text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink">{g.v}</dd>
              <dd className="mt-0.5 text-[13px] text-ink-500">{g.n}</dd>
            </div>
          ))}
        </motion.dl>
        </div>
        </div>
      </header>


      <div aria-hidden="true" className="perf-heavy pointer-events-none absolute inset-x-0 top-[700px] bottom-0 overflow-hidden">
        <div className="absolute left-[30%] top-[4%] h-[520px] w-[620px] rounded-full bg-[#F2DDD2]/60 blur-[110px]" />
        <div className="absolute right-[-5%] top-[30%] h-[560px] w-[620px] rounded-full bg-[#DCE2F1]/70 blur-[120px]" />
        <div className="absolute left-[20%] top-[58%] h-[520px] w-[640px] rounded-full bg-[#EDE3D6]/70 blur-[110px]" />
        <div className="absolute right-[10%] top-[80%] h-[480px] w-[560px] rounded-full bg-[#E3DDF0]/60 blur-[110px]" />
      </div>
      <div className="shell relative grid gap-10 pb-24 lg:grid-cols-12">
        {/* ── Sticky table of contents ─────────────────────── */}
        <aside className="hidden lg:col-span-3 lg:block">
          <nav aria-label="Resume sections" className="sticky top-28 pt-14">
            <p className="label mb-5 text-ink-400" aria-hidden="true">
              Contents
            </p>
            <ol className="space-y-1">
              {TOC.map((t, i) => {
                const on = active === t.id;
                return (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setActive(t.id);
                        scrollToElement(lenis, document.getElementById(t.id), -96);
                      }}
                      aria-current={on ? 'location' : undefined}
                      className={`group flex items-center gap-3 rounded-lg py-1.5 text-[14px] transition-colors duration-300 ${
                        on ? 'text-ink' : 'text-ink-400 hover:text-ink'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-px transition-all duration-500 ease-expo ${on ? 'w-8 bg-signal' : 'w-4 bg-ink/20 group-hover:w-6'}`}
                      />
                      <span className="font-mono text-[10px] opacity-60" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {t.label}
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {/* Summary */}
          {/* 01 · Summary — a pull quote that reads itself as you scroll */}
          <section id="summary" aria-labelledby="summary-h" className="scroll-mt-28 py-14 sm:py-16">
            <ChapterHead id="summary-h" n={1} title={RESUME_PAGE.summaryTitle} />
            <Reveal onPointerMove={trackPointer} className="glass-card relative overflow-hidden rounded-[32px] p-8 ring-1 ring-white/70 sm:p-12">
              <span aria-hidden="true" className="absolute inset-y-10 left-0 w-1 rounded-r-full bg-gradient-to-b from-signal to-signal/0" />
              <ScrollWords
                text={RESUME_PAGE.summary}
                className="relative font-display text-[clamp(1.35rem,2.4vw,2rem)] font-medium leading-[1.4] tracking-[-0.015em] text-ink text-pretty"
              />
            </Reveal>
          </section>

          {/* 02 · Publication — a paper sheet with a folded corner and a seal */}
          <Chapter id="publication" n={2} title={S.publication}>
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.8, ease: EASE }}
              onPointerMove={trackPointer}
              whileHover={{ y: -4 }}
              className="glass-card relative overflow-hidden rounded-[28px] p-8 ring-1 ring-white/70 sm:p-12"
            >
              <span aria-hidden="true" className="absolute inset-y-8 left-0 w-[3px] bg-signal" />
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                initial={{ x: 0 }}
                whileInView={{ x: '420%' }}
                viewport={{ once: true }}
                transition={{ duration: 1.6, ease: EASE, delay: 0.5 }}
              />
              <p className="label flex items-center gap-2 text-signal-600">
                {PUBLICATION.label} · {PUBLICATION.venue}
              </p>
              <h3 className="mt-5 max-w-[30ch] font-display text-[clamp(1.6rem,3vw,2.3rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                {PUBLICATION.title}
              </h3>
              <p className="mt-3 text-[15px] text-ink-500">
                Published in {PUBLICATION.venue} and {PUBLICATION.indexed.charAt(0).toLowerCase() + PUBLICATION.indexed.slice(1)}.
              </p>
              <dl className="mt-6 grid gap-2 border-t border-dashed border-ink/15 pt-6 font-mono text-[12.5px] text-ink-600 sm:max-w-[70%] sm:grid-cols-2">
                <div>
                  <dt className="text-ink-400">DOI</dt>
                  <dd className="mt-1 break-all">{PUBLICATION.doi}</dd>
                </div>
                <div>
                  <dt className="text-ink-400">IEEE Xplore Document ID</dt>
                  <dd className="mt-1">{PUBLICATION.xploreId}</dd>
                </div>
              </dl>
              <div className="mt-7 flex flex-wrap gap-2">
                <a href={PUBLICATION.xploreUrl} target="_blank" rel="noopener noreferrer" className="btn-signal btn-sm">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Read on IEEE Xplore
                </a>
                <a href={PUBLICATION.doiUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
                  DOI link
                </a>
              </div>
            </motion.div>
          </Chapter>

          {/* 03 · Skills — a bento of tinted tiles; chips pop in */}
          <Chapter id="skills" n={3} title={S.skills}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {skillCategories.map((category, i) => {
                const t = TINT[i % TINT.length];
                return (
                  <motion.div
                    key={category.title}
                    initial={{ opacity: 0, y: 30, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.6, ease: EASE, delay: (i % 3) * 0.08 }}
                    onPointerMove={trackPointer}
                    whileHover={{ y: -6, rotateX: 4, rotateY: -4 }}
                    style={{ transformPerspective: 900 }}
                    className="glass-card group rounded-[22px] p-5 ring-1 ring-white/70"
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${t.tile} text-white shadow-hair `}>
                        <Icon name={category.icon} className="h-4 w-4" />
                      </span>
                      <span className="label text-ink-700">{category.title}</span>
                    </div>
                    <motion.div
                      className="flex flex-wrap gap-1.5"
                      initial="hidden"
                      whileInView="visible"
                      viewport={VIEWPORT}
                      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.04, delayChildren: 0.2 } } }}
                    >
                      {category.skills.map((skill) => (
                        <motion.span
                          key={skill}
                          variants={{ hidden: { opacity: 0, scale: 0.8 }, visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: EASE } } }}
                          className="rounded-full bg-paper-50 px-3 py-1 text-[13px] font-medium text-ink-700 ring-1 ring-ink/[0.07]"
                        >
                          {skill}
                        </motion.span>
                      ))}
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </Chapter>

          {/* 04 · Education — a timeline whose line draws as you scroll */}
          <Chapter id="education" n={4} title={S.education}>
            <EduTimeline />
          </Chapter>

          {/* 05 · Experience — boarding-pass tickets */}
          <Chapter id="experience" n={5} title={S.experience}>
            <div className="grid gap-5 md:grid-cols-2">
              {experience.map((exp, i) => {
                const intern = exp.type === 'Internship';
                return (
                  <motion.article
                    key={exp.role}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.8, ease: EASE, delay: i * 0.1 }}
                    onPointerMove={trackPointer}
                    whileHover={{ y: -6 }}
                    className="glass-card group relative flex flex-col overflow-hidden rounded-[24px] ring-1 ring-white/70"
                  >
                    <div className="relative bg-white/40 p-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className={`label rounded-full px-2.5 py-1 bg-ink text-white`}>{exp.type}</span>
                        <span className="font-mono text-[11.5px] text-ink-500">{exp.duration}</span>
                      </div>
                      <h3 className="mt-5 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{exp.role}</h3>
                      <p className={`mt-1 text-[16px] font-semibold text-signal-600`}>{exp.company}</p>
                      <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-500">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {exp.location}
                      </p>
                    </div>
                    {/* perforation */}
                    <div aria-hidden="true" className="relative h-0 border-t-2 border-dashed border-ink/10">
                      <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
                      <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
                    </div>
                    <ul className="flex-1 space-y-3 p-6">
                      {exp.responsibilities.map((resp, idx) => (
                        <motion.li key={idx} initial={{ opacity: 0, x: -14 }} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={VIEWPORT} transition={{ duration: 0.5, ease: EASE, delay: 0.25 + idx * 0.08 }} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-600">
                          <span className={`mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink/40`} aria-hidden="true" />
                          <span>{resp}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.article>
                );
              })}
            </div>
          </Chapter>

          {/* 06 · Projects — case files that slide in from alternate sides */}
          <Chapter id="projects" n={6} title={S.projects}>
            <div className="space-y-4">
              {featuredProjects.map((project, i) => (
                <motion.article
                  key={project.name}
                  initial={{ opacity: 0, x: i % 2 ? 60 : -60 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.8, ease: EASE }}
                  onPointerMove={trackPointer}
                  whileHover={{ y: -4 }}
                  className="glass-card group grid gap-5 rounded-[24px] p-6 ring-1 ring-white/70 sm:p-8 md:grid-cols-[64px,1fr]"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2E323B] to-[#16181D] text-white shadow-lift ">
                    <Icon name={project.icon} className="h-6 w-6" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[11px] text-ink-400" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {project.badge && (
                        <span className="rounded-full bg-signal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-signal-600 ring-1 ring-signal/20">
                          {project.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-[clamp(1.3rem,2.4vw,1.7rem)] font-semibold leading-tight tracking-[-0.02em] text-ink">{project.name}</h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.tech.split(', ').map((t) => (
                        <span key={t} className="rounded-md bg-paper-50 px-2 py-0.5 font-mono text-[11.5px] text-ink-600 ring-1 ring-ink/[0.06]">
                          {t}
                        </span>
                      ))}
                    </div>
                    <ul className="mt-5 grid gap-x-8 gap-y-3 lg:grid-cols-2">
                      {project.highlights.map((highlight, idx) => (
                        <motion.li key={idx} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={VIEWPORT} transition={{ duration: 0.5, ease: EASE, delay: 0.25 + idx * 0.08 }} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-600">
                          <span className="mt-[9px] h-1 w-3 shrink-0 rounded bg-signal/60" aria-hidden="true" />
                          <span>{highlight}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </motion.article>
              ))}
            </div>
          </Chapter>

          {/* 07 · Achievements — tinted trophy cards */}
          <Chapter id="achievements" n={7} title={S.achievements}>
            <div className="grid gap-4 md:grid-cols-2">
              {achievements.map((a, i) => {
                const t = TINT[i % TINT.length];
                return (
                  <motion.article
                    key={a.title}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.7, ease: EASE, delay: (i % 2) * 0.1 }}
                    onPointerMove={trackPointer}
                    whileHover={{ y: -6, rotateX: 3, rotateY: i % 2 ? -3 : 3 }}
                    style={{ transformPerspective: 1000 }}
                    className="glass-card group relative flex flex-col overflow-hidden rounded-[24px] p-6 ring-1 ring-white/70"
                  >
                    <div className="mb-5 flex items-start gap-4">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${t.tile} text-white shadow-lift transition-transform duration-500 `}>
                        <Icon name={a.icon} className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">{a.title}</h3>
                        <p className="text-[14px] font-medium text-ink-500">{a.subtitle}</p>
                      </div>
                    </div>
                    <p className="flex-grow text-[14.5px] leading-relaxed text-ink-600">{a.description}</p>
                    <p className="label mt-5 w-fit max-w-full rounded-full bg-paper-50 px-3 py-1.5 normal-case tracking-[0.04em] text-ink-600 ring-1 ring-ink/[0.07] [overflow-wrap:anywhere]">
                      {a.badge}
                    </p>
                    {a.href && (
                      <a
                        href={a.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex w-fit items-center gap-1.5 text-[13.5px] font-semibold text-signal-600 underline-offset-4 hover:underline"
                      >
                        View on IEEE Xplore <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </motion.article>
                );
              })}
            </div>
          </Chapter>

          {/* 08 · Certifications — medals that flip in */}
          <Chapter id="certifications" n={8} title={S.certifications}>
            <div className="grid gap-3 [perspective:1000px] sm:grid-cols-2 lg:grid-cols-3">
              {certifications.map((cert, i) => (
                <motion.div
                  key={cert.name}
                  initial={{ opacity: 0, rotateY: -70 }}
                  whileInView={{ opacity: 1, rotateY: 0 }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.8, ease: EASE, delay: (i % 3) * 0.1 }}
                  onPointerMove={trackPointer}
                  whileHover={{ y: -4 }}
                  className="glass-card group flex items-center gap-4 rounded-[20px] p-4 ring-1 ring-white/70"
                >
                  <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-paper-50 text-ink ring-1 ring-ink/10">
                    
                    <Icon name={cert.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[14.5px] font-semibold leading-snug text-ink">{cert.name}</h3>
                    <p className="mt-1 font-mono text-[11.5px] tracking-[0.04em] text-ink-400">{cert.issuer}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </Chapter>

          <Reveal className="mt-6 flex justify-center border-t border-ink/10 pt-14">
            <DownloadButton large>{RESUME_PAGE.downloadBottom}</DownloadButton>
          </Reveal>
        </div>
      </div>
      <ChapterPill chapters={PILL} />
    </div>
  );
};

export default Resume;
