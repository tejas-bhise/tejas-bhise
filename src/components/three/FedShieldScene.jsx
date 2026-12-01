import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SceneCanvas from './SceneCanvas';
import { buildFedShield } from './buildFedShield';

const COPY = {
  broadcast: (e) => ({ tone: 'emerald', text: `Round ${e.round} · the server sends the global model to all 5 clients` }),
  train: () => ({ tone: 'cobalt', text: 'Each client trains on its own data — the data never leaves the machine' }),
  upload: () => ({ tone: 'cobalt', text: 'Clients send back model updates — the poisoned ones look exactly like the honest ones' }),
  trust: (e) => ({ tone: 'emerald', text: `Guardian: client ${e.client} behaves normally on both signals → trusted` }),
  reject: (e) => ({ tone: 'signal', text: `Guardian: client ${e.client} shifts behaviour & gradients (${e.attack}) → rejected` }),
  merge: (e) => ({ tone: 'emerald', text: `Client ${e.client}'s update is merged into the global model` }),
  aggregate: (e) => ({ tone: 'emerald', text: `Round ${e.round} done · ${e.merged} trusted updates merged, ${e.rejected} blocked before aggregation` }),
};
const DOT = { signal: 'bg-signal', cobalt: 'bg-cobalt', emerald: 'bg-emerald-500' };
const LEGEND = [
  ['bg-emerald-500', 'Global model'],
  ['bg-cobalt', 'Client update'],
  ['bg-signal', 'Poisoned (caught)'],
];

export default function FedShieldScene({ onReady }) {
  const [line, setLine] = useState(null);
  const key = useRef(0);
  const buildOpts = useMemo(
    () => ({
      onEvent: (e) => {
        const l = COPY[e.type]?.(e);
        if (!l) return;
        key.current += 1;
        setLine({ k: key.current, ...l });
      },
    }),
    []
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-ink/10 bg-white/60 px-4 py-2.5 sm:px-6">
        {LEGEND.map(([c, t]) => (
          <span key={t} className="flex items-center gap-1.5 text-[12px] font-medium text-ink-600">
            <span className={`h-2.5 w-2.5 rounded-[3px] ${c}`} aria-hidden="true" />
            {t}
          </span>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">
        <SceneCanvas
          build={buildFedShield}
          buildOpts={buildOpts}
          onReady={onReady}
          ariaLabel="Animated FedShield federated round: the server broadcasts the global model to five clients, each trains on local data, all send similar-looking updates; the Guardian gate checks behavioural shift on SVHN and last-layer gradients, rejects the two poisoned updates and merges only trusted ones into the global model"
        />
      </div>
      <div className="flex h-12 items-center gap-3 overflow-hidden border-t border-ink/10 bg-white/70 px-4 sm:px-6" aria-live="polite">
        <span className="label shrink-0 text-ink-400">Live</span>
        <AnimatePresence mode="wait" initial={false}>
          {line ? (
            <motion.p
              key={line.k}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-ink-700"
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[line.tone]}`} aria-hidden="true" />
              <span className="truncate">{line.text}</span>
            </motion.p>
          ) : (
            <p className="text-[13px] text-ink-400">Starting a federated round…</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
