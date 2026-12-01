import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SceneCanvas from './SceneCanvas';
import { buildLaura } from './buildLaura';

// Narration for each lifecycle event emitted by the simulation.
const COPY = {
  interrupt: (e) => ({ tone: 'amber', text: `Client ${e.client}'s upload broke on weak internet — ${e.kept}/6 pieces kept on the server` }),
  resume: (e) => ({ tone: 'cobalt', text: `Decide: #${e.id} is worth finishing → resumed from piece ${e.kept + 1}, not restarted` }),
  drop: (e) => ({ tone: 'amber', text: `Decide: #${e.id} isn't worth the bytes left → abandoned` }),
  norecover: (e) => ({ tone: 'signal', text: `Client ${e.client} is quarantined → its broken upload gets no recovery` }),
  reject: (e) => ({ tone: 'signal', text: `Guardian: #${e.id} shifted classes vs Client ${e.client}'s past → blocked (strike ${e.strike}/2)` }),
  quarantine: (e) => ({ tone: 'signal', text: `Two strikes → Client ${e.client} quarantined` }),
  duplicate: (e) => ({ tone: 'grey', text: `A re-sent copy of #${e.id} was recognised by its Task ID → ignored` }),
  write: (e) => ({ tone: 'emerald', text: `#${e.id} approved → merged into the global model, exactly once` }),
};
const DOT = { amber: 'bg-[#F4B740]', cobalt: 'bg-cobalt', signal: 'bg-signal', emerald: 'bg-emerald-500', grey: 'bg-ink-300' };

const LEGEND = [
  ['bg-cobalt', 'Update piece'],
  ['bg-[#F4B740]', 'Broken upload'],
  ['bg-signal', 'Poisoned update'],
  ['bg-emerald-500', 'Merged'],
];

export default function LauraScene({ onReady }) {
  const [log, setLog] = useState([]);
  const [count, setCount] = useState({ resume: 0, drop: 0, reject: 0, write: 0 });
  const key = useRef(0);

  // Stable across renders so the scene is built once.
  const buildOpts = useMemo(
    () => ({
      onEvent: (e) => {
        const line = COPY[e.type]?.(e);
        if (!line) return;
        key.current += 1;
        const k = key.current;
        setLog([{ k, ...line }]);
        const bucket = e.type === 'norecover' ? 'drop' : e.type;
        if (bucket in { resume: 1, drop: 1, reject: 1, write: 1 }) setCount((c) => ({ ...c, [bucket]: c[bucket] + 1 }));
      },
    }),
    []
  );

  return (
    <div className="flex h-full flex-col">
      {/* toolbar: legend + live counters (kept off the canvas so nothing covers the screens) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white/60 px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {LEGEND.map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5 text-[12px] font-medium text-ink-600">
              <span className={`h-2.5 w-2.5 rounded-[3px] ${c}`} aria-hidden="true" />
              {t}
            </span>
          ))}
        </div>
        <dl className="hidden gap-1 md:flex">
          {[
            ['Resumed', count.resume, 'text-cobalt-600'],
            ['Abandoned', count.drop, 'text-[#B7791F]'],
            ['Blocked', count.reject, 'text-signal-600'],
            ['Merged', count.write, 'text-emerald-700'],
          ].map(([k, v, c]) => (
            <div key={k} className="flex items-baseline gap-1.5 rounded-lg px-2.5 py-1">
              <dd className={`font-display text-lg font-semibold leading-none tabular-nums ${c}`}>{v}</dd>
              <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">{k}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="relative min-h-0 flex-1">
        <SceneCanvas
          build={buildLaura}
          buildOpts={buildOpts}
          onReady={onReady}
          ariaLabel="Interactive 3D simulation of LAURA-FL. Five client machines send model updates as pieces over cables. 1 Track: a ledger rack keeps every piece under a Task ID. 2 Decide: when an upload breaks, a screen weighs the chance it finishes, the chance it passes Guardian and the value of its data against the bytes left, then resumes or abandons it. 3 Guardian: a scanning gate checks every finished update; a poisoned update is blocked and two strikes quarantine the client. 4 Aggregate: approved updates merge into the global model exactly once, and a re-sent copy is ignored."
        />
      </div>

      {/* live narration — a bar under the canvas so it never covers the model */}
      <div className="flex h-12 items-center gap-3 overflow-hidden border-t border-ink/10 bg-white/70 px-4 sm:px-6" aria-live="polite">
        <span className="label shrink-0 text-ink-400">Live</span>
        <AnimatePresence mode="wait" initial={false}>
          {log[0] ? (
            <motion.p
              key={log[0].k}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-ink-700"
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[log[0].tone]}`} aria-hidden="true" />
              <span className="truncate">{log[0].text}</span>
            </motion.p>
          ) : (
            <p className="text-[13px] text-ink-400">Updates are on their way from the clients…</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
