import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { COMPETENCIES } from '../../../content/home';
import { EASE, VIEWPORT } from '../../../lib/motion';
import SectionHeader from '../../ui/SectionHeader';
import Icon from '../../ui/Icon';
import VelocityMarquee from '../../ui/VelocityMarquee';
import { HandArrow } from '../../ui/Fx';

// ── Live, decorative visuals (no copy) — one per capability ─────────────────
const loop = (reduce, o) => (reduce ? {} : { repeat: Infinity, ease: 'easeInOut', ...o });

// Request → API → model → response, with packets travelling the wires.
function ApiFlow({ reduce }) {
  return (
    <svg viewBox="0 0 320 150" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="cf-wire" x1="0" x2="1">
          <stop offset="0" stopColor="#E5452C" stopOpacity="0.2" />
          <stop offset="1" stopColor="#8C9BFF" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <path d="M78 75 H130" stroke="url(#cf-wire)" strokeWidth="2" strokeDasharray="4 5" />
      <path d="M190 75 H232" stroke="url(#cf-wire)" strokeWidth="2" strokeDasharray="4 5" />
      {/* client */}
      <rect x="22" y="52" width="56" height="46" rx="10" fill="#1A1D24" stroke="rgba(255,255,255,0.14)" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x="32" y={63 + i * 9} width={[30, 22, 26][i]} height="4" rx="2" fill="rgba(255,255,255,0.28)" />
      ))}
      {/* API */}
      <motion.rect
        x="130"
        y="40"
        width="60"
        height="70"
        rx="14"
        fill="#1A1D24"
        stroke="#E5452C"
        strokeWidth="1.5"
        animate={reduce ? undefined : { strokeOpacity: [0.4, 1, 0.4] }}
        transition={loop(reduce, { duration: 2.4 })}
      />
      {[0, 1, 2, 3].map((i) => (
        <motion.rect
          key={i}
          x="142"
          y={54 + i * 11}
          height="5"
          rx="2.5"
          fill={i === 1 ? '#E5452C' : 'rgba(255,255,255,0.35)'}
          initial={{ width: 10 }}
          animate={reduce ? { width: 30 } : { width: [10, [36, 24, 30, 18][i], 10] }}
          transition={loop(reduce, { duration: 2.4, delay: i * 0.15 })}
        />
      ))}
      {/* model */}
      <motion.circle
        cx="268"
        cy="75"
        r="34"
        fill="none"
        stroke="#8C9BFF"
        strokeOpacity="0.35"
        animate={reduce ? undefined : { r: [30, 38, 30], strokeOpacity: [0.5, 0.1, 0.5] }}
        transition={loop(reduce, { duration: 2.4 })}
      />
      <circle cx="268" cy="75" r="24" fill="#1A1D24" stroke="#8C9BFF" strokeWidth="1.5" />
      {[[-8, -6], [8, -6], [0, 8], [-10, 6], [10, 6]].map(([dx, dy], i) => (
        <motion.circle
          key={i}
          cx={268 + dx}
          cy={75 + dy}
          r="2.6"
          fill="#8C9BFF"
          animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
          transition={loop(reduce, { duration: 1.2, delay: i * 0.18 })}
        />
      ))}
      {/* packets */}
      {!reduce && (
        <>
          <motion.circle r="4" cy="75" fill="#E5452C" animate={{ cx: [78, 130], opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.circle r="4" cy="75" fill="#8C9BFF" animate={{ cx: [190, 232], opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }} />
        </>
      )}
    </svg>
  );
}

// Training bars + a loss curve drawing itself.
function TrainingChart({ reduce }) {
  const bars = [38, 62, 48, 80, 56, 92, 70, 104];
  return (
    <svg viewBox="0 0 320 150" className="h-full w-full" aria-hidden="true">
      {[30, 60, 90, 120].map((y) => (
        <line key={y} x1="20" x2="300" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />
      ))}
      {bars.map((h, i) => (
        <motion.rect
          key={i}
          x={30 + i * 34}
          y={132 - h}
          width="20"
          height={h}
          rx="4"
          fill={i === bars.length - 1 ? '#3DDC97' : 'rgba(140,155,255,0.55)'}
          style={{ originY: 1 }}
          initial={{ scaleY: reduce ? 1 : 0.1 }}
          animate={reduce ? { scaleY: 1 } : { scaleY: [0.35, 1, 0.7, 1] }}
          transition={loop(reduce, { duration: 3.2, delay: i * 0.08 })}
        />
      ))}
      <motion.path
        d="M30 34 C 70 40, 90 76, 130 86 S 210 112, 300 118"
        fill="none"
        stroke="#E5452C"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={reduce ? { duration: 0 } : { duration: 2.2, repeat: Infinity, repeatDelay: 1, ease: 'easeInOut' }}
      />
      {!reduce && (
        <motion.circle r="5" fill="#E5452C" animate={{ cx: [30, 130, 300], cy: [34, 86, 118] }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1, ease: 'easeInOut' }} />
      )}
    </svg>
  );
}

// A feature branch drawn off main, committed to, and merged back — then deployed.
function GitGraph({ reduce }) {
  const main = [40, 100, 160, 220, 280];
  return (
    <svg viewBox="0 0 320 150" className="h-full w-full" aria-hidden="true">
      <line x1="24" x2="300" y1="96" y2="96" stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" />
      <motion.path
        d="M100 96 C 120 96, 120 50, 145 50 L 200 50 C 225 50, 225 96, 245 96"
        fill="none"
        stroke="#8C9BFF"
        strokeWidth="2.5"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={reduce ? { duration: 0 } : { duration: 2, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
      />
      {main.map((x, i) => (
        <motion.circle
          key={x}
          cx={x}
          cy="96"
          r="7"
          fill="#1A1D24"
          stroke={i === main.length - 1 ? '#3DDC97' : 'rgba(255,255,255,0.6)'}
          strokeWidth="2.5"
          animate={reduce ? undefined : { scale: [1, 1.25, 1] }}
          transition={loop(reduce, { duration: 3.4, delay: i * 0.35 })}
        />
      ))}
      {[150, 190].map((x, i) => (
        <motion.circle
          key={x}
          cx={x}
          cy="50"
          r="6"
          fill="#8C9BFF"
          animate={reduce ? undefined : { opacity: [0, 1, 1, 0] }}
          transition={loop(reduce, { duration: 3.4, delay: 0.6 + i * 0.4, times: [0, 0.2, 0.8, 1] })}
        />
      ))}
      <motion.circle
        cx="280"
        cy="96"
        r="12"
        fill="none"
        stroke="#3DDC97"
        animate={reduce ? undefined : { r: [10, 26], opacity: [0.8, 0] }}
        transition={loop(reduce, { duration: 1.7, ease: 'easeOut' })}
      />
    </svg>
  );
}

const VISUALS = [ApiFlow, TrainingChart, GitGraph];

// ── Interactive 3D skill globe (decorative duplicate of the lists) ───────────
// Every skill sits on a Fibonacci sphere; it auto-rotates, can be dragged/flung,
// and the active category's skills light up.
function SkillGlobe({ skills, active, reduce }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const items = useRef([]);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return undefined;
    const g = cv.getContext('2d');
    const n = skills.length;
    const fib = (count, i) => {
      const y = 1 - ((i + 0.5) * 2) / count;
      const r = Math.sqrt(1 - y * y);
      const th = i * Math.PI * (3 - Math.sqrt(5));
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    };
    const pts = skills.map((_, i) => fib(n, i));
    const DOTS = window.innerWidth < 768 ? 140 : 340;
    const dots = Array.from({ length: DOTS }, (_, i) => fib(DOTS, i));
    const rings = [];
    // latitudes
    for (const lat of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const r = Math.sqrt(1 - lat * lat);
      rings.push({ eq: lat === 0, pts: Array.from({ length: 73 }, (_, k) => [Math.cos((k / 72) * Math.PI * 2) * r, lat, Math.sin((k / 72) * Math.PI * 2) * r]) });
    }
    // meridians
    for (let m = 0; m < 4; m++) {
      const a = (m / 4) * Math.PI;
      rings.push({ eq: false, pts: Array.from({ length: 73 }, (_, k) => {
        const t = (k / 72) * Math.PI * 2;
        return [Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)];
      }) });
    }

    const base = reduce ? 0 : 0.0036;
    let ax = -0.32;
    let ay = 0.4;
    let vx = 0;
    let vy = base;
    let drag = null;
    let raf = 0;
    let visible = true;
    let W = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      W = el.offsetWidth;
      cv.width = W * dpr;
      cv.height = W * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const render = () => {
      const R = (W / 2) * 0.74;
      const C = W / 2;
      const cy = Math.cos(ay);
      const sy = Math.sin(ay);
      const cx = Math.cos(ax);
      const sx = Math.sin(ax);
      const proj = ([x, y, z]) => {
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
      };

      g.clearRect(0, 0, W, W);
      // body: soft shaded sphere
      const body = g.createRadialGradient(C - R * 0.38, C - R * 0.42, R * 0.05, C, C, R);
      body.addColorStop(0, '#5B616D');
      body.addColorStop(0.45, '#3A3F49');
      body.addColorStop(1, '#22252C');
      g.fillStyle = body;
      g.beginPath();
      g.arc(C, C, R, 0, Math.PI * 2);
      g.fill();
      // soft rim light
      const rim = g.createRadialGradient(C, C, R * 0.82, C, C, R);
      rim.addColorStop(0, 'rgba(140,155,255,0)');
      rim.addColorStop(1, 'rgba(160,175,255,0.22)');
      g.fillStyle = rim;
      g.beginPath();
      g.arc(C, C, R, 0, Math.PI * 2);
      g.fill();

      // rings (front segments darker, back lighter)
      rings.forEach((ring) => {
        for (let k = 0; k < ring.pts.length - 1; k++) {
          const a = proj(ring.pts[k]);
          const b = proj(ring.pts[k + 1]);
          const d = ((a[2] + b[2]) / 2 + 1) / 2;
          g.strokeStyle = `rgba(255,255,255,${((ring.eq ? 0.05 : 0.03) + d * (ring.eq ? 0.2 : 0.11)).toFixed(3)})`;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(C + a[0] * R, C + a[1] * R);
          g.lineTo(C + b[0] * R, C + b[1] * R);
          g.stroke();
        }
      });
      // dot sphere
      dots.forEach((p) => {
        const [x, y, z] = proj(p);
        const d = (z + 1) / 2;
        g.fillStyle = `rgba(255,255,255,${(0.05 + d * 0.3).toFixed(3)})`;
        g.beginPath();
        g.arc(C + x * R, C + y * R, 0.5 + d * 0.9, 0, Math.PI * 2);
        g.fill();
      });

      // pills + constellation between the active category's skills
      const lit = [];
      const Lr = R * 0.8;
      pts.forEach((p, i) => {
        const node = items.current[i];
        const [x, y, z] = proj(p);
        const d = (z + 1) / 2;
        if (activeRef.current.has(skills[i])) lit.push([C + x * Lr, C + y * Lr, d]);
        if (!node) return;
        // labels sit slightly inside the sphere so they never spill onto the page
        const L = R * 0.8;
        node.style.transform = `translate(-50%, -50%) translate3d(${(x * L).toFixed(1)}px, ${(y * L).toFixed(1)}px, 0) scale(${(0.84 + d * 0.16).toFixed(3)})`;
        node.style.opacity = (d < 0.5 ? 0.18 + d * 0.9 : 0.63 + (d - 0.5) * 0.74).toFixed(3);
        node.style.zIndex = String(Math.round(d * 100));
        node.style.filter = 'none';
      });
      g.lineWidth = 1.2;
      for (let a = 0; a < lit.length; a++) {
        const b = lit[(a + 1) % lit.length];
        const p = lit[a];
        const alpha = Math.min(p[2], b[2]) * 0.35;
        g.strokeStyle = `rgba(255,255,255,${(alpha * 1.4).toFixed(3)})`;
        g.setLineDash([2, 4]);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }
      g.setLineDash([]);
      lit.forEach(([x, y, d]) => {
        g.fillStyle = `rgba(255,255,255,${(0.15 + d * 0.45).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, 2 + d * 1.5, 0, Math.PI * 2);
        g.fill();
      });
    };
    const tick = () => {
      if (!drag) {
        ay += vy;
        ax += vx;
        vx *= 0.94;
        vy += (base - vy) * 0.03;
        ax += (-0.32 - ax) * 0.01;
      }
      render();
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    const down = (e) => {
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
      ay += dx * 0.008;
      ax += dy * 0.008;
      vy = dx * 0.0016;
      vx = dy * 0.0016;
    };
    const up = () => (drag = null);
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    render();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [skills, reduce]);

  return (
    <div
      ref={wrap}
      aria-hidden="true"
      className="relative mx-auto aspect-square w-full max-w-[560px] touch-pan-y select-none"
    >
      {/* floor shadow under the sphere */}
      <div className="absolute bottom-[6%] left-1/2 h-10 w-[56%] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-2xl" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {skills.map((s, i) => {
        const on = active.has(s);
        return (
          <span
            key={s}
            ref={(n) => (items.current[i] = n)}
            className={`absolute left-1/2 top-1/2 whitespace-nowrap rounded-full border px-3 py-1 font-sans text-[12.5px] leading-5 tracking-[0.005em] antialiased backdrop-blur-md transition-[background-color,color,border-color,box-shadow] duration-500 [will-change:transform] ${
              on
                ? 'border-white bg-white font-semibold text-ink shadow-[0_0_0_3px_rgba(255,255,255,0.18),0_8px_22px_-8px_rgba(0,0,0,0.6)]'
                : 'border-white/20 bg-white/[0.12] font-medium text-white/90 shadow-[0_4px_14px_-6px_rgba(0,0,0,0.5)]'
            }`}
          >
            {s}
          </span>
        );
      })}
    </div>
  );
}

export default function Competencies() {
  const reduce = useReducedMotion();
  const items = COMPETENCIES.items;
  const marquee = items.flatMap((c) => c.skills);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const activeSet = useMemo(() => new Set(items[active].skills), [items, active]);

  // Auto-advance through the categories until the visitor takes over.
  useEffect(() => {
    if (!auto || reduce) return undefined;
    const t = setInterval(() => setActive((a) => (a + 1) % items.length), 4200);
    return () => clearInterval(t);
  }, [auto, reduce, items.length]);

  const pick = (i) => {
    setAuto(false);
    setActive(i);
  };

  return (
    <section className="relative overflow-hidden py-28 sm:py-36" aria-labelledby="competencies-title">
      <div className="shell">
        <SectionHeader
          id="competencies-title"
          index="04"
          kicker="Capabilities"
          lead={COMPETENCIES.titleLead}
          accent={COMPETENCIES.titleAccent}
          subtitle={COMPETENCIES.subtitle}
        />
      </div>

      {/* Skill ticker — two counter-moving rows that react to scroll speed (decorative) */}
      <div aria-hidden="true" data-inv-ignore className="mask-fade-x mt-12 space-y-2 py-2">
        <VelocityMarquee baseVelocity={-1.2}>
          {marquee.map((s, i) => (
            <span key={i} className="flex items-center gap-5 pr-5 font-display text-xl font-semibold tracking-[-0.02em] text-ink/[0.16] sm:text-[1.9rem]">
              {s}
              <span className="h-2 w-2 rounded-full bg-signal/60" />
            </span>
          ))}
        </VelocityMarquee>
      </div>

      <div className="shell mt-16 grid items-center gap-12 lg:grid-cols-12">
        <motion.div
          className="lg:col-span-6"
          initial={{ opacity: 0, scale: 0.85, rotate: -8 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 1.2, ease: EASE }}
        >
          <SkillGlobe skills={marquee} active={activeSet} reduce={reduce} />
          <p className="mt-2 flex rotate-1 items-end justify-center gap-2 font-hand text-[1.4rem] leading-none text-ink-500" aria-hidden="true">
            <HandArrow flip className="h-8 w-11 -translate-y-1 text-signal-600" />
            Drag to spin · pick a category to light it up
          </p>
        </motion.div>

        <div className="space-y-3 lg:col-span-6" onPointerEnter={() => setAuto(false)}>
          {items.map((item, i) => {
            const on = i === active;
            const Visual = VISUALS[i % VISUALS.length];
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={VIEWPORT}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.1 }}
                className={`glow-card relative overflow-hidden rounded-[26px] border transition-[background-color,border-color,box-shadow] duration-500 ${
                  on ? 'border-ink/15 bg-white text-ink shadow-float' : 'border-ink/10 bg-white/60 text-ink shadow-hair hover:bg-white hover:shadow-lift'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    aria-expanded={on}
                    className="group flex w-full items-center gap-4 p-5 text-left sm:p-6"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-all duration-500 ease-expo ${
                        on ? 'border-ink bg-ink text-white' : 'border-ink/10 bg-paper-50 text-ink group-hover:border-ink/30'
                      }`}
                    >
                      <Icon name={item.icon} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.02em]">{item.title}</span>
                      <span className={`mt-0.5 block text-[14px] text-ink-500`}>{item.subtitle}</span>
                    </span>
                    <span className={`font-mono text-[11px] ${on ? 'text-ink-500' : 'text-ink-300'}`} aria-hidden="true">
                      0{i + 1}
                    </span>
                    {on && auto && !reduce && (
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-ink/5">
                        <motion.span key={active} className="block h-full origin-left bg-ink/40" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 4.2, ease: 'linear' }} />
                      </span>
                    )}
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on ? (
                    <motion.div
                      key="body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.55, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="grid gap-5 px-5 pb-6 sm:grid-cols-[minmax(0,1fr),minmax(0,1.1fr)] sm:px-6">
                        <div className="relative h-36 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2E323B] to-[#1F2228] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-ink/10">
                          <div aria-hidden="true" className="dot-grid-dark absolute inset-0 opacity-70" />
                          <div className="relative h-full p-2">
                            <Visual reduce={reduce} />
                          </div>
                        </div>
                        <ul className="flex flex-wrap content-start gap-2">
                          {item.skills.map((s, k) => (
                            <motion.li
                              key={s}
                              initial={{ opacity: 0, y: 10, scale: 0.9 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ duration: 0.4, ease: EASE, delay: 0.1 + k * 0.04 }}
                              className="rounded-full border border-ink/10 bg-paper-50 px-3 py-1.5 text-[13px] font-medium text-ink-700"
                            >
                              {s}
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  ) : (
                    <ul className="sr-only">
                      {item.skills.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
