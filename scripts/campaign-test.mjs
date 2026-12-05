// تستِ ستِ تبلیغاتی: هر ۱۲ قاب را از هر عکس نمونه می‌سازد،
// خروجی را در tmp/ads-* ذخیره می‌کند و «یکسانی پیکسلی» ناحیه‌ی محصول را می‌سنجد.
// اجرا: node scripts/campaign-test.mjs [ring|earrings|woman|all]
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
fs.mkdirSync(path.join(root, 'tmp'), { recursive: true });

for (const [file, family] of [
  ['node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-600-normal.woff2', 'Naskh'],
  ['node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2', 'Naskh'],
  ['node_modules/@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2', 'Playfair'],
  ['node_modules/@fontsource/vazirmatn/files/vazirmatn-arabic-600-normal.woff2', 'Vazir'],
  ['node_modules/@fontsource/vazirmatn/files/vazirmatn-arabic-400-normal.woff2', 'Vazir'],
]) {
  try {
    GlobalFonts.registerFromPath(path.join(root, file), family);
  } catch (e) {
    console.warn('font', family, e.message);
  }
}

globalThis.document = { createElement: () => createCanvas(1, 1) };

const esbuild = await import('esbuild');
const bundle = async (entry, out) => {
  await esbuild.build({
    entryPoints: [path.join(root, entry)],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    outfile: path.join(root, out),
    logLevel: 'silent',
  });
  return import(path.join(root, out));
};
const campaignMod = await bundle('src/lib/campaign.ts', 'tmp/campaign.bundle.mjs');
const studio = await bundle('src/lib/studio.ts', 'tmp/engine.bundle.mjs');
const analysis = await bundle('src/lib/analysis.ts', 'tmp/analysis.bundle.mjs');
const { buildCampaign, campaignSummary } = campaignMod;
const { renderScene, verifyIntegrity, STYLES, SCENES } = studio;

const SIZES = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };

const base = {
  subject: 'ring', material: 'طلای ۱۸ عیار', mood: 'quiet', story: '',
  format: 'portrait', frame: 'print', style: 'editorial', scene: 'auto', camera: 'hero',
  lightAngle: 35, intensity: 0.6, grain: 0.16, vignette: 0.28, cutout: false,
  protect: true, showMeta: true, textMode: 'hook', brand: 'لاکی',
  headline: 'یک حلقه، و تمامِ یک روز.', price: '۲٬۴۰۰٬۰۰۰', cta: '', seed: 4172,
};
const SUBJECT_OF = { ring: 'ring', earrings: 'earrings', woman: 'necklace' };

const only = process.argv[2] ?? 'all';
const files = only === 'all' ? ['ring', 'earrings', 'woman'] : [only];
let worstMax = 0;

for (const file of files) {
  const img = await loadImage(path.join(root, `public/samples/${file}.jpg`));
  const seg = analysis.segmentProduct(img);
  const specs = buildCampaign({ ...base, subject: SUBJECT_OF[file] ?? 'ring' }, 12, 0);
  const dir = path.join(root, `tmp/ads-${file}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  let maxDiff = 0;
  let meanDiff = 0;
  let checked = 0;
  for (const [i, ad] of specs.entries()) {
    const p = ad.project;
    const [w, h] = SIZES[p.format] ?? SIZES.portrait;
    const scene = SCENES.find((s) => s.id === p.scene) ?? SCENES[0];
    const style = STYLES.find((s) => s.id === p.style) ?? STYLES[0];
    const input = { image: img, mask: seg.mask, rect: seg.rect, project: p, scene, style, width: w, height: h, seed: p.seed };

    const canvas = createCanvas(w, h);
    const t0 = Date.now();
    renderScene(canvas, input);
    fs.writeFileSync(
      path.join(dir, `${String(i + 1).padStart(2, '0')}-${ad.id}.jpg`),
      canvas.toBuffer('image/jpeg', 91),
    );

    const audit = verifyIntegrity(input);
    if (audit.max > maxDiff) maxDiff = audit.max;
    if (audit.mean > meanDiff) meanDiff = audit.mean;
    checked += audit.checked;
    console.log(
      `${String(i + 1).padStart(2, '0')} ${ad.title} — ${ad.purpose} — ${p.format} ${w}x${h} — ${Date.now() - t0}ms — diff max ${audit.max}`,
    );
  }
  worstMax = Math.max(worstMax, maxDiff);
  console.log(
    `\n${file}: ${specs.length} frames — mean ${meanDiff.toFixed(3)} / max ${maxDiff} over ${checked} pixels`,
  );
  fs.writeFileSync(path.join(dir, 'README.txt'), campaignSummary(specs, 'لاکی'));
}

console.log(worstMax === 0 ? '\nALL FRAMES PIXEL-IDENTICAL ✔' : `\nDIFF FOUND: max ${worstMax} ✘`);
process.exitCode = worstMax === 0 ? 0 : 1;
