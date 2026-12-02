import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import LauraArt from '../../ui/LauraArt';

// Pinned zoom-parallax collage of real project screens. As you scroll, every
// frame scales from the centre at its own rate; the middle one grows until it
// fills the viewport and hands over to the work section. Purely decorative.
const FRAMES = [
  { src: '/projects/fedshield.png', box: 'h-[25vh] w-[25vw]', scale: 4 },
  { src: '/projects/clarifaisql.png', box: '-top-[30vh] left-[6vw] h-[28vh] w-[32vw]', scale: 5 },
  { src: '/projects/saarthi.png', box: '-top-[6vh] -left-[26vw] h-[40vh] w-[20vw]', scale: 6 },
  { src: '/projects/operis.png', box: 'top-[4vh] left-[28vw] h-[26vh] w-[24vw]', scale: 5 },
  { laura: true, box: 'top-[29vh] -left-[6vw] h-[22vh] w-[26vw]', scale: 7 },
];

function Frame({ f, progress, i, reduce }) {
  const scale = useTransform(progress, [0, 1], [1, reduce ? 1 : f.scale]);
  const radius = useTransform(progress, [0, 0.8], [22, i === 0 ? 0 : 22]);
  return (
    <motion.div style={{ scale }} className="absolute inset-0 flex items-center justify-center">
      <motion.div style={{ borderRadius: radius }} className={`relative overflow-hidden bg-ink shadow-float ${f.box}`}>
        {f.laura ? (
          <LauraArt className="h-full w-full" />
        ) : (
          <img src={f.src} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover ${i === 0 ? 'object-left-top' : 'object-top'}`} />
        )}
      </motion.div>
    </motion.div>
  );
}

export default function ZoomGallery() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const veil = useTransform(scrollYProgress, [0.75, 1], [0, 0.35]);

  if (reduce) return null;
  return (
    <section ref={ref} aria-hidden="true" className="relative hidden h-[260vh] lg:block">
      <div className="sticky top-0 h-screen overflow-hidden">
        {FRAMES.map((f, i) => (
          <Frame key={f.src ?? 'laura'} f={f} i={i} progress={scrollYProgress} reduce={reduce} />
        ))}
        <motion.div style={{ opacity: veil }} className="pointer-events-none absolute inset-0 bg-paper" />
      </div>
    </section>
  );
}
