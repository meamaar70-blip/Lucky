// تست موتور واقعی در محیط سرور: import همان studio.ts + shim DOM/canvas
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
]) {
  try {
    GlobalFonts.registerFromPath(path.join(root, file), family);
  } catch (e) {
    console.warn('font', family, e.message);
  }
}

// shimهای DOM که analysis.ts انتظار دارد
globalThis.document = {
  createElement(tag) {
    if (tag !== 'canvas') throw new Error('only canvas');
    const c = createCanvas(1, 1);
    return c;
  },
};
globalThis.Image = class {
  constructor() {
    this.naturalWidth = 0;
    this.naturalHeight = 0;
  }
};
// makeCanvas در analysis از document.createElement استفاده می‌کند؛ @napi-rs/canvas همان API را دارد

// باندل کردن موتور با esbuild تا مستقل از رزولوشن ماژول TS در Node اجرا شود
const esbuild = await import('esbuild');
await esbuild.build({
  entryPoints: [path.join(root, 'src/lib/studio.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: path.join(root, 'tmp/engine.bundle.mjs'),
  logLevel: 'silent',
});
const { renderScene, STYLES, SCENES } = await import('../tmp/engine.bundle.mjs');
const analysis = await (async () => {
  const esb = await import('esbuild');
  await esb.build({ entryPoints: [path.join(root, 'src/lib/analysis.ts')], bundle: true, format: 'esm', platform: 'neutral', outfile: path.join(root, 'tmp/analysis.bundle.mjs'), logLevel: 'silent' });
  return import('../tmp/analysis.bundle.mjs');
})();

const img = await loadImage(path.join(root, 'public/samples/ring.jpg'));
const imgW = await loadImage(path.join(root, 'public/samples/woman.jpg'));
const imgE = await loadImage(path.join(root, 'public/samples/earrings.jpg'));

function fakeRect(img, x = 0.16, y = 0.2, w = 0.68, h = 0.6) {
  return {
    x: img.width * x, y: img.height * y, w: img.width * w, h: img.height * h,
    cx: img.width * (x + w / 2), cy: img.height * (y + h / 2),
    tight: { x: img.width * x, y: img.height * y, w: img.width * w, h: img.height * h },
  };
}

// نقاب پیکسلی سبک (در مرورگر تحلیل واقعی انجام می‌شود)
const { createCanvas: cc } = await import('@napi-rs/canvas');
function borderAvg(img) {
  const c = cc(48, 48); const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, 48, 48);
  const d = ctx.getImageData(0, 0, 48, 48).data; let r=0,g=0,b=0,n=0;
  const pick=(x,y)=>{const i=(y*48+x)*4;r+=d[i];g+=d[i+1];b+=d[i+2];n++;};
  for(let i=0;i<48;i+=2){pick(i,1);pick(i,46);pick(1,i);pick(46,i);}
  return [r/n,g/n,b/n];
}
function detectRect(img) {
  const S=160, sc=Math.min(S/img.naturalWidth,S/img.naturalHeight);
  const w=Math.round(img.naturalWidth*sc), h=Math.round(img.naturalHeight*sc);
  const c=cc(w,h), ctx=c.getContext('2d'); ctx.drawImage(img,0,0,w,h);
  const d=ctx.getImageData(0,0,w,h).data; const bg=borderAvg(img);
  const mask=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
    const dd=Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2]);
    if(dd>60) mask[y*w+x]=1;}
  let x0=w,y0=h,x1=0,y1=0,cnt=0;
  const seen=new Uint8Array(w*h);
  // biggest component
  let comps=[];
  for(let sy=0;sy<h;sy++)for(let sx=0;sx<w;sx++){const idx=sy*w+sx; if(seen[idx]||!mask[idx])continue;
    const st=[idx];seen[idx]=1;let a=0,bx0=sx,bx1=sx,by0=sy,by1=sy;
    while(st.length){const cur=st.pop();const cx=cur%w,cy=(cur-cx)/w;a++;
      if(cx<bx0)bx0=cx;if(cx>bx1)bx1=cx;if(cy<by0)by0=cy;if(cy>by1)by1=cy;
      for(const nb of [cur-1,cur+1,cur-w,cur+w]){if(nb<0||nb>=w*h)continue;if(seen[nb]||!mask[nb])continue;seen[nb]=1;st.push(nb);}}
    if(a>cnt){cnt=a;x0=bx0;x1=bx1;y0=by0;y1=by1;}
  }
  if(cnt<50) return { x:img.naturalWidth*0.15,y:img.naturalHeight*0.2,w:img.naturalWidth*0.7,h:img.naturalHeight*0.6, cx:img.naturalWidth*0.5,cy:img.naturalHeight*0.5, tight:null };
  const k=img.naturalWidth/w, ky=img.naturalHeight/h;
  const X=x0*k, Y=y0*ky, W=(x1-x0+1)*k, H=(y1-y0+1)*ky;
  return { x:X,y:Y,w:W,h:H,cx:X+W/2,cy:Y+H/2, tight:{x:X,y:Y,w:W,h:H} };
}

const baseProject = {
  subject: 'ring', material: 'طلای ۱۸ عیار', mood: 'quiet', story: '',
  format: 'portrait', style: 'editorial', scene: 'auto', camera: 'hero', frame: 'print',
  lightAngle: 35, intensity: 0.7, grain: 0.2, vignette: 0.35, cutout: true, protect: true,
  showMeta: true, textMode: 'hook', brand: 'لاکی',
  headline: 'یک حلقه، و تمامِ یک روز.', price: '۲٬۴۰۰٬۰۰۰', cta: '', seed: 12,
};

const SHOTS = [
  { name: '01-print-editorial', img: img, project: { style: 'editorial', scene: 'auto', frame: 'print', camera: 'hero' }, size: [1080, 1350] },
  { name: '01b-full-editorial', img: img, project: { style: 'editorial', scene: 'auto', frame: 'full', camera: 'hero' }, size: [1080, 1350] },
  { name: '02-print-noir-lb', img: img, project: { style: 'noir', scene: 'auto', frame: 'print', camera: 'hero' }, size: [1080, 1350] },
  { name: '03-print-story-film', img: img, project: { style: 'film', scene: 'auto', frame: 'print', camera: 'flatlay' }, size: [1080, 1920] },
  { name: '04-print-gallery', img: img, project: { style: 'gallery', scene: 'velvet', frame: 'print', camera: 'hero' }, size: [1080, 1350] },
  { name: '05-print-amber-macro', img: img, project: { style: 'amber', scene: 'silk', frame: 'print', camera: 'macro' }, size: [1080, 1350] },
  { name: '06-woman-print', img: imgW, project: { style: 'film', scene: 'auto', frame: 'print', camera: 'hero' }, size: [1080, 1350], rect: { x: 0, y: 0, w: 0, h: 0 } },
  { name: '07-earrings-print', img: imgE, project: { style: 'amber', scene: 'paper', frame: 'print', camera: 'flatlay' }, size: [1080, 1080], rect: { x: 0, y: 0, w: 0, h: 0 } },
  { name: '07b-earrings-full', img: imgE, project: { style: 'amber', scene: 'paper', frame: 'full', camera: 'flatlay' }, size: [1080, 1080], rect: { x: 0, y: 0, w: 0, h: 0 } },
  { name: '08-chrome-print', img: img, project: { style: 'chrome', scene: 'stone', frame: 'print', camera: 'mirror' }, size: [1080, 1350] },
];

const only = process.argv[2];
const noRect = (r) => !r || (r.w === 0 && r.h === 0);
for (const shot of SHOTS) {
  if (only && only !== 'all' && !shot.name.includes(only)) continue;
  const p = { ...baseProject, ...shot.project };
  let rect = noRect(shot.rect) ? detectRect(shot.img) : shot.rect;
  let mask;
  if (noRect(shot.rect)) {
    const seg = analysis.segmentProduct(shot.img);
    if (seg.coverage > 0.02 && seg.coverage < 0.92) { rect = seg.rect; mask = seg.mask; }
    console.log('  coverage', seg.coverage.toFixed(3), 'rect', Math.round(seg.rect.w), 'x', Math.round(seg.rect.h), 'of', shot.img.width, shot.img.height);
  }
  const canvas = createCanvas(shot.size[0], shot.size[1]);
  const t0 = Date.now();
  renderScene(canvas, {
    image: shot.img,
    mask,
    rect,
    project: p,
    scene: SCENES.find((s) => s.id === p.scene) ?? SCENES[0],
    style: STYLES.find((s) => s.id === p.style) ?? STYLES[0],
    width: shot.size[0],
    height: shot.size[1],
    seed: p.seed,
  });
  fs.mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const out = path.join(root, 'tmp', `t-${shot.name}.jpg`);
  fs.writeFileSync(out, canvas.toBuffer('image/jpeg', 92));
  console.log('ok', shot.name, `${Date.now() - t0}ms`);
}
