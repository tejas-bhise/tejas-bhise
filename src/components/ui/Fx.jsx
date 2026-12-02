import { Fragment, useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { EASE, VIEWPORT, hasFinePointer } from '../../lib/motion';

// ─────────────────────────────────────────────────────────────
// Small visual primitives shared across sections. None of them
// change copy: duplicates are aria-hidden, text stays real text.
// ─────────────────────────────────────────────────────────────

// Label that rolls up on hover (place inside a `.group` element, e.g. a button).
export function RollText({ children, className = '' }) {
  return (
    <span className={`roll ${className}`}>
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

// Writes the pointer position into --mx / --my (for spotlight and glow borders).
export const trackPointer = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

// Card that tilts in 3D toward the pointer (fine pointers only), with spotlight vars.
export function TiltCard({ as = 'div', max = 6, className = '', style, children, onPointerMove, ...rest }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), { stiffness: 160, damping: 20 });
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), { stiffness: 160, damping: 20 });
  const Comp = motion[as] ?? motion.div;

  const move = (e) => {
    trackPointer(e);
    onPointerMove?.(e);
    if (reduce || !hasFinePointer()) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const leave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <Comp
      onPointerMove={move}
      onPointerLeave={leave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100, ...style }}
      className={className}
      {...rest}
    >
      {children}
    </Comp>
  );
}

// Animates the first number in a string (e.g. "2.9%", "30/30", "0 MB") when it scrolls into view.
export function CountUp({ value, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, VIEWPORT);
  const reduce = useReducedMotion();
  const m = String(value).match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const [shown, setShown] = useState(m ? `${m[1]}0${m[3]}` : value);

  useEffect(() => {
    if (!m) return undefined;
    if (!inView) return undefined;
    if (reduce) {
      setShown(value);
      return undefined;
    }
    const target = parseFloat(m[2]);
    const decimals = (m[2].split('.')[1] || '').length;
    const ctrl = animate(0, target, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => setShown(`${m[1]}${v.toFixed(decimals)}${m[3]}`),
    });
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}

// Per-letter cinematic rise for display words. Letters stay one accessible word.
export function SplitChars({ text, className = '', delay = 0, stagger = 0.035, onMount = false }) {
  const words = text.split(' ');
  const trigger = onMount ? { initial: 'hidden', animate: 'visible' } : { initial: 'hidden', whileInView: 'visible', viewport: VIEWPORT };
  let n = 0;
  return (
    <motion.span
      className={className}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      {...trigger}
    >
      <span className="sr-only">{text}</span>
      {words.map((w, wi) => (
        <Fragment key={wi}>
          <span aria-hidden="true" className="char-wave inline-block whitespace-nowrap">
            {[...w].map((ch) => {
              n += 1;
              return (
                <span key={n} className="inline-block overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom">
                  <motion.span
                    className="inline-block origin-bottom-left"
                    variants={{
                      hidden: { y: '110%', rotate: 8 },
                      visible: { y: '0%', rotate: 0, transition: { duration: 0.9, ease: EASE } },
                    }}
                  >
                    {ch}
                  </motion.span>
                </span>
              );
            })}
          </span>
          {wi < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </motion.span>
  );
}

// Fixed, very soft drifting light behind the page content.
export function AmbientBackdrop() {
  return (
    <div aria-hidden="true" className="perf-heavy grain pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="ambient-blob -left-[12vw] top-[8vh] h-[60vmax] w-[60vmax] bg-[radial-gradient(closest-side,rgba(229,69,44,0.055),transparent)]" />
      <div
        className="ambient-blob -right-[18vw] top-[40vh] h-[70vmax] w-[70vmax] bg-[radial-gradient(closest-side,rgba(47,75,255,0.05),transparent)]"
        style={{ animationDelay: '-12s', animationDuration: '34s' }}
      />
    </div>
  );
}

// Scroll-driven reading reveal: each word brightens from a muted tone to full
// ink, in reading order, as the block crosses the viewport (opacity only).
function ScrollWord({ progress, range, children }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return <motion.span style={{ opacity }}>{children}</motion.span>;
}

export function ScrollWords({ text, as: Tag = 'p', className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.88', 'end 0.55'] });
  const words = text.split(' ');
  if (reduce) return <Tag className={className}>{text}</Tag>;
  return (
    <Tag ref={ref} className={className}>
      <span>
        {words.map((w, i) => {
          const start = i / words.length;
          return (
            <Fragment key={i}>
              <ScrollWord progress={scrollYProgress} range={[start, start + 1.5 / words.length]}>
                {w}
              </ScrollWord>
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          );
        })}
      </span>
    </Tag>
  );
}

// Drifting dust motes (canvas) — rises slowly, twinkles; pauses off-screen.
export function Particles({ count = 46, color = '229,69,44', className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduce) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const dots = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.4,
      vx: (Math.random() - 0.5) * 0.00012,
      vy: -Math.random() * 0.00028 - 0.00006,
      a: Math.random() * 0.45 + 0.12,
      tw: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    let running = false;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(50, now - last);
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.tw += dt * 0.002;
        if (d.y < -0.02) {
          d.y = 1.02;
          d.x = Math.random();
        }
        if (d.x < -0.02) d.x = 1.02;
        if (d.x > 1.02) d.x = -0.02;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${d.a * (0.6 + 0.4 * Math.sin(d.tw))})`;
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [count, color, reduce]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

// ── Hand-drawn touches ──────────────────────────────────────────────────────
// A rough marker underline that draws itself when it scrolls into view.
export function Scribble({ className = '', color = '#E5452C', delay = 0.4 }) {
  const reduce = useReducedMotion();
  return (
    <svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className={`pointer-events-none absolute left-0 w-full ${className}`}>
      <motion.path
        d="M3 15 C 60 7, 120 5, 180 9 S 270 16, 297 8"
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1], delay }}
      />
      <motion.path
        d="M20 20 C 90 15, 170 14, 250 17"
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.55"
        initial={{ pathLength: reduce ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1], delay: delay + 0.5 }}
      />
    </svg>
  );
}

// A loose hand-drawn arrow (points right by default; flip with `flip`).
export function HandArrow({ className = '', flip = false, delay = 0.6 }) {
  const reduce = useReducedMotion();
  const draw = (d) => ({ initial: { pathLength: reduce ? 1 : 0 }, whileInView: { pathLength: 1 }, viewport: { once: true }, transition: { duration: 0.8, ease: [0.65, 0, 0.35, 1], delay: d } });
  return (
    <svg aria-hidden="true" viewBox="0 0 90 60" className={`pointer-events-none ${flip ? '-scale-x-100' : ''} ${className}`}>
      <motion.path d="M4 48 C 22 54, 46 50, 60 34 C 68 25, 72 16, 74 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" {...draw(delay)} />
      <motion.path d="M64 14 L 74 6 L 80 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" {...draw(delay + 0.6)} />
    </svg>
  );
}
