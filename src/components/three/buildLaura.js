// ─────────────────────────────────────────────────────────────────────────────
// LAURA-FL — a realistic, narrated simulation of the method (from the README).
// Left → right:
//   Clients (edge machines; their data stays local) send a model update over a
//   cable as 6 pieces →
//   (four wall screens, one per step, explain each decision live)
//   1 · Track    a ledger rack keeps every piece under the update's Task ID
//   2 · Decide   when an upload breaks, the server weighs
//                P(finish) × P(passes Guardian) × value − cost of bytes left and
//                resumes from the kept pieces, or abandons
//   3 · Guardian scans every finished update (resumed ones too): size check,
//                class shift vs the client's own past, registered sample count.
//                Two strikes → quarantine and no more upload recovery
//   4 · Aggregate approved updates merge into the global model exactly once; a
//                re-sent copy is recognised by its Task ID and ignored
// Three wall screens explain each decision live.
// ─────────────────────────────────────────────────────────────────────────────
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { addPlinth, createStage, rbox, std } from './stage';

const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const UI = {
  bg: '#0D1016',
  white: '#EEF0F4',
  grey: '#9098A8',
  dim: '#4A5162',
  cobalt: '#8C9BFF',
  emerald: '#3DDC97',
  amber: '#F6C453',
  signal: '#FF7A5C',
};
const COL = {
  packet: new Color('#5468FF'),
  amber: new Color('#F4B740'),
  signal: new Color('#E5452C'),
  emerald: new Color('#10B981'),
  idle: new Color('#7E8796'),
  grey: new Color('#A3AAB6'),
  white: new Color('#FFFFFF'),
  cable: new Color('#2A2E36'),
  cableQ: new Color('#6B2418'),
  block: new Color('#3D56FF'),
};

const N = 5;
const PIECES = 6;
const CLIENT_X = -4.25;
const CLIENT_Z = [-2.1, -1.05, 0, 1.05, 2.1];
const RACK = new Vector3(-2.05, 0, 0.45);
const BELT = { x0: -1.35, x1: 2.95, z: 0.45, top: 0.205 };
const GATE_X = 0.8;
const BIN = new Vector3(1.4, 0, 2.2);
const DOME = new Vector3(3.85, 0, 0.45);
const BLOCK_Y = BELT.top + 0.19;
const SPEED = 0.85;

// One simulated "story" that loops: honest uploads, a broken upload worth
// resuming (rare-data client on weak Wi-Fi), one not worth it, an attacker
// caught twice and quarantined, a re-sent copy, and a quarantined client
// losing its recovery rights.
const SCRIPT = [
  [0, 'ok'],
  [4, 'resume'],
  [1, 'poison'],
  [2, 'ok'],
  [3, 'abandon'],
  [0, 'duplicate'],
  [1, 'poison'],
  [4, 'resume'],
  [1, 'broken'],
  [2, 'ok'],
  [3, 'ok'],
];
const CLICK_KIND = ['ok', 'poison', 'ok', 'abandon', 'resume'];

// ── screen drawing ───────────────────────────────────────────────────────────
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function makeScreen() {
  const cv = document.createElement('canvas');
  cv.width = 720;
  cv.height = 420;
  const g = cv.getContext('2d');
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return { g, tex };
}

function frameScreen(s, step, title, color, sub) {
  const { g } = s;
  g.fillStyle = UI.bg;
  g.fillRect(0, 0, 720, 420);
  const grd = g.createLinearGradient(0, 0, 720, 420);
  grd.addColorStop(0, 'rgba(140,155,255,0.08)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 720, 420);
  g.textBaseline = 'middle';
  g.font = `700 24px ${MONO}`;
  const label = `${step} · ${title}`;
  const w = g.measureText(label).width + 28;
  g.fillStyle = color;
  rr(g, 28, 24, w, 40, 20);
  g.fill();
  g.fillStyle = UI.bg;
  g.fillText(label, 42, 45);
  g.fillStyle = UI.grey;
  g.font = `500 21px ${MONO}`;
  g.fillText(sub, 28 + w + 16, 45);
  g.textBaseline = 'alphabetic';
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(28, 82);
  g.lineTo(692, 82);
  g.stroke();
}

const STATE = {
  up: ['UPLOADING', UI.cobalt],
  broken: ['BROKEN · KEPT', UI.amber],
  resuming: ['RESUMING', UI.cobalt],
  abandoned: ['ABANDONED', UI.amber],
  norec: ['NO RECOVERY', UI.signal],
  checking: ['VALIDATING', UI.white],
  blocked: ['BLOCKED', UI.signal],
  merged: ['MERGED ×1', UI.emerald],
  dup: ['COPY · IGNORED', UI.grey],
};
const PIECE_COL = { broken: UI.amber, abandoned: UI.amber, blocked: UI.signal, norec: UI.signal, merged: UI.emerald, dup: UI.grey };

function drawLedger(s, rows) {
  frameScreen(s, '1', 'TRACK', UI.cobalt, 'ledger · crash-safe');
  const { g } = s;
  g.font = `600 19px ${MONO}`;
  g.fillStyle = UI.dim;
  [['TASK ID', 28], ['CLIENT', 150], ['PIECES', 262], ['STATE', 470]].forEach(([t, x]) => g.fillText(t, x, 120));
  if (!rows.length) {
    g.fillStyle = UI.grey;
    g.font = `500 24px ${MONO}`;
    g.fillText('Waiting for the first update…', 28, 196);
  }
  rows.slice(0, 5).forEach((r, i) => {
    const y = 174 + i * 50;
    if (i === 0) {
      g.fillStyle = 'rgba(255,255,255,0.05)';
      rr(g, 16, y - 35, 688, 48, 10);
      g.fill();
    }
    const [txt, col] = STATE[r.state];
    g.font = `700 28px ${MONO}`;
    g.fillStyle = UI.white;
    g.fillText(`#${r.id}`, 28, y);
    g.font = `600 26px ${MONO}`;
    g.fillStyle = UI.grey;
    g.fillText(`C${r.client + 1}`, 150, y);
    for (let k = 0; k < PIECES; k++) {
      g.fillStyle = k < r.kept ? PIECE_COL[r.state] ?? UI.cobalt : '#252A35';
      rr(g, 262 + k * 32, y - 22, 24, 24, 5);
      g.fill();
    }
    g.font = `700 23px ${MONO}`;
    g.fillStyle = col;
    g.fillText(txt, 470, y);
  });
  s.tex.needsUpdate = true;
}

function drawDecide(s, d) {
  frameScreen(s, '2', 'DECIDE', UI.amber, 'when an upload breaks');
  const { g } = s;
  if (!d) {
    g.fillStyle = UI.grey;
    g.font = `500 24px ${MONO}`;
    g.fillText('Resume a broken upload only if', 28, 146);
    g.fillStyle = UI.white;
    g.font = `600 25px ${MONO}`;
    g.fillText('P(finish) × P(passes Guardian)', 28, 200);
    g.fillText('× value of its data', 28, 240);
    g.fillText('− cost of the bytes left  >  0', 28, 280);
    g.fillStyle = UI.dim;
    g.font = `500 21px ${MONO}`;
    g.fillText('waiting for a broken upload…', 28, 370);
    s.tex.needsUpdate = true;
    return;
  }
  g.fillStyle = UI.white;
  g.font = `700 25px ${MONO}`;
  g.fillText(`#${d.id} · Client ${d.c + 1} · ${d.kept}/${PIECES} pieces kept`, 28, 128);
  if (d.verdict === 'norec') {
    g.fillStyle = UI.grey;
    g.font = `500 24px ${MONO}`;
    g.fillText('Client has 2 strikes from Guardian', 28, 200);
    g.fillText('→ quarantined: no recovery rights', 28, 240);
  } else {
    const lines = [
      ['P(finish in time)', d.pf],
      ['× P(passes Guardian)', d.pp],
      [`× data value${d.rare ? ' (rare data)' : ''}`, d.v],
      ['− cost of bytes left', d.cost],
    ];
    lines.forEach(([k, v], i) => {
      if (i >= d.reveal) return;
      const y = 180 + i * 40;
      g.font = `500 23px ${MONO}`;
      g.fillStyle = UI.grey;
      g.fillText(k, 28, y);
      g.font = `700 24px ${MONO}`;
      g.fillStyle = UI.white;
      g.textAlign = 'right';
      g.fillText(v.toFixed(2), 692, y);
      g.textAlign = 'left';
    });
  }
  if (d.reveal >= 5) {
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.beginPath();
    g.moveTo(28, 340);
    g.lineTo(692, 340);
    g.stroke();
    const val = d.pf * d.pp * d.v - d.cost;
    const [txt, col] =
      d.verdict === 'resume'
        ? [`= +${val.toFixed(2)}  →  RESUME`, UI.cobalt]
        : d.verdict === 'abandon'
          ? [`= −${Math.abs(val).toFixed(2)}  →  ABANDON`, UI.amber]
          : ['→  NO RECOVERY', UI.signal];
    g.font = `800 34px ${MONO}`;
    g.fillStyle = col;
    g.fillText(txt, 28, 390);
  }
  s.tex.needsUpdate = true;
}

function drawGuardian(s, gd, strikes, quarantined) {
  frameScreen(s, '3', 'VALIDATE', UI.signal, 'Guardian · every update');
  const { g } = s;
  if (!gd) {
    g.fillStyle = UI.grey;
    g.font = `500 24px ${MONO}`;
    g.fillText('Scanning each finished update —', 28, 146);
    g.fillText('resumed ones included.', 28, 186);
  } else {
    g.fillStyle = UI.white;
    g.font = `700 25px ${MONO}`;
    g.fillText(`#${gd.id} · Client ${gd.c + 1}`, 28, 128);
    [
      ['size check', true],
      ['class shift vs its own past', !gd.poison],
      ['registered sample count', true],
    ].forEach(([k, ok], i) => {
      if (i >= gd.reveal) return;
      const y = 176 + i * 40;
      g.font = `500 23px ${MONO}`;
      g.fillStyle = UI.grey;
      g.fillText(k, 28, y);
      g.font = `800 24px ${MONO}`;
      g.fillStyle = ok ? UI.emerald : UI.signal;
      g.textAlign = 'right';
      g.fillText(ok ? 'PASS' : 'FAIL', 692, y);
      g.textAlign = 'left';
    });
    if (gd.reveal >= 4) {
      g.font = `800 32px ${MONO}`;
      g.fillStyle = gd.poison ? UI.signal : UI.emerald;
      g.fillText(gd.poison ? (gd.q ? 'BLOCKED · QUARANTINED' : `BLOCKED · STRIKE ${gd.strike}/2`) : 'APPROVED', 28, 318);
    }
  }
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.beginPath();
  g.moveTo(28, 350);
  g.lineTo(692, 350);
  g.stroke();
  g.font = `600 18px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText('STRIKES', 28, 392);
  for (let c = 0; c < N; c++) {
    const x = 128 + c * 114;
    g.font = `700 20px ${MONO}`;
    g.fillStyle = quarantined[c] ? UI.signal : UI.grey;
    g.fillText(`C${c + 1}`, x, 392);
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      g.arc(x + 48 + k * 20, 385, 7, 0, Math.PI * 2);
      if (k < strikes[c]) {
        g.fillStyle = UI.signal;
        g.fill();
      } else {
        g.strokeStyle = UI.dim;
        g.lineWidth = 2;
        g.stroke();
      }
    }
  }
  s.tex.needsUpdate = true;
}

function drawAggregate(s, a) {
  frameScreen(s, '4', 'AGGREGATE', UI.emerald, 'global model');
  const { g } = s;
  g.font = `600 20px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText('MERGED INTO THE MODEL', 28, 122);
  g.font = `800 92px ${MONO}`;
  g.fillStyle = UI.white;
  g.fillText(String(a.merged).padStart(2, '0'), 28, 212);
  g.font = `600 22px ${MONO}`;
  g.fillStyle = UI.emerald;
  g.fillText(a.last ? `last: #${a.last} · exactly once` : 'only approved updates', 28, 250);
  [
    ['counted twice', '0', UI.emerald],
    ['re-sent copies ignored', String(a.dups), UI.grey],
    ['quarantined clients', a.q.length ? a.q.map((c) => `C${c + 1}`).join(' ') : '—', a.q.length ? UI.signal : UI.grey],
  ].forEach(([k, v, col], i) => {
    const y = 302 + i * 38;
    g.font = `500 22px ${MONO}`;
    g.fillStyle = UI.grey;
    g.fillText(k, 28, y);
    g.font = `800 23px ${MONO}`;
    g.fillStyle = col;
    g.textAlign = 'right';
    g.fillText(v, 692, y);
    g.textAlign = 'left';
  });
  s.tex.needsUpdate = true;
}

// ── scene ───────────────────────────────────────────────────────────────────
export function buildLaura(canvas, opts) {
  const emit = opts.onEvent || (() => {});
  const S = createStage(canvas, {
    ...opts,
    cameraPos: [0.4, 7.6, 10.8],
    lookAt: [-0.1, 0.45, 0],
    fit: { min: 6.3, k: 12.2 },
    sunPos: [-3, 12, 7],
  });
  const { world } = S;
  const PW = 10.8;
  const PD = 6.4;
  addPlinth(world, PW, PD);

  const alu = std(new Color('#DCDFE5'), { roughness: 0.38, metalness: 0.3 });
  const aluDark = std(new Color('#A4AAB4'), { roughness: 0.42, metalness: 0.35 });
  const black = std(new Color('#17191F'), { roughness: 0.45, metalness: 0.25 });
  const shadow = (o) =>
    o.traverse((m) => {
      if (m.isMesh && !m.userData.noShadow) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  const glow = (color) => new MeshBasicMaterial({ color: new Color(color), toneMapped: false });

  // floor grid, engraved
  {
    const pts = [];
    for (let x = -PW / 2 + 0.6; x <= PW / 2 - 0.6 + 1e-6; x += 0.6) pts.push(x, 0.002, -PD / 2 + 0.4, x, 0.002, PD / 2 - 0.4);
    for (let z = -PD / 2 + 0.4; z <= PD / 2 - 0.4 + 1e-6; z += 0.6) pts.push(-PW / 2 + 0.6, 0.002, z, PW / 2 - 0.6, 0.002, z);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts, 3));
    world.add(new LineSegments(g, new LineBasicMaterial({ color: 0x101217, transparent: true, opacity: 0.045 })));
  }

  // ── wall screens ─────────────────────────────────────────────────────────
  const scrLedger = makeScreen();
  const scrDecide = makeScreen();
  const scrGuard = makeScreen();
  const scrAgg = makeScreen();
  const monitor = (x, s) => {
    const W = 1.98;
    const H = 1.155;
    const g = new Group();
    const base = new Mesh(rbox(0.72, 0.04, 0.42, 0.02), aluDark);
    base.position.y = 0.02;
    g.add(base);
    const neck = new Mesh(rbox(0.1, 0.62, 0.06, 0.02), aluDark);
    neck.position.set(0, 0.33, -0.08);
    g.add(neck);
    const head = new Group();
    head.position.y = 0.62 + H / 2;
    head.rotation.x = -0.3;
    const bezel = new Mesh(rbox(W + 0.1, H + 0.1, 0.07, 0.03), black);
    head.add(bezel);
    const scr = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ map: s.tex, toneMapped: false }));
    scr.position.z = 0.037;
    scr.userData.noShadow = true;
    head.add(scr);
    g.add(head);
    g.position.set(x, 0, -2.4);
    shadow(g);
    world.add(g);
  };
  monitor(-2.35, scrLedger);
  monitor(-0.2, scrDecide);
  monitor(1.95, scrGuard);
  monitor(4.1, scrAgg);

  // ── clients ──────────────────────────────────────────────────────────────
  const clients = [];
  for (let i = 0; i < N; i++) {
    const z = CLIENT_Z[i];
    const g = new Group();
    const body = new Mesh(rbox(0.52, 0.82, 0.64, 0.05), alu);
    body.position.y = 0.41;
    g.add(body);
    const face = new Mesh(rbox(0.03, 0.72, 0.54, 0.02), black);
    face.position.set(0.262, 0.41, 0);
    g.add(face);
    const vent = new MeshBasicMaterial({ color: '#2C3039' });
    for (let k = 0; k < 4; k++) {
      const v = new Mesh(new BoxGeometry(0.01, 0.022, 0.4), vent);
      v.position.set(0.28, 0.14 + k * 0.06, 0);
      v.userData.noShadow = true;
      g.add(v);
    }
    const ledMat = glow('#7E8796');
    const led = new Mesh(new BoxGeometry(0.012, 0.035, 0.38), ledMat);
    led.position.set(0.282, 0.64, 0);
    led.userData.noShadow = true;
    g.add(led);
    // the client's local data (stays on the machine)
    const dataCol = i === 4 ? '#B79CFF' : '#E9ECF2';
    for (let k = 0; k < 3; k++) {
      const disk = new Mesh(new CylinderGeometry(0.15, 0.15, 0.045, 28), std(new Color(dataCol), { roughness: 0.4, metalness: 0.15 }));
      disk.position.set(-0.04, 0.85 + k * 0.055, 0.02);
      g.add(disk);
    }
    // weak Wi-Fi antenna on the rare-data client
    const arcs = [];
    if (i === 4) {
      const mast = new Mesh(new CylinderGeometry(0.012, 0.012, 0.36, 8), black);
      mast.position.set(0.12, 0.98, -0.22);
      g.add(mast);
      [0.07, 0.13, 0.19].forEach((r) => {
        const m = new MeshBasicMaterial({ color: COL.amber.clone(), transparent: true, toneMapped: false });
        const a = new Mesh(new TorusGeometry(r, 0.011, 6, 20, Math.PI / 2), m);
        a.position.set(0.12, 1.18, -0.22);
        a.rotation.set(0, Math.PI / 2, Math.PI / 4);
        a.userData.noShadow = true;
        g.add(a);
        arcs.push(m);
      });
    }
    // quarantine cage + beacon (hidden until two strikes)
    const cageMat = new MeshBasicMaterial({ color: COL.signal, transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide });
    const cageGeo = new BoxGeometry(0.86, 1.3, 0.96);
    const cage = new Mesh(cageGeo, cageMat);
    cage.position.y = 0.65;
    cage.visible = false;
    cage.userData.noShadow = true;
    g.add(cage);
    const cageEdges = new LineSegments(new EdgesGeometry(cageGeo), new LineBasicMaterial({ color: COL.signal }));
    cageEdges.position.y = 0.65;
    cageEdges.visible = false;
    g.add(cageEdges);
    const beaconMat = glow('#C9CDD4');
    const beacon = new Mesh(new CylinderGeometry(0.05, 0.06, 0.06, 16), beaconMat);
    beacon.position.set(0.16, 0.85, 0.24);
    g.add(beacon);

    const dx = RACK.x - CLIENT_X;
    const dz = RACK.z - z;
    g.rotation.y = Math.atan2(-dz, dx) * 0.6;
    g.position.set(CLIENT_X, 0, z);
    const labels = ['Client 1', 'Client 2 · secretly an attacker', 'Client 3', 'Client 4', 'Client 5 · rare data, weak Wi-Fi'];
    S.register(g, `client-${i}`, {
      text: labels[i],
      hoverOnly: i !== 4,
      below: i === 4,
      offset: i === 4 ? new Vector3(0, 0, 0.55) : new Vector3(0, 1.35, 0),
      tone: i === 1 ? 'signal' : 'ink',
      onClick: () => queue.push({ at: T, c: i, kind: CLICK_KIND[i] }),
    });
    clients.push({ g, ledMat, arcs, cage, cageEdges, beaconMat });
  }
  S.anchor(clients[0].g, 'clients-cap', { text: 'Clients · data stays local', offset: new Vector3(0, 1.4, 0) });

  // ── cables ───────────────────────────────────────────────────────────────
  const curves = [];
  const cableMats = [];
  const sparks = [];
  for (let i = 0; i < N; i++) {
    const z = CLIENT_Z[i];
    const iz = RACK.z + (i - 2) * 0.11;
    const curve = new CatmullRomCurve3([
      new Vector3(CLIENT_X + 0.3, 0.14, z),
      new Vector3(CLIENT_X + 0.62, 0.035, z * 0.92),
      new Vector3(-3.15, 0.035, z * 0.5 + iz * 0.5),
      new Vector3(RACK.x - 0.9, 0.035, iz),
      new Vector3(RACK.x - 0.64, 0.12, iz),
      new Vector3(RACK.x - 0.53, 0.3, iz),
    ]);
    curves.push(curve);
    const mat = std(COL.cable.clone(), { roughness: 0.5, metalness: 0.1, emissive: new Color('#000000') });
    cableMats.push(mat);
    const tube = new Mesh(new TubeGeometry(curve, 72, 0.028, 8, false), mat);
    tube.castShadow = true;
    world.add(tube);
    // connector at the rack
    const plug = new Mesh(rbox(0.08, 0.07, 0.07, 0.015), black);
    plug.position.set(RACK.x - 0.56, 0.3, iz);
    world.add(plug);
    // break spark (hidden)
    const sp = new Group();
    const coreMat = new MeshBasicMaterial({ color: COL.amber.clone(), transparent: true, toneMapped: false });
    const core = new Mesh(new SphereGeometry(0.07, 14, 10), coreMat);
    const ringMat = new MeshBasicMaterial({ color: COL.amber.clone(), transparent: true, toneMapped: false, side: DoubleSide });
    const ring = new Mesh(new TorusGeometry(0.13, 0.012, 6, 32), ringMat);
    ring.rotation.x = Math.PI / 2;
    sp.add(core, ring);
    const p = curve.getPointAt(0.5);
    sp.position.set(p.x, p.y + 0.08, p.z);
    sp.visible = false;
    world.add(sp);
    sparks.push({ g: sp, core, ring, coreMat, ringMat, t: 0 });
  }

  // ── 1 · Track: ledger rack ───────────────────────────────────────────────
  const rackLeds = [];
  {
    const rack = new Group();
    const body = new Mesh(rbox(1.05, 1.08, 1.0, 0.05), alu);
    body.position.y = 0.54;
    rack.add(body);
    const front = new Mesh(rbox(0.93, 0.96, 0.03, 0.02), black);
    front.position.set(0, 0.54, 0.5);
    rack.add(front);
    const slotMat = std(new Color('#262931'), { roughness: 0.5 });
    const bayMat = new MeshBasicMaterial({ color: '#3A3F4A' });
    for (let u = 0; u < 6; u++) {
      const y = 0.18 + u * 0.14;
      const slot = new Mesh(new BoxGeometry(0.84, 0.1, 0.012), slotMat);
      slot.position.set(0, y, 0.52);
      rack.add(slot);
      const bay = new Mesh(new BoxGeometry(0.4, 0.05, 0.01), bayMat);
      bay.position.set(-0.17, y, 0.528);
      bay.userData.noShadow = true;
      rack.add(bay);
      for (let k = 0; k < 4; k++) {
        const m = glow('#10B981');
        const l = new Mesh(new BoxGeometry(0.035, 0.02, 0.01), m);
        l.position.set(0.2 + k * 0.055, y, 0.53);
        l.userData.noShadow = true;
        rack.add(l);
        rackLeds.push({ m, ph: Math.random() * 10, sp: 2 + Math.random() * 6 });
      }
    }
    const tray = new Mesh(rbox(0.98, 0.04, 0.86, 0.02), black);
    tray.position.y = 1.1;
    rack.add(tray);
    const inPanel = new Mesh(rbox(0.03, 0.34, 0.74, 0.02), black);
    inPanel.position.set(-0.53, 0.3, 0);
    rack.add(inPanel);
    rack.position.copy(RACK);
    S.register(rack, 'track', { text: '1 · Track · ledger', offset: new Vector3(0, 1.75, 0) });
  }
  const slotPos = (slot, si, out) => out.set(RACK.x - 0.3 + slot * 0.3, 1.16 + si * 0.072, RACK.z);

  // ── conveyor ─────────────────────────────────────────────────────────────
  const beltLen = BELT.x1 - BELT.x0 + 0.5;
  const beltCx = (BELT.x0 + BELT.x1) / 2 + 0.1;
  const beltTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 16;
    const g = cv.getContext('2d');
    g.fillStyle = '#2B2F37';
    g.fillRect(0, 0, 64, 16);
    g.fillStyle = '#3A3F49';
    g.fillRect(0, 0, 6, 16);
    const t = new CanvasTexture(cv);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = RepeatWrapping;
    t.repeat.set(beltLen * 4, 1);
    return t;
  })();
  {
    const frame = new Mesh(rbox(beltLen, 0.2, 0.78, 0.04), aluDark);
    frame.position.set(beltCx, 0.1, BELT.z);
    world.add(frame);
    const surf = new Mesh(new PlaneGeometry(beltLen - 0.1, 0.62), std(new Color('#FFFFFF'), { map: beltTex, roughness: 0.85 }));
    surf.rotation.x = -Math.PI / 2;
    surf.position.set(beltCx, BELT.top, BELT.z);
    surf.receiveShadow = true;
    world.add(surf);
    for (const dz of [-0.37, 0.37]) {
      const rail = new Mesh(rbox(beltLen, 0.07, 0.04, 0.015), alu);
      rail.position.set(beltCx, 0.24, BELT.z + dz);
      world.add(rail);
    }
    shadow(frame);
  }

  // ── 3 · Guardian gate ────────────────────────────────────────────────────
  const curtainMat = new MeshBasicMaterial({ color: new Color('#5EC8E5'), transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
  const scanMat = new MeshBasicMaterial({ color: new Color('#5EC8E5'), transparent: true, opacity: 0.9, side: DoubleSide, toneMapped: false });
  let scanline;
  {
    const gate = new Group();
    for (const dz of [-0.47, 0.47]) {
      const post = new Mesh(rbox(0.14, 1.32, 0.14, 0.04), black);
      post.position.set(0, 0.66, dz);
      gate.add(post);
      const emitter = new Mesh(new BoxGeometry(0.06, 0.9, 0.02), scanMat);
      emitter.position.set(0, 0.7, dz - Math.sign(dz) * 0.075);
      emitter.userData.noShadow = true;
      gate.add(emitter);
    }
    const beam = new Mesh(rbox(0.26, 0.18, 1.1, 0.04), black);
    beam.position.y = 1.34;
    gate.add(beam);
    const band = new Mesh(rbox(0.27, 0.05, 1.11, 0.02), new MeshStandardMaterial({ color: '#E5452C', emissive: '#E5452C', emissiveIntensity: 0.5, roughness: 0.4 }));
    band.position.y = 1.45;
    gate.add(band);
    const curtain = new Mesh(new PlaneGeometry(0.82, 1.05), curtainMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.y = 0.76;
    curtain.userData.noShadow = true;
    gate.add(curtain);
    scanline = new Mesh(new PlaneGeometry(0.82, 0.022), scanMat);
    scanline.rotation.y = Math.PI / 2;
    scanline.userData.noShadow = true;
    gate.add(scanline);
    gate.position.set(GATE_X, 0, BELT.z);
    S.register(gate, 'guardian', { text: '3 · Validate · Guardian', tone: 'signal', offset: new Vector3(0, 1.75, 0) });
  }

  // ── reject bin + chute ───────────────────────────────────────────────────
  {
    const chute = new Mesh(rbox(0.56, 0.03, 1.05, 0.015), alu);
    chute.position.set(BIN.x, 0.16, (BELT.z + BIN.z) / 2 + 0.12);
    chute.rotation.x = 0.06;
    shadow(chute);
    world.add(chute);
    const bin = new Group();
    const binMat = std(new Color('#C9CDD4'), { roughness: 0.45, metalness: 0.3 });
    const floor = new Mesh(rbox(1.0, 0.05, 0.8, 0.02), binMat);
    floor.position.y = 0.025;
    bin.add(floor);
    for (const [w, d, x, z] of [[1.0, 0.05, 0, -0.38], [1.0, 0.05, 0, 0.38], [0.05, 0.8, -0.48, 0], [0.05, 0.8, 0.48, 0]]) {
      const wall = new Mesh(rbox(w, 0.34, d, 0.015), binMat);
      wall.position.set(x, 0.17, z);
      bin.add(wall);
    }
    const rimMat = new MeshStandardMaterial({ color: '#E5452C', emissive: '#E5452C', emissiveIntensity: 0.25 });
    for (const [w, d, x, z] of [[1.02, 0.05, 0, -0.39], [1.02, 0.05, 0, 0.39], [0.05, 0.82, -0.49, 0], [0.05, 0.82, 0.49, 0]]) {
      const r = new Mesh(rbox(w, 0.03, d, 0.01), rimMat);
      r.position.set(x, 0.35, z);
      bin.add(r);
    }
    bin.position.copy(BIN);
    S.register(bin, 'blocked', { text: 'Blocked updates', tone: 'signal', below: true, offset: new Vector3(0, 0, 0.55) });
  }

  // ── 4 · Aggregate: global model in a glass dome ──────────────────────────
  const nodeMat = new MeshBasicMaterial({ color: COL.emerald.clone(), toneMapped: false });
  const netLineMat = new LineBasicMaterial({ color: COL.emerald.clone(), transparent: true, opacity: 0.35 });
  const ringMat = glow('#10B981');
  const waveMat = new MeshBasicMaterial({ color: COL.emerald.clone(), transparent: true, opacity: 0, toneMapped: false });
  let net;
  let wave;
  {
    const dome = new Group();
    const ped = new Mesh(new CylinderGeometry(0.56, 0.64, 0.42, 48), alu);
    ped.position.y = 0.21;
    dome.add(ped);
    const cap = new Mesh(new CylinderGeometry(0.52, 0.52, 0.03, 48), black);
    cap.position.y = 0.435;
    dome.add(cap);
    const ring = new Mesh(new TorusGeometry(0.5, 0.018, 8, 64), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.45;
    ring.userData.noShadow = true;
    dome.add(ring);
    wave = new Mesh(new TorusGeometry(0.5, 0.014, 8, 64), waveMat);
    wave.rotation.x = Math.PI / 2;
    wave.position.y = 0.46;
    wave.userData.noShadow = true;
    dome.add(wave);
    const glass = new Mesh(
      new SphereGeometry(0.64, 48, 32),
      new MeshStandardMaterial({ color: '#EAF6FF', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false })
    );
    glass.position.y = 1.1;
    glass.userData.noShadow = true;
    dome.add(glass);
    net = new Group();
    net.position.y = 1.1;
    const layers = [4, 5, 4];
    const xs = [-0.3, 0, 0.3];
    const pos = layers.map((n, l) => Array.from({ length: n }, (_, j) => new Vector3(xs[l], (j - (n - 1) / 2) * 0.16, j % 2 ? 0.07 : -0.07)));
    const nodeGeo = new SphereGeometry(0.04, 12, 8);
    pos.flat().forEach((p) => {
      const m = new Mesh(nodeGeo, nodeMat);
      m.position.copy(p);
      m.userData.noShadow = true;
      net.add(m);
    });
    const seg = [];
    for (let l = 0; l < pos.length - 1; l++) for (const a of pos[l]) for (const b of pos[l + 1]) seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const lg = new BufferGeometry();
    lg.setAttribute('position', new Float32BufferAttribute(seg, 3));
    net.add(new LineSegments(lg, netLineMat));
    dome.add(net);
    dome.position.copy(DOME);
    S.register(dome, 'aggregate', { text: '4 · Aggregate · exactly once', offset: new Vector3(0, 1.98, 0) });
  }
  const domeCenter = new Vector3(DOME.x, 1.1, DOME.z);

  // ── simulation state ─────────────────────────────────────────────────────
  const pieceGeo = rbox(0.12, 0.06, 0.09, 0.02);
  const blockGeo = rbox(0.38, 0.38, 0.38, 0.06);
  const jobs = [];
  const blocks = [];
  const queue = [];
  const rows = [];
  const slots = [false, false, false];
  const strikes = Array(N).fill(0);
  const quarantined = Array(N).fill(false);
  const lastMerged = Array(N).fill(null);
  let decide = null;
  let guard = null;
  let dirtyL = true;
  let dirtyD = true;
  let dirtyG = true;
  let dirtyA = true;
  const agg = { merged: 0, dups: 0, last: null, q: [] };
  let T = 0;
  let nextId = 1;
  let scriptIdx = 0;
  let scriptClock = 0.4;
  let pulse = 0;
  let waveT = 1;
  let laser = { tone: 'idle', t: 0 };
  const tmp = new Vector3();
  const tan = new Vector3();
  const blockStart = new Vector3(BELT.x0, BLOCK_Y, BELT.z);

  function startJob(c, kind) {
    if (kind === 'duplicate' && lastMerged[c] == null) kind = 'ok';
    const slot = slots.indexOf(false);
    if (slot < 0) return false;
    slots[slot] = true;
    const id = kind === 'duplicate' ? lastMerged[c] : String(nextId++).padStart(2, '0');
    const pieces = [];
    for (let k = 0; k < PIECES; k++) {
      const m = new Mesh(pieceGeo, new MeshBasicMaterial({ color: COL.packet.clone(), transparent: true, toneMapped: false }));
      m.visible = false;
      world.add(m);
      pieces.push({ m, st: 'wait', u: 0, start: k * 0.2, a: 1, si: 0 });
    }
    const row = { id, client: c, kept: 0, state: 'up' };
    rows.unshift(row);
    if (rows.length > 8) rows.length = 8;
    dirtyL = true;
    jobs.push({
      c,
      kind,
      id,
      slot,
      pieces,
      row,
      clock: 0,
      t: 0,
      kept: 0,
      phase: 'upload',
      paused: false,
      broken: kind === 'resume' || kind === 'abandon' || kind === 'broken',
      poison: kind === 'poison' || kind === 'broken',
    });
    return true;
  }

  function breakUpload(j) {
    j.didBreak = true;
    j.paused = true;
    j.phase = 'broken';
    j.t = 0;
    j.pieces.forEach((p) => {
      if (p.st === 'fly') {
        p.st = 'lost';
        p.m.material.color.copy(COL.amber);
      }
    });
    j.row.state = 'broken';
    dirtyL = true;
    sparks[j.c].t = 1.3;
    emit({ type: 'interrupt', id: j.id, client: j.c + 1, kept: j.kept });
  }

  function openDecide(j) {
    j.decided = true;
    let p;
    if (j.kind === 'resume') p = { pf: 0.86, pp: 0.93, v: 1.6, cost: 0.42, rare: true };
    else if (j.kind === 'abandon') p = { pf: 0.31, pp: 0.88, v: 1.0, cost: 0.45, rare: false };
    else p = { pf: 0.9, pp: strikes[j.c] ? 0.41 : 0.62, v: 1.0, cost: 0.4, rare: false };
    const val = p.pf * p.pp * p.v - p.cost;
    const verdict = quarantined[j.c] ? 'norec' : val > 0 ? 'resume' : 'abandon';
    decide = { id: j.id, c: j.c, kept: j.kept, ...p, verdict, reveal: verdict === 'norec' ? 5 : 0 };
    j.verdict = verdict;
    dirtyD = true;
  }

  function applyDecision(j) {
    j.applied = true;
    if (j.verdict === 'resume') {
      let k = 0;
      j.pieces.forEach((p) => {
        if (p.st === 'wait') p.start = j.clock + 0.15 + k++ * 0.2;
      });
      j.paused = false;
      j.phase = 'upload';
      j.row.state = 'resuming';
      emit({ type: 'resume', id: j.id, client: j.c + 1, kept: j.kept });
    } else {
      j.pieces.forEach((p) => {
        if (p.st === 'stack') {
          p.st = 'fade';
          p.m.material.color.copy(j.verdict === 'norec' ? COL.signal : COL.amber);
        }
      });
      j.phase = 'fading';
      j.row.state = j.verdict === 'norec' ? 'norec' : 'abandoned';
      emit({ type: j.verdict === 'norec' ? 'norecover' : 'drop', id: j.id, client: j.c + 1 });
    }
    dirtyL = true;
  }

  function finishUpload(j) {
    if (j.kind === 'duplicate') {
      j.pieces.forEach((p) => {
        p.st = 'fade';
        p.m.material.color.copy(COL.grey);
      });
      j.row.state = 'dup';
      agg.dups += 1;
      dirtyA = true;
      emit({ type: 'duplicate', id: j.id, client: j.c + 1 });
    } else {
      j.pieces.forEach((p) => (p.st = 'merge'));
      const m = new Mesh(
        blockGeo,
        new MeshStandardMaterial({ color: COL.block.clone(), emissive: new Color('#2F4BFF'), emissiveIntensity: 0.18, roughness: 0.32, metalness: 0.1, transparent: true })
      );
      m.castShadow = true;
      m.scale.setScalar(0.01);
      world.add(m);
      blocks.push({ m, job: j, x: BELT.x0, y: BLOCK_Y, z: BELT.z, phase: 'belt', t: 0, a: 1, s: 0.01, scanned: false });
      j.row.state = 'checking';
    }
    j.phase = 'fading';
    dirtyL = true;
  }

  function quarantine(c) {
    quarantined[c] = true;
    agg.q = quarantined.map((q, k) => (q ? k : -1)).filter((k) => k >= 0);
    dirtyA = true;
    clients[c].cage.visible = true;
    clients[c].cageEdges.visible = true;
    emit({ type: 'quarantine', id: c + 1, client: c + 1 });
  }

  function resetRun() {
    for (let c = 0; c < N; c++) {
      strikes[c] = 0;
      quarantined[c] = false;
      clients[c].cage.visible = false;
      clients[c].cageEdges.visible = false;
    }
    agg.q = [];
    dirtyA = true;
    dirtyG = true;
  }

  function updateJob(j, dt) {
    if (!j.paused) j.clock += dt;
    j.t += dt;
    const curve = curves[j.c];
    for (const p of j.pieces) {
      if (p.st === 'wait' && !j.paused && j.clock >= p.start) {
        p.st = 'fly';
        p.u = 0;
        p.a = 1;
        p.m.visible = true;
        p.m.material.color.copy(COL.packet);
      }
      if (p.st === 'fly') {
        p.u += dt * 0.5;
        if (p.u >= 1) {
          p.st = 'stack';
          p.si = j.kept++;
          j.row.kept = j.kept;
          dirtyL = true;
          p.m.rotation.set(0, 0, 0);
        } else {
          curve.getPointAt(p.u, tmp);
          curve.getTangentAt(p.u, tan);
          p.m.position.set(tmp.x, tmp.y + 0.07, tmp.z);
          p.m.lookAt(tmp.x + tan.z, tmp.y + 0.07, tmp.z - tan.x);
        }
      } else if (p.st === 'stack') {
        slotPos(j.slot, p.si, tmp);
        p.m.position.lerp(tmp, Math.min(1, dt * 7));
      } else if (p.st === 'lost') {
        p.m.position.y -= dt * 0.45;
        p.a -= dt * 1.5;
        if (p.a <= 0) {
          p.st = 'wait';
          p.m.visible = false;
          p.a = 1;
        }
      } else if (p.st === 'merge') {
        p.m.position.lerp(blockStart, Math.min(1, dt * 6));
        p.a -= dt * 2.2;
      } else if (p.st === 'fade') {
        p.m.position.y += dt * 0.35;
        p.a -= dt * 1.1;
      }
      p.m.material.opacity = Math.max(0, Math.min(1, p.a));
    }

    if (j.phase === 'upload') {
      if (j.broken && !j.didBreak && j.kept >= 3) breakUpload(j);
      else if (j.kept === PIECES) {
        j.phase = 'hold';
        j.t = 0;
      }
    } else if (j.phase === 'broken') {
      if (!j.decided && j.t > 0.9) openDecide(j);
      if (j.decided && decide && decide.id === j.id) {
        const r = Math.min(5, Math.floor((j.t - 0.9) / 0.32) + 1);
        if (r > decide.reveal) {
          decide.reveal = r;
          dirtyD = true;
        }
      }
      if (j.decided && !j.applied && j.t > 3.0) applyDecision(j);
    } else if (j.phase === 'hold') {
      if (j.t > 0.45) finishUpload(j);
    } else if (j.phase === 'fading') {
      if (j.pieces.every((p) => p.a <= 0 || p.st === 'wait')) {
        j.pieces.forEach((p) => {
          world.remove(p.m);
          p.m.material.dispose();
        });
        slots[j.slot] = false;
        j.done = true;
      }
    }
  }

  function updateBlocks(dt) {
    blocks.sort((a, b) => b.x - a.x);
    let aheadX = Infinity;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const j = b.job;
      b.t += dt;
      b.s += (1 - b.s) * Math.min(1, dt * 6);
      if (b.phase === 'belt') {
        let nx = Math.min(b.x + dt * SPEED, aheadX - 0.62);
        if (!b.scanned && nx >= GATE_X) {
          nx = GATE_X;
          b.phase = 'scan';
          b.t = 0;
          guard = { id: j.id, c: j.c, poison: j.poison, reveal: 0, strike: 0, q: false };
          laser = { tone: 'scan', t: 0 };
          dirtyG = true;
        }
        b.x = Math.max(b.x, nx);
        if (b.scanned && b.x >= BELT.x1) {
          b.phase = 'absorb';
          b.t = 0;
          b.from = new Vector3(b.x, b.y, b.z);
        }
      } else if (b.phase === 'scan') {
        const r = Math.min(4, Math.floor(b.t / 0.3));
        if (r > guard.reveal) {
          guard.reveal = r;
          dirtyG = true;
          if (r === 4) laser = { tone: j.poison ? 'fail' : 'pass', t: 0 };
        }
        if (j.poison && b.t > 0.6) {
          b.m.material.color.lerp(COL.signal, Math.min(1, dt * 5));
          b.m.material.emissive.lerp(COL.signal, Math.min(1, dt * 5));
        }
        if (b.t > 1.5) {
          b.scanned = true;
          if (j.poison) {
            strikes[j.c] = Math.min(2, strikes[j.c] + 1);
            guard.strike = strikes[j.c];
            if (strikes[j.c] >= 2 && !quarantined[j.c]) quarantine(j.c);
            guard.q = quarantined[j.c];
            j.row.state = 'blocked';
            dirtyL = true;
            dirtyG = true;
            emit({ type: 'reject', id: j.id, client: j.c + 1, strike: strikes[j.c] });
            b.phase = 'exit';
          } else b.phase = 'belt';
        }
      } else if (b.phase === 'exit') {
        b.x = Math.min(b.x + dt * SPEED, BIN.x);
        if (b.x >= BIN.x) {
          b.phase = 'reject';
          b.t = 0;
        }
      } else if (b.phase === 'reject') {
        if (b.z < BIN.z) {
          b.z = Math.min(BIN.z, b.z + dt * 1.3);
          b.y = BLOCK_Y - ((b.z - BELT.z) / (BIN.z - BELT.z)) * 0.08;
        } else {
          b.y -= dt * 0.9;
          b.a -= dt * 1.1;
        }
      } else if (b.phase === 'absorb') {
        const p = Math.min(1, b.t / 0.95);
        tmp.lerpVectors(b.from, domeCenter, p);
        b.x = tmp.x;
        b.z = tmp.z;
        b.y = tmp.y + Math.sin(Math.PI * p) * 0.55;
        b.s = 1 - p * 0.85;
        if (p >= 1) {
          b.a = 0;
          pulse = 1;
          waveT = 0;
          lastMerged[j.c] = j.id;
          agg.merged += 1;
          agg.last = j.id;
          dirtyA = true;
          j.row.state = 'merged';
          dirtyL = true;
          emit({ type: 'write', id: j.id, client: j.c + 1 });
        }
      }
      if (b.phase === 'belt' || b.phase === 'scan' || b.phase === 'exit') aheadX = b.x;
      const jitter = b.phase === 'scan' && j.poison && b.t > 0.6 ? Math.sin(T * 60) * 0.012 : 0;
      b.m.position.set(b.x + jitter, b.y, b.z);
      b.m.scale.setScalar(b.s);
      b.m.material.opacity = Math.max(0, Math.min(1, b.a));
    }
    for (let i = blocks.length - 1; i >= 0; i--) {
      if (blocks[i].a <= 0) {
        world.remove(blocks[i].m);
        blocks[i].m.material.dispose();
        blocks.splice(i, 1);
      }
    }
  }

  S.onUpdate(({ time, dt }) => {
    T += dt;

    // script + clicks
    scriptClock -= dt;
    if (scriptClock <= 0) {
      const [c, kind] = SCRIPT[scriptIdx];
      if (startJob(c, kind)) {
        scriptIdx = (scriptIdx + 1) % SCRIPT.length;
        if (scriptIdx === 0) scriptClock = 4;
        else scriptClock = 2.7;
        if (scriptIdx === 1) resetRun();
      } else scriptClock = 0.5;
    }
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].at <= T && startJob(queue[i].c, queue[i].kind)) queue.splice(i, 1);
    }

    for (let i = jobs.length - 1; i >= 0; i--) {
      updateJob(jobs[i], dt);
      if (jobs[i].done) jobs.splice(i, 1);
    }
    updateBlocks(dt);

    // client status lights, cables, sparks, Wi-Fi
    for (let c = 0; c < N; c++) {
      const mine = jobs.filter((j) => j.c === c);
      const brokenNow = mine.some((j) => j.phase === 'broken');
      const uploading = mine.some((j) => j.phase === 'upload' && !j.paused);
      const cl = clients[c];
      if (quarantined[c]) cl.ledMat.color.copy(COL.signal);
      else if (brokenNow) cl.ledMat.color.copy(Math.sin(time * 14) > 0 ? COL.amber : COL.idle);
      else if (uploading) cl.ledMat.color.copy(COL.packet).lerp(COL.white, (Math.sin(time * 10) * 0.5 + 0.5) * 0.35);
      else cl.ledMat.color.copy(COL.idle);
      cl.beaconMat.color.set(quarantined[c] ? (Math.sin(time * 6) > 0 ? '#FF3B1F' : '#7A1E10') : '#C9CDD4');
      const cm = cableMats[c];
      if (quarantined[c]) {
        cm.color.copy(COL.cableQ);
        cm.emissive.setRGB(0, 0, 0);
      } else if (brokenNow) {
        cm.color.copy(COL.cable);
        cm.emissive.copy(COL.amber).multiplyScalar(Math.sin(time * 14) > 0 ? 0.35 : 0.05);
      } else {
        cm.color.copy(COL.cable);
        cm.emissive.setRGB(0, 0, 0);
      }
      if (cl.arcs.length) cl.arcs.forEach((m, k) => (m.opacity = k === 0 ? 0.95 : k === 1 ? (Math.sin(time * 3) > 0.2 ? 0.8 : 0.12) : 0.12));
      const sp = sparks[c];
      if (sp.t > 0) {
        sp.t -= dt;
        sp.g.visible = true;
        const k = 1.3 - sp.t;
        sp.core.scale.setScalar(0.6 + Math.abs(Math.sin(time * 30)) * 0.8);
        sp.ring.scale.setScalar(1 + k * 1.6);
        sp.ringMat.opacity = Math.max(0, 1 - k / 1.3);
        sp.coreMat.opacity = Math.sin(time * 40) > -0.3 ? 1 : 0.2;
      } else sp.g.visible = false;
    }

    // rack activity LEDs
    rackLeds.forEach((l) => l.m.color.set(Math.sin(time * l.sp + l.ph) > 0.1 ? '#10B981' : '#0E3B2C'));

    // conveyor, scanner
    beltTex.offset.x -= (dt * SPEED * beltTex.repeat.x) / beltLen;
    scanline.position.y = 0.26 + (Math.sin(time * 4) * 0.5 + 0.5) * 0.98;
    laser.t += dt;
    if ((laser.tone === 'pass' || laser.tone === 'fail') && laser.t > 1.1) laser = { tone: 'idle', t: 0 };
    const lc = laser.tone === 'pass' ? '#22C55E' : laser.tone === 'fail' ? '#FF3B1F' : '#5EC8E5';
    scanMat.color.set(lc);
    curtainMat.color.set(lc);
    curtainMat.opacity = laser.tone === 'idle' ? 0.08 : laser.tone === 'scan' ? 0.16 : 0.26;

    // global model
    net.rotation.y += dt * 0.35;
    pulse *= Math.exp(-dt * 2.2);
    nodeMat.color.copy(COL.emerald).lerp(COL.white, pulse * 0.8);
    netLineMat.opacity = 0.3 + pulse * 0.6;
    if (waveT < 1) {
      waveT = Math.min(1, waveT + dt * 1.1);
      wave.scale.setScalar(1 + waveT * 1.8);
      waveMat.opacity = (1 - waveT) * 0.9;
    }

    if (dirtyL) {
      dirtyL = false;
      drawLedger(scrLedger, rows);
    }
    if (dirtyD) {
      dirtyD = false;
      drawDecide(scrDecide, decide);
    }
    if (dirtyG) {
      dirtyG = false;
      drawGuardian(scrGuard, guard, strikes, quarantined);
    }
    if (dirtyA) {
      dirtyA = false;
      drawAggregate(scrAgg, agg);
    }
  });

  // Click anywhere (not on a client) → honest clients send a batch.
  S.onClick((state, hovered) => {
    if (hovered && String(hovered.id).startsWith('client-')) return;
    [0, 2, 3].forEach((c, k) => queue.push({ at: T + k * 0.35, c, kind: 'ok' }));
  });

  drawLedger(scrLedger, rows);
  drawDecide(scrDecide, null);
  drawGuardian(scrGuard, null, strikes, quarantined);
  drawAggregate(scrAgg, agg);
  dirtyL = dirtyD = dirtyG = dirtyA = false;

  const baseDispose = S.api.dispose;
  S.api.dispose = () => {
    jobs.forEach((j) => j.pieces.forEach((p) => p.m.material.dispose()));
    blocks.forEach((b) => b.m.material.dispose());
    baseDispose();
    pieceGeo.dispose();
    blockGeo.dispose();
    beltTex.dispose();
  };

  S.api.ready();
  return S.api;
}
