// ─────────────────────────────────────────────────────────────────────────────
// FedShield — one federated round, simulated so it reads without any text.
//   1 · Broadcast  the global model goes out to 5 clients (2 are malicious)
//   2 · Train      each client trains on its own local data (CIFAR-10 shards;
//                  the malicious ones carry a BadNets trigger sticker)
//   3 · Upload     every client sends an update — all look identical (stealthy)
//   4 · Guardian   each update passes a dual-signal scan: behavioural shift on
//                  the SVHN OOD proxy + last-layer gradient → trust score;
//                  low trust → rejected before aggregation
//   5 · Aggregate  only trusted updates merge into the global model
// Wall screens narrate each step; numbers shown are the paper's reported results.
// ─────────────────────────────────────────────────────────────────────────────
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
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
const UI = { bg: '#0D1016', white: '#EEF0F4', grey: '#9098A8', dim: '#4A5162', cobalt: '#8C9BFF', emerald: '#3DDC97', amber: '#F6C453', signal: '#FF7A5C' };
const COL = {
  update: new Color('#5468FF'),
  model: new Color('#10B981'),
  signal: new Color('#E5452C'),
  idle: new Color('#7E8796'),
  white: new Color('#FFFFFF'),
  cable: new Color('#2A2E36'),
  amber: new Color('#F4B740'),
};
const N = 5;
const BAD = [false, true, false, true, false]; // clients 2 and 4 (indices 1, 3)
const ATTACK = ['', 'BadNets', '', 'Label flipping', ''];
const CLIENT_X = -4.25;
const CLIENT_Z = [-2.1, -1.05, 0, 1.05, 2.1];
const HUB = new Vector3(-2.05, 0, 0.45);
const BELT = { x0: -1.35, x1: 2.95, z: 0.45, top: 0.205 };
const GATE_X = 0.65;
const BIN = new Vector3(1.4, 0, 2.2);
const DOME = new Vector3(3.85, 0, 0.45);
const SVHN = new Vector3(-0.55, 0, -1.25);
const BLOCK_Y = BELT.top + 0.19;
const SPEED = 1.0;
// illustrative per-client signals (0 = normal, 1 = anomalous)
const SIG = [
  [0.14, 0.18],
  [0.86, 0.79],
  [0.2, 0.12],
  [0.74, 0.88],
  [0.11, 0.21],
];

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
function frame(s, step, title, color, sub, active) {
  const { g } = s;
  g.fillStyle = UI.bg;
  g.fillRect(0, 0, 720, 420);
  if (active) {
    const grd = g.createLinearGradient(0, 0, 720, 420);
    grd.addColorStop(0, 'rgba(140,155,255,0.10)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 720, 420);
  }
  g.textBaseline = 'middle';
  g.font = `700 24px ${MONO}`;
  const label = `${step} · ${title}`;
  const w = g.measureText(label).width + 28;
  g.fillStyle = active ? color : '#2A2F3A';
  rr(g, 28, 24, w, 40, 20);
  g.fill();
  g.fillStyle = active ? UI.bg : UI.grey;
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
function bar(g, x, y, w, h, v, col) {
  g.fillStyle = '#20242E';
  rr(g, x, y, w, h, h / 2);
  g.fill();
  if (v > 0.01) {
    g.fillStyle = col;
    rr(g, x, y, Math.max(h, w * v), h, h / 2);
    g.fill();
  }
}

function drawTrain(s, st) {
  const active = st.phase === 'broadcast' || st.phase === 'train';
  frame(s, '1', 'LOCAL TRAINING', UI.cobalt, 'data never leaves', active);
  const { g } = s;
  g.font = `600 19px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText(`ROUND ${st.round}`, 28, 120);
  g.fillText(st.phase === 'broadcast' ? 'receiving global model…' : st.phase === 'train' ? 'training on local data…' : 'updates sent', 230, 120);
  for (let c = 0; c < N; c++) {
    const y = 168 + c * 50;
    g.font = `700 24px ${MONO}`;
    g.fillStyle = UI.white;
    g.fillText(`C${c + 1}`, 28, y);
    bar(g, 100, y - 16, 470, 18, st.train[c], st.received[c] ? UI.cobalt : '#3A4150');
    g.font = `600 18px ${MONO}`;
    g.fillStyle = st.train[c] >= 1 ? UI.emerald : UI.dim;
    g.fillText(st.train[c] >= 1 ? 'SENT' : st.received[c] ? 'TRAIN' : 'WAIT', 600, y);
  }
  s.tex.needsUpdate = true;
}
function drawGuard(s, st) {
  const active = st.phase === 'guard';
  frame(s, '2', 'GUARDIAN', UI.signal, 'dual-signal check', active);
  const { g } = s;
  g.font = `600 17px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText('CLIENT', 28, 116);
  g.fillText('BEHAVIOUR SHIFT', 130, 116);
  g.fillText('GRADIENT', 360, 116);
  g.fillText('VERDICT', 560, 116);
  for (let c = 0; c < N; c++) {
    const y = 162 + c * 50;
    const r = st.scan[c];
    g.font = `700 24px ${MONO}`;
    g.fillStyle = st.scanning === c ? UI.white : UI.grey;
    g.fillText(`C${c + 1}`, 28, y);
    const a = Math.min(1, r * 2) * SIG[c][0];
    const b = Math.max(0, Math.min(1, r * 2 - 1)) * SIG[c][1];
    const col = (v) => (v > 0.5 ? UI.signal : UI.emerald);
    bar(g, 130, y - 14, 190, 14, a, col(SIG[c][0]));
    bar(g, 360, y - 14, 170, 14, b, col(SIG[c][1]));
    if (r >= 1) {
      g.font = `800 21px ${MONO}`;
      g.fillStyle = BAD[c] ? UI.signal : UI.emerald;
      g.fillText(BAD[c] ? 'REJECT' : 'TRUST', 560, y);
    } else if (st.scanning === c) {
      g.font = `600 19px ${MONO}`;
      g.fillStyle = UI.amber;
      g.fillText('SCAN…', 560, y);
    }
  }
  s.tex.needsUpdate = true;
}
function drawAgg(s, st) {
  const active = st.phase === 'aggregate' || st.merged > 0;
  frame(s, '3', 'AGGREGATE', UI.emerald, 'trusted updates only', active);
  const { g } = s;
  g.font = `600 19px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText('THIS ROUND', 28, 122);
  g.font = `800 70px ${MONO}`;
  g.fillStyle = UI.emerald;
  g.fillText(`${st.merged}`, 28, 196);
  g.fillStyle = UI.dim;
  g.font = `700 30px ${MONO}`;
  g.fillText('/5 merged', 78, 196);
  g.font = `800 70px ${MONO}`;
  g.fillStyle = UI.signal;
  g.fillText(`${st.rejected}`, 380, 196);
  g.fillStyle = UI.dim;
  g.font = `700 30px ${MONO}`;
  g.fillText('blocked', 430, 196);
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.beginPath();
  g.moveTo(28, 232);
  g.lineTo(692, 232);
  g.stroke();
  g.font = `600 17px ${MONO}`;
  g.fillStyle = UI.dim;
  g.fillText('REPORTED IN THE PAPER', 28, 266);
  [
    ['main-task accuracy', '69%', UI.white],
    ['backdoor accuracy', '3.5%', UI.emerald],
    ['malicious clients detected', '100%', UI.emerald],
  ].forEach(([k, v, c], i) => {
    const y = 306 + i * 38;
    g.font = `500 21px ${MONO}`;
    g.fillStyle = UI.grey;
    g.fillText(k, 28, y);
    g.font = `800 23px ${MONO}`;
    g.fillStyle = c;
    g.textAlign = 'right';
    g.fillText(v, 692, y);
    g.textAlign = 'left';
  });
  s.tex.needsUpdate = true;
}

export function buildFedShield(canvas, opts) {
  const emit = opts.onEvent || (() => {});
  const S = createStage(canvas, { ...opts, cameraPos: [0.4, 7.6, 10.8], lookAt: [-0.1, 0.45, 0], fit: { min: 6.3, k: 12.2 }, sunPos: [-3, 12, 7] });
  const { world } = S;
  const PW = 10.8;
  const PD = 6.4;
  addPlinth(world, PW, PD);
  const alu = std(new Color('#DCDFE5'), { roughness: 0.38, metalness: 0.3 });
  const aluDark = std(new Color('#A4AAB4'), { roughness: 0.42, metalness: 0.35 });
  const black = std(new Color('#17191F'), { roughness: 0.45, metalness: 0.25 });
  const glow = (c) => new MeshBasicMaterial({ color: new Color(c), toneMapped: false });
  const shadow = (o) => o.traverse((m) => m.isMesh && !m.userData.noShadow && ((m.castShadow = true), (m.receiveShadow = true)));

  {
    const pts = [];
    for (let x = -PW / 2 + 0.6; x <= PW / 2 - 0.6 + 1e-6; x += 0.6) pts.push(x, 0.002, -PD / 2 + 0.4, x, 0.002, PD / 2 - 0.4);
    for (let z = -PD / 2 + 0.4; z <= PD / 2 - 0.4 + 1e-6; z += 0.6) pts.push(-PW / 2 + 0.6, 0.002, z, PW / 2 - 0.6, 0.002, z);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts, 3));
    world.add(new LineSegments(g, new LineBasicMaterial({ color: 0x101217, transparent: true, opacity: 0.045 })));
  }

  // ── wall screens ─────────────────────────────────────────────────────────
  const scrTrain = makeScreen();
  const scrGuard = makeScreen();
  const scrAgg = makeScreen();
  const monitor = (x, s) => {
    const W = 2.25;
    const H = 1.31;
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
    head.add(new Mesh(rbox(W + 0.1, H + 0.1, 0.07, 0.03), black));
    const scr = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ map: s.tex, toneMapped: false }));
    scr.position.z = 0.037;
    scr.userData.noShadow = true;
    head.add(scr);
    g.add(head);
    g.position.set(x, 0, -2.4);
    shadow(g);
    world.add(g);
  };
  monitor(-1.5, scrTrain);
  monitor(0.9, scrGuard);
  monitor(3.3, scrAgg);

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
    const ledMat = glow('#7E8796');
    const led = new Mesh(new BoxGeometry(0.012, 0.035, 0.38), ledMat);
    led.position.set(0.282, 0.64, 0);
    led.userData.noShadow = true;
    g.add(led);
    // training progress strip on the front panel
    const progMat = glow('#5468FF');
    const prog = new Mesh(new BoxGeometry(0.012, 0.03, 0.38), progMat);
    prog.position.set(0.284, 0.3, 0);
    prog.scale.z = 0.001;
    prog.userData.noShadow = true;
    g.add(prog);
    // local data shards (CIFAR-10)
    for (let k = 0; k < 3; k++) {
      const disk = new Mesh(new CylinderGeometry(0.15, 0.15, 0.045, 28), std(new Color('#E9ECF2'), { roughness: 0.4, metalness: 0.15 }));
      disk.position.set(-0.04, 0.85 + k * 0.055, 0.02);
      g.add(disk);
    }
    if (BAD[i]) {
      // the backdoor trigger: a small red square sticker on the data
      const sticker = new Mesh(new BoxGeometry(0.09, 0.012, 0.09), glow('#E5452C'));
      sticker.position.set(-0.04, 0.99, 0.02);
      sticker.userData.noShadow = true;
      g.add(sticker);
    }
    g.rotation.y = Math.atan2(-(HUB.z - z), HUB.x - CLIENT_X) * 0.6;
    g.position.set(CLIENT_X, 0, z);
    S.register(g, `client-${i}`, {
      text: BAD[i] ? `Client ${i + 1} · malicious (${ATTACK[i]})` : `Client ${i + 1} · honest`,
      hoverOnly: true,
      tone: BAD[i] ? 'signal' : 'ink',
      offset: new Vector3(0, 1.35, 0),
    });
    clients.push({ ledMat, prog, progMat });
  }
  {
    const cap = new Group();
    cap.position.set(CLIENT_X + 0.1, 1.45, CLIENT_Z[0]);
    world.add(cap);
    S.anchor(cap, 'cap', { text: 'Clients · data stays local' });
  }

  // ── cables to the Flower server hub ──────────────────────────────────────
  const curves = [];
  const cableMats = [];
  for (let i = 0; i < N; i++) {
    const z = CLIENT_Z[i];
    const iz = HUB.z + (i - 2) * 0.11;
    const curve = new CatmullRomCurve3([
      new Vector3(CLIENT_X + 0.3, 0.14, z),
      new Vector3(CLIENT_X + 0.62, 0.035, z * 0.92),
      new Vector3(-3.15, 0.035, z * 0.5 + iz * 0.5),
      new Vector3(HUB.x - 0.85, 0.035, iz),
      new Vector3(HUB.x - 0.55, 0.12, iz),
      new Vector3(HUB.x - 0.45, 0.3, iz),
    ]);
    curves.push(curve);
    const mat = std(COL.cable.clone(), { roughness: 0.5, metalness: 0.1, emissive: new Color('#000000') });
    cableMats.push(mat);
    const tube = new Mesh(new TubeGeometry(curve, 72, 0.028, 8, false), mat);
    tube.castShadow = true;
    world.add(tube);
  }
  {
    const hub = new Group();
    const body = new Mesh(rbox(0.9, 0.9, 0.95, 0.05), alu);
    body.position.y = 0.45;
    hub.add(body);
    const front = new Mesh(rbox(0.78, 0.78, 0.03, 0.02), black);
    front.position.set(0, 0.45, 0.48);
    hub.add(front);
    for (let u = 0; u < 4; u++) {
      const l = new Mesh(new BoxGeometry(0.5, 0.03, 0.01), glow('#10B981'));
      l.position.set(0, 0.22 + u * 0.16, 0.5);
      l.userData.noShadow = true;
      hub.add(l);
    }
    hub.position.copy(HUB);
    S.register(hub, 'flower', { text: 'Flower server', hoverOnly: true, offset: new Vector3(0, 1.45, 0) });
  }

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
    const f = new Mesh(rbox(beltLen, 0.2, 0.78, 0.04), aluDark);
    f.position.set(beltCx, 0.1, BELT.z);
    world.add(f);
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
    shadow(f);
  }

  // ── SVHN proxy data feeding the Guardian ─────────────────────────────────
  const feedMat = new MeshBasicMaterial({ color: new Color('#5468FF'), transparent: true, opacity: 0.15, toneMapped: false });
  {
    const st = new Group();
    for (let k = 0; k < 3; k++) {
      const d = new Mesh(new CylinderGeometry(0.42, 0.42, 0.16, 40), std(new Color('#E6E9F5'), { roughness: 0.35, metalness: 0.2 }));
      d.position.y = 0.09 + k * 0.19;
      st.add(d);
      const ring = new Mesh(new TorusGeometry(0.42, 0.018, 8, 48), glow('#5468FF'));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.17 + k * 0.19;
      ring.userData.noShadow = true;
      st.add(ring);
    }
    st.position.copy(SVHN);
    S.register(st, 'svhn', { text: 'SVHN · out-of-distribution probe', hoverOnly: true, offset: new Vector3(0, 0.95, 0) });
    const feed = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(SVHN.x, 0.66, SVHN.z), new Vector3(SVHN.x, 1.25, SVHN.z + 0.6), new Vector3(GATE_X - 0.2, 1.18, BELT.z - 0.3)]), 24, 0.03, 8, false), feedMat);
    feed.userData.noShadow = true;
    world.add(feed);
  }

  // ── Guardian gate: two scan beams ────────────────────────────────────────
  const beamA = new MeshBasicMaterial({ color: new Color('#6C7BFF'), transparent: true, opacity: 0.15, side: DoubleSide, depthWrite: false, toneMapped: false });
  const beamB = new MeshBasicMaterial({ color: new Color('#F4B740'), transparent: true, opacity: 0.15, side: DoubleSide, depthWrite: false, toneMapped: false });
  const bandMat = new MeshStandardMaterial({ color: '#E5452C', emissive: '#E5452C', emissiveIntensity: 0.4, roughness: 0.4 });
  let lineA;
  let lineB;
  {
    // a glass scanning tunnel over the belt — readable from the camera
    const gate = new Group();
    const L = 1.0;
    const glass = new MeshStandardMaterial({ color: '#E6ECFF', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false, side: DoubleSide });
    for (const dz of [-0.5, 0.5]) {
      const wall = new Mesh(new PlaneGeometry(L, 0.9), glass);
      wall.position.set(0, 0.68, dz);
      wall.userData.noShadow = true;
      gate.add(wall);
      for (const dx of [-L / 2, L / 2]) {
        const post = new Mesh(rbox(0.08, 0.95, 0.08, 0.02), black);
        post.position.set(dx, 0.66, dz);
        gate.add(post);
      }
    }
    const roof = new Mesh(new PlaneGeometry(L, 1.0), glass);
    roof.rotation.x = -Math.PI / 2;
    roof.position.y = 1.13;
    roof.userData.noShadow = true;
    gate.add(roof);
    for (const dx of [-L / 2, L / 2]) {
      const beamTop = new Mesh(rbox(0.1, 0.08, 1.08, 0.02), black);
      beamTop.position.set(dx, 1.15, 0);
      gate.add(beamTop);
      const band = new Mesh(rbox(0.11, 0.03, 1.09, 0.01), bandMat);
      band.position.set(dx, 1.2, 0);
      gate.add(band);
    }
    // the two signals: light bars that sweep through the tunnel while scanning
    lineA = new Mesh(new BoxGeometry(0.03, 0.03, 0.98), glow('#8C9BFF'));
    lineB = new Mesh(new BoxGeometry(0.03, 0.03, 0.98), glow('#F6C453'));
    lineA.position.y = 1.1;
    lineB.position.y = 1.06;
    lineA.userData.noShadow = lineB.userData.noShadow = true;
    gate.add(lineA, lineB);
    for (const [mat, dz] of [[beamA, -0.2], [beamB, 0.2]]) {
      const c = new Mesh(new PlaneGeometry(0.06, 0.9), mat);
      c.position.set(0, 0.62, dz);
      c.scale.x = 14;
      c.userData.noShadow = true;
      gate.add(c);
    }
    gate.position.set(GATE_X, 0, BELT.z);
    S.register(gate, 'guardian', { text: 'Guardian · behaviour + gradient', tone: 'signal', offset: new Vector3(0, 1.6, 0) });
  }
  {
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
    S.register(bin, 'blocked', { text: 'Rejected before aggregation', tone: 'signal', below: true, offset: new Vector3(0, 0, 0.55) });
    const chute = new Mesh(rbox(0.56, 0.03, 1.05, 0.015), alu);
    chute.position.set(BIN.x, 0.16, (BELT.z + BIN.z) / 2 + 0.12);
    chute.rotation.x = 0.06;
    world.add(chute);
  }

  // ── global model ─────────────────────────────────────────────────────────
  const nodeMat = new MeshBasicMaterial({ color: COL.model.clone(), toneMapped: false });
  const netLineMat = new LineBasicMaterial({ color: COL.model.clone(), transparent: true, opacity: 0.35 });
  const waveMat = new MeshBasicMaterial({ color: COL.model.clone(), transparent: true, opacity: 0, toneMapped: false });
  let net;
  let wave;
  {
    const dome = new Group();
    const ped = new Mesh(new CylinderGeometry(0.56, 0.64, 0.42, 48), alu);
    ped.position.y = 0.21;
    dome.add(ped);
    const ring = new Mesh(new TorusGeometry(0.5, 0.018, 8, 64), glow('#10B981'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.45;
    ring.userData.noShadow = true;
    dome.add(ring);
    wave = new Mesh(new TorusGeometry(0.5, 0.014, 8, 64), waveMat);
    wave.rotation.x = Math.PI / 2;
    wave.position.y = 0.46;
    wave.userData.noShadow = true;
    dome.add(wave);
    const glass = new Mesh(new SphereGeometry(0.64, 48, 32), new MeshStandardMaterial({ color: '#EAF6FF', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }));
    glass.position.y = 1.1;
    glass.userData.noShadow = true;
    dome.add(glass);
    net = new Group();
    net.position.y = 1.1;
    const layers = [4, 5, 4];
    const xs = [-0.3, 0, 0.3];
    const pos = layers.map((n, l) => Array.from({ length: n }, (_, j) => new Vector3(xs[l], (j - (n - 1) / 2) * 0.16, j % 2 ? 0.07 : -0.07)));
    const ng = new SphereGeometry(0.04, 12, 8);
    pos.flat().forEach((p) => {
      const m = new Mesh(ng, nodeMat);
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
    S.register(dome, 'model', { text: 'Global model (ResNet-18)', offset: new Vector3(0, 1.98, 0) });
  }
  const domeCenter = new Vector3(DOME.x, 1.1, DOME.z);

  // ── simulation ───────────────────────────────────────────────────────────
  const pulseGeo = new SphereGeometry(0.06, 14, 10);
  const blockGeo = rbox(0.36, 0.36, 0.36, 0.06);
  const pulses = [];
  const blocks = [];
  const st = { phase: 'broadcast', round: 1, t: 0, train: Array(N).fill(0), received: Array(N).fill(false), scan: Array(N).fill(0), scanning: -1, merged: 0, rejected: 0 };
  let dirty = true;
  let pulse = 0;
  let waveT = 1;
  let speedUp = 1;
  const tmp = new Vector3();

  const startRound = () => {
    st.phase = 'broadcast';
    st.t = 0;
    st.train.fill(0);
    st.received.fill(false);
    st.scan.fill(0);
    st.scanning = -1;
    st.merged = 0;
    st.rejected = 0;
    dirty = true;
    for (let i = 0; i < N; i++) {
      const m = new Mesh(pulseGeo, new MeshBasicMaterial({ color: COL.model.clone(), transparent: true, toneMapped: false }));
      world.add(m);
      pulses.push({ m, c: i, u: 1, delay: i * 0.12 });
    }
    pulse = 0.6;
    emit({ type: 'broadcast', round: st.round });
  };

  const sendUpdate = (c) => {
    const m = new Mesh(blockGeo, new MeshStandardMaterial({ color: COL.update.clone(), emissive: new Color('#2F4BFF'), emissiveIntensity: 0.18, roughness: 0.32, transparent: true }));
    m.scale.setScalar(0.35);
    m.castShadow = true;
    world.add(m);
    blocks.push({ m, c, phase: 'cable', u: 0, x: BELT.x0, y: BLOCK_Y, z: BELT.z, t: 0, a: 1, s: 0.35, scanned: false });
  };

  const disposeMesh = (m) => {
    world.remove(m);
    m.material.dispose();
  };

  S.onUpdate(({ time, dt: rawDt }) => {
    const dt = rawDt * speedUp;
    st.t += dt;

    // phase: broadcast → train
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      if (p.delay > 0) {
        p.delay -= dt;
        p.m.visible = false;
        continue;
      }
      p.m.visible = true;
      p.u -= dt * 0.75;
      if (p.u <= 0) {
        st.received[p.c] = true;
        dirty = true;
        disposeMesh(p.m);
        pulses.splice(i, 1);
        continue;
      }
      curves[p.c].getPointAt(Math.min(0.999, Math.max(0, p.u)), tmp);
      p.m.position.set(tmp.x, tmp.y + 0.08, tmp.z);
    }
    if (st.phase === 'broadcast' && !pulses.length && st.t > 0.3) {
      st.phase = 'train';
      st.t = 0;
      dirty = true;
      emit({ type: 'train' });
    }
    if (st.phase === 'train') {
      let all = true;
      for (let c = 0; c < N; c++) {
        const before = st.train[c];
        st.train[c] = Math.min(1, st.t / (2.0 + c * 0.25));
        if (st.train[c] < 1) all = false;
        if (before < 1 && st.train[c] >= 1) sendUpdate(c);
      }
      dirty = true;
      if (all) {
        st.phase = 'upload';
        st.t = 0;
        emit({ type: 'upload' });
      }
    }

    // update blocks
    blocks.sort((a, b) => b.x - a.x);
    let aheadX = Infinity;
    for (const b of blocks) {
      b.t += dt;
      if (b.phase === 'cable') {
        b.u = Math.min(1, b.u + dt * 0.55);
        curves[b.c].getPointAt(Math.min(0.999, b.u), tmp);
        b.x = tmp.x;
        b.y = tmp.y + 0.12;
        b.z = tmp.z;
        if (b.u >= 1) {
          b.phase = 'hub';
          b.t = 0;
        }
      } else if (b.phase === 'hub') {
        // pops out of the server onto the belt, single file
        if (aheadX - BELT.x0 > 0.62) {
          b.x = BELT.x0;
          b.y = BLOCK_Y;
          b.z = BELT.z;
          b.s += (1 - b.s) * Math.min(1, dt * 6);
          b.phase = 'belt';
        } else {
          b.m.visible = false;
        }
      } else if (b.phase === 'belt') {
        b.m.visible = true;
        b.s += (1 - b.s) * Math.min(1, dt * 6);
        let nx = Math.min(b.x + dt * SPEED, aheadX - 0.62);
        if (!b.scanned && nx >= GATE_X) {
          nx = GATE_X;
          b.phase = 'scan';
          b.t = 0;
          st.phase = 'guard';
          st.scanning = b.c;
          dirty = true;
        }
        b.x = Math.max(b.x, nx);
        if (b.scanned && b.x >= BELT.x1) {
          b.phase = 'merge';
          b.t = 0;
          b.from = new Vector3(b.x, b.y, b.z);
        }
      } else if (b.phase === 'scan') {
        st.scan[b.c] = Math.min(1, b.t / 1.4);
        dirty = true;
        if (BAD[b.c] && b.t > 0.9) {
          b.m.material.color.lerp(COL.signal, Math.min(1, dt * 5));
          b.m.material.emissive.lerp(COL.signal, Math.min(1, dt * 5));
        }
        if (b.t > 1.6) {
          b.scanned = true;
          st.scanning = -1;
          if (BAD[b.c]) {
            st.rejected += 1;
            b.phase = 'exit';
            emit({ type: 'reject', client: b.c + 1, attack: ATTACK[b.c] });
          } else {
            b.phase = 'belt';
            emit({ type: 'trust', client: b.c + 1 });
          }
        }
      } else if (b.phase === 'exit') {
        b.x = Math.min(b.x + dt * SPEED, BIN.x);
        if (b.x >= BIN.x) {
          b.phase = 'drop';
          b.t = 0;
        }
      } else if (b.phase === 'drop') {
        if (b.z < BIN.z) b.z = Math.min(BIN.z, b.z + dt * 1.3);
        else {
          b.y -= dt * 0.9;
          b.a -= dt * 1.2;
        }
      } else if (b.phase === 'merge') {
        const k = Math.min(1, b.t / 0.9);
        tmp.lerpVectors(b.from, domeCenter, k);
        b.x = tmp.x;
        b.z = tmp.z;
        b.y = tmp.y + Math.sin(Math.PI * k) * 0.5;
        b.s = 1 - k * 0.85;
        if (k >= 1) {
          b.a = 0;
          st.merged += 1;
          pulse = 1;
          waveT = 0;
          dirty = true;
          emit({ type: 'merge', client: b.c + 1 });
        }
      }
      if (b.phase === 'belt' || b.phase === 'scan' || b.phase === 'exit') aheadX = Math.min(aheadX, b.x);
      const jitter = b.phase === 'scan' && BAD[b.c] && b.t > 0.9 ? Math.sin(time * 60) * 0.012 : 0;
      b.m.position.set(b.x + jitter, b.y, b.z);
      b.m.scale.setScalar(b.s);
      b.m.material.opacity = Math.max(0, Math.min(1, b.a));
    }
    for (let i = blocks.length - 1; i >= 0; i--) {
      if (blocks[i].a <= 0) {
        disposeMesh(blocks[i].m);
        blocks.splice(i, 1);
      }
    }
    if ((st.phase === 'upload' || st.phase === 'guard') && !blocks.length) {
      st.phase = 'aggregate';
      st.t = 0;
      dirty = true;
      emit({ type: 'aggregate', merged: st.merged, rejected: st.rejected, round: st.round });
    }
    if (st.phase === 'aggregate' && st.t > 2.6) {
      st.round += 1;
      speedUp = 1;
      startRound();
    }

    // visuals
    for (let c = 0; c < N; c++) {
      const cl = clients[c];
      const training = st.phase === 'train' && st.train[c] < 1;
      cl.prog.scale.z = Math.max(0.001, st.train[c]);
      cl.ledMat.color.copy(training ? COL.update : st.received[c] ? COL.model : COL.idle).lerp(COL.white, training ? (Math.sin(time * 10) * 0.5 + 0.5) * 0.3 : 0);
      const busy = blocks.some((b) => b.c === c && b.phase === 'cable') || pulses.some((p) => p.c === c);
      cableMats[c].emissive.copy(busy ? COL.update : COL.cable).multiplyScalar(busy ? 0.25 : 0);
    }
    beltTex.offset.x -= (dt * SPEED * beltTex.repeat.x) / beltLen;
    const scanningBad = st.scanning >= 0 && BAD[st.scanning];
    const on = st.scanning >= 0;
    lineA.position.x = on ? Math.sin(time * 5) * 0.45 : -0.45;
    lineB.position.x = on ? Math.sin(time * 5 + Math.PI) * 0.45 : 0.45;
    beamA.opacity = on ? 0.22 : 0.07;
    beamB.opacity = on ? 0.22 : 0.07;
    feedMat.opacity = on ? 0.55 + Math.sin(time * 8) * 0.2 : 0.15;
    bandMat.emissiveIntensity = scanningBad ? 0.9 + Math.sin(time * 14) * 0.3 : 0.4;
    net.rotation.y += dt * 0.35;
    pulse *= Math.exp(-dt * 2.2);
    nodeMat.color.copy(COL.model).lerp(COL.white, pulse * 0.8);
    netLineMat.opacity = 0.3 + pulse * 0.6;
    if (waveT < 1) {
      waveT = Math.min(1, waveT + dt * 1.1);
      wave.scale.setScalar(1 + waveT * 1.8);
      waveMat.opacity = (1 - waveT) * 0.9;
    }
    if (dirty) {
      dirty = false;
      drawTrain(scrTrain, st);
      drawGuard(scrGuard, st);
      drawAgg(scrAgg, st);
    }
  });

  // click → fast-forward the current round
  S.onClick(() => {
    speedUp = 2.5;
  });

  drawTrain(scrTrain, st);
  drawGuard(scrGuard, st);
  drawAgg(scrAgg, st);
  startRound();

  const baseDispose = S.api.dispose;
  S.api.dispose = () => {
    pulses.forEach((p) => p.m.material.dispose());
    blocks.forEach((b) => b.m.material.dispose());
    baseDispose();
    pulseGeo.dispose();
    blockGeo.dispose();
    beltTex.dispose();
  };
  S.api.ready();
  return S.api;
}
