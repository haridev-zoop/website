// Optimises the raw Figma exports in assets-src/ into small WebP files in public/img/.
// Run with: npm run assets
import sharp from 'sharp';
import { mkdir, readdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets-src';
const OUT = 'public/img';
await mkdir(OUT, { recursive: true });

const job = async (src, out, fn = (s) => s, q = 80) => {
  let img = sharp(path.join(SRC, src));
  img = await fn(img);
  const info = await img.webp({ quality: q, alphaQuality: 90, effort: 6, smartSubsample: true })
    .toFile(path.join(OUT, out));
  console.log(out.padEnd(28), `${info.width}x${info.height}`, `${(info.size / 1024).toFixed(1)}kB`);
};
const trim = (w) => async (s) => {
  const buf = await s.trim({ threshold: 1 }).toBuffer();
  return w ? sharp(buf).resize({ width: w, withoutEnlargement: true }) : sharp(buf);
};

// Sky textures
await job('hero/fabric.png', 'fabric.webp', (s) => s.resize({ width: 560 }).grayscale().blur(1), 30);
await job('hero/grid-paper.png', 'grid-paper.webp', (s) => s.rotate(90).resize({ width: 1400 }), 50);
await job('hero/torn-edge.png', 'torn-edge.webp', (s) => s.rotate(-90), 80);

// Clouds + stickers
await job('hero/cloud-puff.png', 'cloud-puff.webp', trim(900), 78);
await job('hero/cloud-torn-a.png', 'cloud-torn-a.webp', trim(920), 78);
await job('hero/cloud-torn-b.png', 'cloud-torn-b.webp', trim(660), 62);
await job('hero/starburst.png', 'starburst.webp', trim(640), 66);
// MRP tag: the source has a baked-in twine; cut it off above the eyelet row so the page can tie a live thread to the tag
// (at 320px wide the tag's top edge sits at y≈146; the eyelet ends up at ~(71,17) in the 243x290 result)
await job('hero/price-tag.png', 'tag-body.webp', async (s) => {
  const { data, info } = await (await trim(320)(s)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < Math.min(146, info.height); y++) for (let x = 0; x < info.width; x++) data[(y * info.width + x) * 4 + 3] = 0;
  const cut = await sharp(data, { raw: info }).png().toBuffer();
  return sharp(cut).trim({ threshold: 1 });
}, 82);

// ZOOP letters (keep their 16px transparent padding so geometry matches Figma)
for (const f of await readdir(path.join(SRC, 'letters'))) {
  await job(`letters/${f}`, `l-${f.replace('.png', '.webp')}`, (s) => s, 88);
}

// Products
await job('products/jacket.png', 'p-jacket.webp', trim(560), 82);
await job('products/sneakers-red.png', 'p-sneaker.webp', async (s) => {
  const buf = await s.extract({ left: 0, top: 245, width: 1080, height: 494 }).toBuffer();
  return trim(620)(sharp(buf));
}, 82);
await job('products/perfume.png', 'p-perfume.webp', trim(), 90);
await job('products/sunglasses.png', 'p-shades.webp', trim(), 90);
await job('products/court-sneaker.png', 'p-court.webp', trim(), 90);

// Inline doodads
await job('misc/megaphone.png', 'megaphone.webp', trim(220), 82);

// Category polaroids
for (const f of await readdir(path.join(SRC, 'categories'))) {
  await job(`categories/${f}`, `c-${f.replace('.png', '.webp')}`, (s) => s, 74);
}
await copyFile(path.join(SRC, 'misc/qr.svg'), path.join(OUT, 'qr.svg'));

// public/img/fabric-tile.webp is a high-passed 256px crop of hero/fabric.png (denim grain that tiles seamlessly),
// generated once with: crop(200,300,256,256) → subtract gaussian blur(6) → +128 → contrast ×1.6 → WebP q40.
// Fonts in public/fonts are pyftsubset'd from @fontsource-variable/inter, geist and @fontsource/gasoek-one
// to ASCII + typographic punctuation (₹ ships separately as inter-rupee*.woff2). See README.
