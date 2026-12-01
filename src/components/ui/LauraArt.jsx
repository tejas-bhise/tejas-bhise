import { motion, useReducedMotion } from 'framer-motion';

// Visual for LAURA-FL (no product screenshot): the four steps from the README —
// Track → Decide → Validate → Aggregate — as glowing nodes on a live wire.
// One upload breaks and is resumed at Decide; one poisoned update is stopped at
// Validate. Numbers are the project's headline results.
const STEPS = [
  { k: 'TRACK', x: 92 },
  { k: 'DECIDE', x: 244 },
  { k: 'VALIDATE', x: 396 },
  { k: 'AGGREGATE', x: 548 },
];
const Y = 168;

function Glyph({ i }) {
  // simple line icons drawn around (0,0)
  const s = { stroke: 'currentColor', strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (i === 0)
    return (
      <g {...s}>
        <rect x="-11" y="-12" width="22" height="24" rx="4" />
        <path d="M-5 -4 H5 M-5 2 H5 M-5 8 H1" />
      </g>
    );
  if (i === 1)
    return (
      <g {...s}>
        <path d="M-12 -6 L0 -12 L12 -6 M0 -12 V12 M-8 12 H8" />
        <path d="M-12 -6 L-16 4 H-8 Z M12 -6 L8 4 H16 Z" />
      </g>
    );
  if (i === 2)
    return (
      <g {...s}>
        <path d="M0 -13 L11 -8 V1 C11 7 6 11 0 13 C-6 11 -11 7 -11 1 V-8 Z" />
        <path d="M-5 0 L-1 4 L6 -4" />
      </g>
    );
  return (
    <g {...s}>
      <circle cx="0" cy="0" r="12" />
      <path d="M-12 0 H12 M0 -12 C6 -6 6 6 0 12 C-6 6 -6 -6 0 -12" />
    </g>
  );
}

export default function LauraArt({ className = '' }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative overflow-hidden bg-paper-50 bg-[radial-gradient(ellipse_60%_80%_at_10%_0%,rgba(229,69,44,0.10),transparent_70%),radial-gradient(ellipse_60%_80%_at_95%_100%,rgba(47,75,255,0.10),transparent_70%)] ${className}`}>
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label="LAURA-FL: track, decide, validate, aggregate — a broken upload is resumed and a poisoned update is blocked"
      >
        <defs>
          <radialGradient id="la-glow-a" cx="0.15" cy="0.1" r="0.6">
            <stop offset="0" stopColor="#E5452C" stopOpacity="0.10" />
            <stop offset="1" stopColor="#E5452C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="la-glow-b" cx="0.9" cy="0.95" r="0.6">
            <stop offset="0" stopColor="#2F4BFF" stopOpacity="0.10" />
            <stop offset="1" stopColor="#2F4BFF" stopOpacity="0" />
          </radialGradient>
          <pattern id="la-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="rgba(16,18,23,0.09)" />
          </pattern>
          <linearGradient id="la-wire" x1="0" x2="1">
            <stop offset="0" stopColor="#2F4BFF" />
            <stop offset="0.65" stopColor="#E5452C" />
            <stop offset="1" stopColor="#10B981" />
          </linearGradient>
          <filter id="la-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <rect width="640" height="360" fill="url(#la-dots)" />
        <rect width="640" height="360" fill="url(#la-glow-a)" />
        <rect width="640" height="360" fill="url(#la-glow-b)" />

        <text x="40" y="54" fill="rgba(16,18,23,0.45)" className="font-mono text-[12px] uppercase tracking-[0.18em]">
          one record per update · exactly once
        </text>

        {/* wire */}
        <line x1={STEPS[0].x} x2={STEPS[3].x} y1={Y} y2={Y} stroke="rgba(16,18,23,0.07)" strokeWidth="6" strokeLinecap="round" />
        <line x1={STEPS[0].x} x2={STEPS[3].x} y1={Y} y2={Y} stroke="url(#la-wire)" strokeWidth="2" strokeDasharray="3 7" className={reduce ? '' : 'animate-flow'} />

        {/* break spark between Track and Decide */}
        {!reduce && (
          <motion.g animate={{ opacity: [0, 0, 1, 1, 0] }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.25, 0.3, 0.5, 0.56] }}>
            <circle cx="168" cy={Y} r="11" fill="#D99A1E" opacity="0.35" filter="url(#la-blur)" />
            <path d={`M163 ${Y - 9} L170 ${Y - 1} L165 ${Y + 1} L172 ${Y + 9}`} stroke="#D99A1E" strokeWidth="2" fill="none" strokeLinecap="round" />
          </motion.g>
        )}

        {/* nodes */}
        {STEPS.map((s, i) => {
          const accent = i === 2 ? '#E5452C' : i === 3 ? '#10B981' : '#2F4BFF';
          return (
            <g key={s.k} transform={`translate(${s.x} ${Y})`}>
              <motion.circle
                r="40"
                fill={accent}
                opacity="0.16"
                filter="url(#la-blur)"
                animate={reduce ? undefined : { opacity: [0.08, 0.28, 0.08] }}
                transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.45 }}
              />
              <rect x="-34" y="-34" width="68" height="68" rx="18" fill="#FFFFFF" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
              <g style={{ color: accent }}>
                <Glyph i={i} />
              </g>
              <text y="62" textAnchor="middle" fill="rgba(16,18,23,0.7)" className="font-mono text-[12px] tracking-[0.16em]">
                {i + 1} · {s.k}
              </text>
            </g>
          );
        })}

        {/* traffic */}
        {!reduce && (
          <>
            {/* honest update travels all the way and merges */}
            <motion.circle
              r="6"
              cy={Y}
              fill="#2F4BFF"
              animate={{ cx: [STEPS[0].x, STEPS[3].x], opacity: [0, 1, 1, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', times: [0, 0.1, 0.9, 1] }}
            />
            {/* broken upload: pauses amber before Decide, then resumes */}
            <motion.circle
              r="6"
              cy={Y}
              animate={{
                cx: [STEPS[0].x, 168, 168, STEPS[3].x],
                fill: ['#2F4BFF', '#D99A1E', '#D99A1E', '#2F4BFF'],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', times: [0, 0.28, 0.55, 1] }}
            />
            {/* poisoned update bounces off Validate */}
            <motion.circle
              r="6"
              fill="#E5452C"
              animate={{ cx: [STEPS[1].x, STEPS[2].x - 40, STEPS[2].x - 52], cy: [Y, Y, Y + 46], opacity: [0, 1, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeIn', delay: 1.1 }}
            />
          </>
        )}

        {/* headline results */}
        <g transform="translate(40 300)">
          <rect width="214" height="34" rx="17" fill="#FFFFFF" stroke="rgba(16,18,23,0.12)" />
          <text x="16" y="22" fill="#E5452C" className="font-mono text-[13px] font-bold">
            2.9%
          </text>
          <text x="62" y="22" fill="rgba(16,18,23,0.65)" className="font-mono text-[11.5px]">
            backdoor success
          </text>
        </g>
        <g transform="translate(266 300)">
          <rect width="230" height="34" rx="17" fill="#FFFFFF" stroke="rgba(16,18,23,0.12)" />
          <text x="16" y="22" fill="#10B981" className="font-mono text-[13px] font-bold">
            30/30
          </text>
          <text x="70" y="22" fill="rgba(16,18,23,0.65)" className="font-mono text-[11.5px]">
            attackers caught
          </text>
        </g>
      </svg>
    </div>
  );
}
