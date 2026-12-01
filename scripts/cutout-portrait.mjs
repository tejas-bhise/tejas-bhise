// Step 1 — background removal, fully local and free.
// Runs MODNet (portrait matting, Apache-2.0) through transformers.js to get a soft
// alpha matte with hair detail, then writes a transparent PNG with the SAME
// framing and dimensions as the source photo.
//   needs: npm i @huggingface/transformers sharp   (kept out of the site's deps)
//   usage: node scripts/cutout-portrait.mjs assets/portrait/source.jpeg assets/portrait/cutout.png
import sharp from 'sharp';
import { AutoModel, AutoProcessor, RawImage } from '@huggingface/transformers';

const [input = 'assets/portrait/source.jpeg', output = 'assets/portrait/cutout.png'] = process.argv.slice(2);

const model = await AutoModel.from_pretrained('Xenova/modnet', { dtype: 'fp32' });
const processor = await AutoProcessor.from_pretrained('Xenova/modnet');

const image = await RawImage.read(input);
const { pixel_values } = await processor(image);
const { output: matte } = await model({ input: pixel_values });

// matte: [1, 1, h, w] in 0..1 → 8-bit, resized back to the photo's exact size
const [, , mh, mw] = matte.dims;
const m8 = Buffer.alloc(mh * mw);
for (let i = 0; i < m8.length; i++) m8[i] = Math.round(Math.min(1, Math.max(0, matte.data[i])) * 255);
const { width, height } = await sharp(input).metadata();
const alpha = await sharp(m8, { raw: { width: mw, height: mh, channels: 1 } })
  .resize(width, height, { kernel: 'lanczos3' })
  .extractChannel(0) // keep exactly one channel
  .raw()
  .toBuffer();
if (alpha.length !== width * height) throw new Error(`alpha size mismatch: ${alpha.length}`);

const rgb = await sharp(input).removeAlpha().raw().toBuffer();
const rgba = Buffer.alloc(width * height * 4);
for (let i = 0; i < width * height; i++) {
  rgba[i * 4] = rgb[i * 3];
  rgba[i * 4 + 1] = rgb[i * 3 + 1];
  rgba[i * 4 + 2] = rgb[i * 3 + 2];
  rgba[i * 4 + 3] = alpha[i];
}
await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toFile(output);
console.log(`cutout written: ${output} (${width}×${height})`);
