// Step 2 — builds the responsive transparent portrait assets.
//   assets/portrait/source.jpeg = original high-resolution photo (RGB source)
//   assets/portrait/cutout.png  = background-removed cutout, same framing (alpha source)
// The cutout's alpha is resized to the photo's dimensions and applied to the
// ORIGINAL photo, so the face stays as sharp as the original. Only a thin band of
// semi-transparent edge pixels is cleaned (the studio-blue backdrop is un-mixed and
// blue spill suppressed) so there is no halo on light or dark backgrounds.
//   usage: npm run images
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const SRC = 'assets/portrait/source.jpeg';
const CUT = 'assets/portrait/cutout.png';
const OUT = 'public/portrait';
mkdirSync(OUT, { recursive: true });

const { width, height } = await sharp(SRC).metadata();
const N = width * height;

const alphaRaw = await sharp(CUT)
  .ensureAlpha()
  .extractChannel('alpha')
  .resize(width, height, { kernel: 'lanczos3' })
  .blur(0.8)
  .raw()
  .toBuffer();
// wide blur of the mask marks the edge band (where any transparency is near)
const alphaWide = await sharp(alphaRaw, { raw: { width, height, channels: 1 } }).blur(3).extractChannel(0).raw().toBuffer();
const rgb = await sharp(SRC).removeAlpha().raw().toBuffer();

// backdrop colour: median of the two top corners of the original photo
const samples = [];
for (let y = 6; y < 60; y++)
  for (const x0 of [6, width - 60])
    for (let x = x0; x < x0 + 54; x++) samples.push([rgb[(y * width + x) * 3], rgb[(y * width + x) * 3 + 1], rgb[(y * width + x) * 3 + 2]]);
const med = (k) => samples.map((s) => s[k]).sort((a, b) => a - b)[samples.length >> 1];
const B = [med(0), med(1), med(2)];

// colour extension (float precision): average colour of the nearby SOLID interior,
// used for edge pixels so semi-transparent hair/edges carry the subject's colour,
// not the backdrop's
const boxBlur = (src, r) => {
  const tmp = new Float32Array(N);
  const out = new Float32Array(N);
  for (let y = 0; y < height; y++) {
    let acc = 0;
    const row = y * width;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(width - 1, Math.max(0, x))];
    for (let x = 0; x < width; x++) {
      tmp[row + x] = acc;
      acc += src[row + Math.min(width - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < width; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(height - 1, Math.max(0, y)) * width + x];
    for (let y = 0; y < height; y++) {
      out[y * width + x] = acc;
      acc += tmp[Math.min(height - 1, y + r + 1) * width + x] - tmp[Math.max(0, y - r) * width + x];
    }
  }
  return out;
};
const solid = new Float32Array(N);
for (let i = 0; i < N; i++) solid[i] = alphaRaw[i] > 245 ? 1 : 0;
const extW = boxBlur(boxBlur(solid, 6), 6);
const extC = [0, 1, 2].map((c) => {
  const ch = new Float32Array(N);
  for (let i = 0; i < N; i++) ch[i] = rgb[i * 3 + c] * solid[i];
  return boxBlur(boxBlur(ch, 6), 6);
});

const rgba = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  // tighten the matte a touch so no backdrop fringe survives
  const a = Math.min(1, Math.max(0, (alphaRaw[i] / 255 - 0.1) / 0.9));
  let r = rgb[i * 3];
  let g = rgb[i * 3 + 1];
  let b = rgb[i * 3 + 2];
  const edge = alphaWide[i] < 252 && a > 0;
  if (edge) {
    // un-mix the backdrop: I = a·F + (1−a)·B  →  F = (I − (1−a)·B) / a
    const k = Math.max(a, 0.2);
    let ur = (r - (1 - a) * B[0]) / k;
    let ug = (g - (1 - a) * B[1]) / k;
    let ub = (b - (1 - a) * B[2]) / k;
    // blend toward the interior colour the more transparent the pixel is
    const w = extW[i];
    if (w > 1) {
      const er = extC[0][i] / w;
      const eg = extC[1][i] / w;
      const eb = extC[2][i] / w;
      const t = Math.min(1, (1 - a) * 1.6);
      ur = ur * (1 - t) + er * t;
      ug = ug * (1 - t) + eg * t;
      ub = ub * (1 - t) + eb * t;
    }
    // suppress any remaining blue spill
    const cap = Math.max(ur, ug) * 1.04;
    if (ub > cap) ub = cap;
    r = ur;
    g = ug;
    b = ub;
  }
  rgba[i * 4] = Math.max(0, Math.min(255, Math.round(r)));
  rgba[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g)));
  rgba[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b)));
  rgba[i * 4 + 3] = Math.round(a * 255);
}
const cutout = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();

for (const w of [1100, 720, 420]) {
  await sharp(cutout)
    .resize({ width: Math.min(w, width) })
    .webp({ quality: 90, alphaQuality: 95, smartSubsample: true })
    .toFile(`${OUT}/portrait-${w}.webp`);
}
console.log(`portrait assets built (${width}×${height}, backdrop ${B.join(',')})`);
