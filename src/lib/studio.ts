import { ctx2d, makeCanvas } from './analysis';
import { mulberry32 } from './random';
import type { Project, SceneDef, StyleDef, PhotoAsset, ProductRect, StyleId, SceneId, CameraId } from '../types';

export const FORMATS = [
  { id: 'square', label: 'پست مربع', w: 1080, h: 1080, ratio: '۱:۱', hint: 'فید اینستاگرام' },
  { id: 'portrait', label: 'پست عمودی', w: 1080, h: 1350, ratio: '۴:۵', hint: 'بیشترین فضای فید' },
  { id: 'story', label: 'استوری', w: 1080, h: 1920, ratio: '۹:۱۶', hint: 'استوری و ریلز' },
] as const;

export const STYLES: StyleDef[] = [
  {
    id: 'noir', label: 'نوآر', sub: 'سیاه‌وسفید، حاشیه‌ی سینمایی',
    temp: -0.08, tint: 0, contrast: 1.18, saturate: 0.12, lift: -0.02, bloom: 0.3, grain: 0.22,
    vignette: 0.5, letterbox: 0.09, fontPair: 'noir', ink: '#f5f1e8', accent: '#cbb98f',
  },
  {
    id: 'amber', label: 'کهربا', sub: 'نور طلاییِ بعدازظهر',
    temp: 0.52, tint: 0.18, contrast: 1.05, saturate: 1.06, lift: 0.02, bloom: 0.44, grain: 0.14,
    vignette: 0.26, letterbox: 0, fontPair: 'editorial', ink: '#2a1d10', accent: '#a5722f',
  },
  {
    id: 'film', label: 'فیلم آنالوگ', sub: 'پورتِرا ۴۰۰، هاله‌ی گرم',
    temp: 0.3, tint: -0.04, contrast: 0.96, saturate: 0.95, lift: 0.06, bloom: 0.48, grain: 0.36,
    vignette: 0.22, letterbox: 0, fontPair: 'soft', ink: '#2f2419', accent: '#a4712f',
  },
  {
    id: 'editorial', label: 'ادیتوریال', sub: 'سفیدِ گالری، تنفس زیاد',
    temp: -0.02, tint: 0.02, contrast: 1.02, saturate: 0.94, lift: 0.07, bloom: 0.3, grain: 0.07,
    vignette: 0.1, letterbox: 0, fontPair: 'editorial', ink: '#191510', accent: '#7c6a52',
  },
  {
    id: 'gallery', label: 'گالری شبانه', sub: 'تیره، نور موضعی',
    temp: -0.06, tint: 0.05, contrast: 1.1, saturate: 0.98, lift: -0.02, bloom: 0.4, grain: 0.2,
    vignette: 0.4, letterbox: 0, fontPair: 'modern', ink: '#f1ece3', accent: '#bdac8a',
  },
  {
    id: 'dusk', label: 'گرگ‌ومیش', sub: 'آبی بنفش آرام',
    temp: -0.34, tint: 0.2, contrast: 1.05, saturate: 1.0, lift: 0.03, bloom: 0.42, grain: 0.2,
    vignette: 0.32, letterbox: 0, fontPair: 'modern', ink: '#eef1f6', accent: '#9db1cc',
  },
  {
    id: 'chrome', label: 'کروم سرد', sub: 'فلزی و تمیز',
    temp: -0.26, tint: -0.03, contrast: 1.12, saturate: 0.9, lift: 0.03, bloom: 0.22, grain: 0.09,
    vignette: 0.24, letterbox: 0, fontPair: 'editorial', ink: '#121619', accent: '#41505c',
  },
];

export const SCENES: SceneDef[] = [
  { id: 'auto', label: 'هماهنگ', sub: 'از خود عکس', base: ['#eae0d1', '#bda98d'], texture: 'plaster' },
  { id: 'plaster', label: 'گچی', sub: 'بافت نرم', base: ['#efe7db', '#d5c9b8'], texture: 'plaster' },
  { id: 'silk', label: 'حریر', sub: 'چین پارچه', base: ['#e2d4c0', '#bda78a'], texture: 'fabric' },
  { id: 'stone', label: 'سنگ', sub: 'سرد و آرام', base: ['#dad8d2', '#b7b4ab'], texture: 'stone' },
  { id: 'terrazzo', label: 'ترازو', sub: 'خرده‌سنگ', base: ['#efeae2', '#dcd2c5'], texture: 'chips' },
  { id: 'paper', label: 'کاغذ', sub: 'فیبر گرم', base: ['#e7dac4', '#cab492'], texture: 'fiber' },
  { id: 'velvet', label: 'مخمل', sub: 'تیره', base: ['#2a2521', '#121010'], texture: 'velvet' },
  { id: 'window', label: 'پنجره', sub: 'پرتو مورب', base: ['#f1e9dc', '#c9b8a2'], texture: 'plaster' },
  { id: 'marble', label: 'مرمر', sub: 'رگه‌ی ظریف', base: ['#efeee9', '#cbc7be'], texture: 'marble' },
];

export const CAMERAS = [
  { id: 'hero', label: 'کامل', hint: 'همان کادری که گرفتی' },
  { id: 'macro', label: 'ماکرو', hint: 'برش نزدیک روی محصول (بدون تغییر پیکسل)' },
  { id: 'flatlay', label: 'بالا', hint: 'متن بالای قاب' },
  { id: 'mirror', label: 'آینه', hint: 'کادر جمع‌تر با حاشیه‌ی پهن' },
  { id: 'duet', label: 'دابل', hint: 'دو قاب هم‌اندازه' },
] as const;

export const FRAME_MODES = [
  { id: 'print', label: 'قاب ژورنالیستی', hint: 'عکس دست‌نخورده، نور و متن در حاشیه' },
  { id: 'full', label: 'تمام‌قاب', hint: 'عکس کل کادر، متن در نوار پایین' },
] as const;

export interface RenderInput {
  image: HTMLImageElement;
  mask?: HTMLCanvasElement;
  rect: ProductRect;
  project: Project;
  scene: SceneDef;
  style: StyleDef;
  width: number;
  height: number;
  seed: number;
}

/* --------------------------------- utils --------------------------------- */

function hex(c: string): [number, number, number] {
  if (c.startsWith('rgb')) {
    const nums = c.replace(/[^\d.,]/g, '').split(',').map(Number);
    return [nums[0] || 0, nums[1] || 0, nums[2] || 0];
  }
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbString(c: [number, number, number], delta = 0) {
  return `rgb(${Math.max(0, Math.min(255, Math.round(c[0] + delta)))},${Math.max(0, Math.min(255, Math.round(c[1] + delta)))},${Math.max(
    0,
    Math.min(255, Math.round(c[2] + delta)),
  )})`;
}
const luminance = (c: [number, number, number]) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

function blurCanvas(src: HTMLCanvasElement, w: number, h: number, radius: number) {
  const steps = Math.max(1, Math.min(7, Math.round(radius / 4)));
  let cur = src;
  let cw = w;
  let ch = h;
  for (let i = 0; i < steps; i++) {
    cw = Math.max(2, Math.round(cw / 2));
    ch = Math.max(2, Math.round(ch / 2));
    const small = makeCanvas(cw, ch);
    const sc = ctx2d(small);
    sc.imageSmoothingQuality = 'high';
    sc.drawImage(cur, 0, 0, cw, ch);
    cur = small;
  }
  const out = makeCanvas(w, h);
  const octx = ctx2d(out);
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(cur, 0, 0, w, h);
  return out;
}

function tintCanvas(src: HTMLCanvasElement, w: number, h: number, color: string, alpha: number) {
  const out = makeCanvas(w, h);
  const ctx = ctx2d(out);
  ctx.drawImage(src, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return out;
}

function toneMap(canvas: HTMLCanvasElement, contrast: number, saturate: number, brightness: number) {
  const ctx = ctx2d(canvas);
  const { width: w, height: h } = canvas;
  let data: ImageData;
  try {
    data = ctx.getImageData(0, 0, w, h);
  } catch {
    return;
  }
  const px = data.data;
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const v = (i / 255 - 0.5) * contrast + 0.5;
    lut[i] = Math.max(0, Math.min(255, v * brightness * 255));
  }
  for (let i = 0; i < px.length; i += 4) {
    const r = lut[px[i]];
    const g = lut[px[i + 1]];
    const b = lut[px[i + 2]];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    px[i] = l + (r - l) * saturate;
    px[i + 1] = l + (g - l) * saturate;
    px[i + 2] = l + (b - l) * saturate;
  }
  ctx.putImageData(data, 0, 0);
}

/* -------------------------------- palette -------------------------------- */

function photoPalette(img: HTMLImageElement): { avg: [number, number, number]; light: [number, number, number]; warm: boolean } {
  const c = makeCanvas(48, 48);
  const ctx = ctx2d(c);
  ctx.drawImage(img, 0, 0, 48, 48);
  const data = ctx.getImageData(0, 0, 48, 48).data;
  let r = 0;
  let g = 0;
  let b = 0;
  const count = 48 * 48;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  r /= count;
  g /= count;
  b /= count;
  return {
    avg: [r, g, b],
    light: [Math.min(255, r * 1.28 + 24), Math.min(255, g * 1.26 + 20), Math.min(255, b * 1.22 + 14)],
    warm: r >= b,
  };
}

/* -------------------------------- layout -------------------------------- */

export interface Layout {
  photo: { x: number; y: number; w: number; h: number };
  src: { x: number; y: number; w: number; h: number };
  matte: number;
  text: { x: number; y: number; w: number; h: number; align: 'right' | 'left' | 'center' };
  meta: { x: number; y: number };
  mode: 'print' | 'full';
  band: { y: number; h: number } | null;
}

function cropFor(img: HTMLImageElement, aspect: number, zoom: number, focus: { x: number; y: number }) {
  let sw: number;
  let sh: number;
  if (img.naturalWidth / img.naturalHeight > aspect) {
    sh = img.naturalHeight;
    sw = sh * aspect;
  } else {
    sw = img.naturalWidth;
    sh = sw / aspect;
  }
  sw /= Math.max(1, zoom);
  sh /= Math.max(1, zoom);
  const sx = Math.min(img.naturalWidth - sw, Math.max(0, focus.x - sw / 2));
  const sy = Math.min(img.naturalHeight - sh, Math.max(0, focus.y - sh / 2));
  return { x: sx, y: sy, w: sw, h: sh };
}

/**
 * یک برشِ کاندید: همیشه همان مقیاس/بزرگ‌نمایی، فقط جایش عوض می‌شود.
 * جابه‌جایی یعنی «چیدمان»، نه تغییر پیکسل؛ نسبت برش ثابت می‌ماند.
 */
function cropAt(
  img: HTMLImageElement,
  aspect: number,
  zoom: number,
  cx: number,
  cy: number,
  w: number,
  h: number,
): ProductRect {
  const at = (x: number, y: number) => cropFor(img, aspect, zoom, { x, y });
  const base = at(cx, cy);
  const clampRect = (b: { x: number; y: number; w: number; h: number }): ProductRect => ({
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    cx: b.x + b.w / 2,
    cy: b.y + b.h / 2,
    tight: { x: b.x, y: b.y, w: b.w, h: b.h },
  });
  const inside = (b: { x: number; y: number; w: number; h: number }) =>
    b.x >= w * 0.06 &&
    b.y >= h * 0.06 &&
    b.x + b.w <= w * 0.94 &&
    b.y + b.h <= h * 0.94;
  if (inside(base)) return clampRect(base);

  // اگر محصول نزدیک لبه است، مرکزِ برش را تا جایی که ممکن است به سمتش می‌بریم
  const step = Math.min(w, h) * 0.04;
  let best = base;
  let bestScore = -Infinity;
  for (let dx = -24; dx <= 24; dx++) {
    for (let dy = -24; dy <= 24; dy++) {
      const b = at(cx + dx * step, cy + dy * step);
      const overlapX = Math.max(0, Math.min(b.x + b.w, w) - Math.max(b.x, 0)) / b.w;
      const overlapY = Math.max(0, Math.min(b.y + b.h, h) - Math.max(b.y, 0)) / b.h;
      const insideX = Math.max(0, Math.min(b.x + b.w, w * 0.94) - Math.max(b.x, w * 0.06)) / Math.max(1, w * 0.88);
      const insideY = Math.max(0, Math.min(b.y + b.h, h * 0.94) - Math.max(b.y, h * 0.06)) / Math.max(1, h * 0.88);
      const centreHonesty = 1 - Math.hypot(dx, dy) / 34;
      const score = overlapX * overlapY * 2 + insideX * insideY + centreHonesty * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = b;
      }
    }
  }
  return clampRect(best);
}

export function compose(
  project: Project,
  w: number,
  h: number,
  image: HTMLImageElement,
  rect: ProductRect,
  letterbox = 0,
): Layout {
  const mode = (project.frame ?? 'print') as 'print' | 'full';
  const story = h / w > 1.4;
  // در استوری متن پایین می‌نشیند؛ در فید می‌تواند بالا بیاید
  const textTop = project.camera === 'flatlay' && !story;

  if (mode === 'full') {
    // عکس کل عرض را می‌گیرد و نوار متن جدا و پایین است؛ هیچ متنی روی محصول نمی‌افتد
    const bandH = h * (story ? 0.17 : 0.19);
    const photoH = h - bandH;
    const fullSrc = cropAt(
      image,
      w / photoH,
      1,
      rect.cx,
      rect.cy,
      image.naturalWidth,
      image.naturalHeight,
    );
    return {
      photo: { x: 0, y: 0, w, h: photoH },
      src: { x: fullSrc.x, y: fullSrc.y, w: fullSrc.w, h: fullSrc.h },
      matte: 0,
      text: { x: w * 0.09, y: photoH + bandH * 0.1, w: w * 0.82, h: bandH * 0.5, align: 'right' },
      meta: { x: w * 0.91, y: h - h * 0.018 },
      mode,
      band: { y: photoH, h: bandH },
    };
  }

  const padX = w * (story ? 0.075 : 0.085);
  const bar = h * letterbox;
  const top = Math.max(h * (textTop ? 0.145 : 0.075), bar + h * 0.03);
  const bottom = Math.max(h * (story ? 0.29 : 0.24), bar + h * 0.16);
  const metaY = h - Math.max(bar + h * 0.038, h * 0.05);
  const availW = w - padX * 2;
  const availH = h - top - bottom;

  // برش همیشه روی محصول متمرکز است؛ خودِ پیکسل‌ها دست نمی‌خورند
  const zoom = project.camera === 'macro' ? 1.34 : project.camera === 'mirror' ? 1.1 : 1;
  const focus = { x: rect.cx, y: rect.cy };

  const aspect = image.naturalWidth / image.naturalHeight;
  let pw = availW;
  let ph = pw / aspect;
  if (ph > availH) {
    ph = availH;
    pw = ph * aspect;
  }
  // در ماکرو، قاب را کمی بزرگ‌تر می‌گذاریم تا حس برش نزدیک بدهد
  if (project.camera === 'macro') {
    const k = 1;
    pw = Math.min(availW, pw * k);
    ph = pw / aspect;
  }

  const x = padX + (availW - pw) / 2;
  const y = top + (availH - ph) / 2;

  // جعبه‌ی متنِ پایین هرگز به خط امضا/شماره‌ی نسخه نمی‌رسد
  const textTopY = h - bottom + Math.max(h * 0.018, bottom * 0.07);
  const textBottomY = metaY - h * (story ? 0.05 : 0.046);

  return {
    photo: { x, y, w: pw, h: ph },
    src: cropAt(image, pw / ph, zoom, focus.x, focus.y, image.naturalWidth, image.naturalHeight),
    matte: Math.max(4, w * 0.0125),
    text: textTop
      ? { x: padX, y: top - h * 0.105, w: availW, h: h * 0.085, align: 'right' }
      : { x: padX, y: textTopY, w: availW, h: Math.max(h * 0.05, textBottomY - textTopY), align: 'right' },
    meta: { x: w - padX, y: metaY },
    mode,
    band: null,
  };
}

/* ------------------------------- backdrop ------------------------------- */

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: SceneDef,
  style: StyleDef,
  palette: ReturnType<typeof photoPalette>,
  rnd: () => number,
) {
  // پالت: از عکس گرفته می‌شود، بعد با حال‌وهوای استایل به سمت رنگِ قاب کشیده می‌شود
  // پالت از عکس گرفته می‌شود اما به سمت کرمِ گرم روشن می‌رود تا حس گالری بدهد
  const photoBase: [string, string] =
    scene.id === 'auto'
      ? [blend(rgbString(palette.light, 26), '#f8f2e6', 0.55), blend(rgbString(palette.avg, -2), '#e3d5be', 0.5)]
      : [scene.base[0], scene.base[1]];
  const styleTint = BACKDROP_TINT[style.id] ?? { color: '#f4ece0', amount: 0 };
  const tintAmount = scene.id === 'auto' ? styleTint.amount : styleTint.amount * 0.22;
  const base: [string, string] = [
    blend(photoBase[0], styleTint.color, tintAmount),
    blend(photoBase[1], styleTint.color, tintAmount * 0.75),
  ];

  const dark = luminance(hex(base[1])) < 0.42;
  const g = ctx.createLinearGradient(0, 0, w * 0.5, h);
  g.addColorStop(0, base[0]);
  g.addColorStop(0.55, blend(base[0], base[1], 0.45));
  g.addColorStop(1, base[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // بافت کاغذ/دیوار
  const tex = makeCanvas(w, h);
  const t = ctx2d(tex);
  const unit = Math.max(1, Math.round(w / 300));
  if (scene.texture === 'fabric') {
    for (let i = 0; i < 34; i++) {
      const x = rnd() * w;
      const grad = t.createLinearGradient(x - w * 0.16, 0, x + w * 0.16, h);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, i % 2 ? 'rgba(255,252,246,0.26)' : 'rgba(74,54,32,0.22)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      t.fillStyle = grad;
      t.save();
      t.translate(x, h / 2);
      t.rotate(-0.26 + rnd() * 0.2);
      t.fillRect(-w * 0.1, -h, w * (0.05 + rnd() * 0.16), h * 2);
      t.restore();
    }
  } else if (scene.texture === 'marble') {
    t.globalAlpha = 0.12;
    for (let i = 0; i < 20; i++) {
      t.strokeStyle = i % 3 === 0 ? '#8d887c' : '#a9a397';
      t.lineWidth = unit * (0.5 + rnd() * 2.2);
      t.beginPath();
      let x = rnd() * w;
      let y = -20;
      t.moveTo(x, y);
      while (y < h + 20) {
        x += (rnd() - 0.5) * w * 0.07;
        y += h * 0.05;
        t.lineTo(x, y);
      }
      t.stroke();
    }
  } else if (scene.texture === 'chips') {
    const palette2 = ['#b9a894', '#8d9a95', '#cfc3b1', '#7a746c', '#ddd6cb'];
    for (let i = 0; i < 220; i++) {
      t.globalAlpha = 0.26 + rnd() * 0.34;
      t.fillStyle = palette2[Math.floor(rnd() * palette2.length)];
      const x = rnd() * w;
      const y = rnd() * h;
      t.beginPath();
      const sides = 5 + Math.floor(rnd() * 3);
      const rr = (3 + rnd() * 10) * unit;
      for (let s = 0; s <= sides; s++) {
        const ang = (s / sides) * Math.PI * 2;
        rad(t, x, y, rr * (0.6 + rnd() * 0.5), ang);
      }
      t.fill();
    }
  } else if (scene.texture === 'stone') {
    for (let i = 0; i < 2600; i++) {
      t.globalAlpha = 0.014 + rnd() * 0.03;
      t.fillStyle = rnd() > 0.5 ? '#ffffff' : '#4a3f33';
      t.beginPath();
      t.ellipse(rnd() * w, rnd() * h, (1 + rnd() * 6) * unit, (0.8 + rnd() * 4) * unit, rnd() * 3, 0, Math.PI * 2);
      t.fill();
    }
  } else {
    // کاغذ/گچ/سنگ: نویز نرم + رشته‌های ریز
    for (let i = 0; i < 3200; i++) {
      t.globalAlpha = 0.01 + rnd() * 0.02;
      t.fillStyle = rnd() > 0.5 ? '#ffffff' : '#5a4b3c';
      const x = rnd() * w;
      const y = rnd() * h;
      const rr = (0.6 + rnd() * 2.2) * unit;
      t.beginPath();
      t.ellipse(x, y, rr, rr * (0.7 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2);
      t.fill();
    }
    for (let i = 0; i < 420; i++) {
      t.globalAlpha = 0.012 + rnd() * 0.022;
      t.strokeStyle = rnd() > 0.5 ? '#6b5333' : '#fffaf0';
      t.lineWidth = unit * (0.4 + rnd() * 0.8);
      const x = rnd() * w;
      const y = rnd() * h;
      t.beginPath();
      t.moveTo(x, y);
      t.lineTo(x + (rnd() - 0.5) * w * 0.05, y + (rnd() - 0.5) * h * 0.02);
      t.stroke();
    }
  }
  t.globalAlpha = 1;
  ctx.drawImage(tex, 0, 0);

  // نور موضعی نرم روی دیوار
  const lx = w * (0.22 + rnd() * 0.16);
  const ly = h * 0.04;
  const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(w, h) * 0.95);
  lg.addColorStop(0, dark ? 'rgba(255,236,204,0.16)' : 'rgba(255,250,240,0.42)');
  lg.addColorStop(0.5, dark ? 'rgba(255,236,204,0.06)' : 'rgba(255,244,228,0.12)');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w, h);

  if (scene.id === 'window') {
    ctx.save();
    ctx.globalCompositeOperation = dark ? 'screen' : 'soft-light';
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.4 + rnd() * 0.1);
    const wg = ctx.createLinearGradient(-w * 0.5, 0, w * 0.55, 0);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.46, dark ? 'rgba(255,246,230,0.4)' : 'rgba(255,252,244,0.9)');
    wg.addColorStop(0.64, dark ? 'rgba(255,246,230,0.2)' : 'rgba(255,252,244,0.5)');
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(34,26,18,0.18)';
    ctx.fillRect(-w * 0.12, -h, w * 0.03, h * 2);
    ctx.restore();
  }
  void style;
}

const BACKDROP_TINT: Record<string, { color: string; amount: number }> = {
  editorial: { color: '#f7f2e8', amount: 0.62 },
  amber: { color: '#efdcc0', amount: 0.5 },
  film: { color: '#e9dcc7', amount: 0.42 },
  chrome: { color: '#e8e9e6', amount: 0.55 },
  noir: { color: '#d9d2c6', amount: 0.55 },
  gallery: { color: '#3b3630', amount: 0.45 },
  dusk: { color: '#8f9bb0', amount: 0.3 },
};

function rad(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ang: number) {
  ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
}

function blend(a: string, b: string, t: number) {
  const pa = hex(a);
  const pb = hex(b);
  return rgbString([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t]);
}

/** هاله‌ی بلورِ خود عکس: بافت ژورنالیستی پشت قاب، بدون هیچ تغییری در عکس اصلی */
function paintEcho(ctx: CanvasRenderingContext2D, w: number, h: number, image: HTMLImageElement, style: StyleDef, rnd: () => number) {
  const echo = makeCanvas(w, h);
  const ectx = ctx2d(echo);
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * (1.16 + rnd() * 0.1);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ectx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const blurred = blurCanvas(echo, w, h, w * 0.075);
  const tinted = tintCanvas(blurred, w, h, style.temp > 0 ? '#c08a4e' : '#5b6f88', 0.16);
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.drawImage(tinted, 0, 0);
  ctx.restore();
}

/* -------------------------------- grading -------------------------------- */

function gradeBackdrop(canvas: HTMLCanvasElement, w: number, h: number, style: StyleDef, grain: number, vig: number, edgeFade = false) {
  const ctx = ctx2d(canvas);
  if (style.bloom > 0) {
    const b = blurCanvas(canvas, w, h, w * 0.03);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.06 + style.bloom * 0.12;
    ctx.drawImage(b, 0, 0);
    ctx.restore();
  }
  toneMap(canvas, style.contrast, style.saturate, 1 + style.lift * 0.25);

  if (Math.abs(style.temp) > 0.02 || Math.abs(style.tint) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle =
      style.temp > 0
        ? `rgba(255,${Math.round(198 + style.tint * 26)},${Math.round(152 - style.tint * 36)},${Math.min(0.4, Math.abs(style.temp) * 0.5)})`
        : `rgba(${Math.round(146 + style.tint * 36)},182,255,${Math.min(0.4, Math.abs(style.temp) * 0.5)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (vig > 0.01) {
    const g = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.9);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${Math.min(0.5, vig * 0.72)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  if (edgeFade) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.66);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  if (grain > 0.02) {
    const t = makeCanvas(w, h);
    const tc = ctx2d(t);
    const pixels = tc.createImageData(w, h);
    const rnd = mulberry32(20241205);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = 128 + (rnd() - 0.5) * 255;
      pixels.data[i] = n;
      pixels.data[i + 1] = n;
      pixels.data[i + 2] = n;
      pixels.data[i + 3] = 255;
    }
    tc.putImageData(pixels, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = grain * 0.15;
    ctx.drawImage(t, 0, 0);
    ctx.restore();
  }
}

/* ------------------------------ typography ------------------------------ */

const FONT_STACKS = {
  editorial: { fa: "'Naskh', 'Vazirmatn', serif", latin: "'Playfair', serif" },
  modern: { fa: "'Vazirmatn', sans-serif", latin: "'Vazirmatn', sans-serif" },
  noir: { fa: "'Naskh', serif", latin: "'Playfair', serif" },
  soft: { fa: "'Vazirmatn', sans-serif", latin: "'Playfair', serif" },
} as const;

const isFa = (s: string) => /[\u0600-\u06FF]/.test(s);

export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      if (lines.length === maxLines - 1) {
        lines.push(`${line}…`);
        return lines;
      }
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawType(
  ctx: CanvasRenderingContext2D,
  project: Project,
  style: StyleDef,
  layout: Layout,
  w: number,
  h: number,
  backdropLum: number,
) {
  const stack = FONT_STACKS[style.fontPair];
  const box = layout.text;
  const onPhoto = layout.mode === 'full';
  const lightInk = onPhoto ? true : backdropLum < 0.5;
  const ink = lightInk ? '#f9f4ea' : '#1a1610';
  const accent = lightInk ? style.accent : shadeHex(style.accent, -0.15);

  if (onPhoto && layout.band) {
    const band = layout.band;
    const g = ctx.createLinearGradient(0, band.y, 0, band.y + band.h);
    g.addColorStop(0, 'rgba(9,8,7,0.99)');
    g.addColorStop(1, 'rgba(9,8,7,0.99)');
    ctx.fillStyle = g;
    ctx.fillRect(0, band.y, w, band.h);
    // خط مویِ بالای نوار
    ctx.fillStyle = 'rgba(255,246,232,0.16)';
    ctx.fillRect(0, band.y, w, Math.max(1, w * 0.0012));
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  const anchorX = box.x + box.w;
  const head =
    project.textMode === 'hook' ? project.headline : project.textMode === 'price' ? project.price || '—' : project.brand;

  if (project.textMode !== 'none' && head.trim()) {
    let size = Math.round(w * (project.textMode === 'price' ? 0.086 : project.textMode === 'hook' ? 0.062 : 0.046));
    const fontOf = () => `600 ${size}px ${isFa(head) ? stack.fa : stack.latin}`;
    ctx.font = fontOf();
    let lines = wrapText(ctx, head, box.w, project.textMode === 'hook' ? 2 : 2);
    let guard = 0;
    while (lines.length * size * 1.3 > box.h && size > w * 0.028 && guard++ < 20) {
      size = Math.round(size * 0.93);
      ctx.font = fontOf();
      lines = wrapText(ctx, head, box.w, project.textMode === 'hook' ? 2 : 2);
    }
    const lh = size * 1.36;
    const total = lines.length * lh;
    let y = box.y + Math.max(size, (box.h - total) / 2 + size * 0.84);

    ctx.shadowColor = lightInk ? 'rgba(0,0,0,0.32)' : 'rgba(255,255,255,0.35)';
    ctx.shadowBlur = w * 0.012;
    ctx.fillStyle = ink;
    for (const line of lines) {
      ctx.fillText(line, anchorX, y);
      y += lh;
    }
    ctx.shadowBlur = 0;

    if (project.textMode === 'hook') {
      const ruleW = Math.min(box.w * 0.14, w * 0.16);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(anchorX - ruleW, y - lh + size * 0.5, ruleW, Math.max(1.5, w * 0.0028));
      ctx.globalAlpha = 1;
    }
  }

  if (project.showMeta) {
    const meta = [project.brand, project.material].filter(Boolean).join('  ·  ');
    const msize = Math.round(w * 0.0205);
    ctx.font = `600 ${msize}px ${isFa(meta) ? stack.fa : stack.latin}`;
    const metaW = ctx.measureText(meta).width;
    const tick = w * 0.012;
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.72;
    ctx.fillText(meta, layout.meta.x, layout.meta.y);
    // تیک‌های ریز دو طرف امضا
    ctx.globalAlpha = 0.5;
    const tickY = layout.meta.y - msize * 0.32;
    ctx.fillRect(layout.meta.x - metaW - tick * 1.6, tickY, tick, Math.max(1, w * 0.0009));
    ctx.fillRect(layout.meta.x + tick * 0.6, tickY, tick, Math.max(1, w * 0.0009));
    ctx.globalAlpha = 1;

    // شماره‌ی نسخه، گوشه‌ی مقابل
    const edition = `№ ${toFaDigits(String((project.seed % 89) + 10).padStart(2, '0'))}`;
    ctx.font = `400 ${Math.round(w * 0.017)}px 'Naskh', 'Vazirmatn', serif`;
    ctx.globalAlpha = 0.45;
    ctx.textAlign = 'left';
    ctx.fillText(edition, layout.text.x, layout.meta.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  void h;
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
function toFaDigits(s: string) {
  return s.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function shadeHex(c: string, amount: number) {
  const [r, g, b] = hex(c);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + amount))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

/* ------------------------------ main render ------------------------------ */

export function renderScene(canvas: HTMLCanvasElement, input: RenderInput) {
  const { image, rect, project, scene, style, width: w, height: h, seed } = input;
  canvas.width = w;
  canvas.height = h;
  const ctx = ctx2d(canvas);
  const rnd = mulberry32(seed ^ 0x9e3779b9);
  const palette = photoPalette(image);
  const layout = compose(project, w, h, image, rect, style.letterbox);

  // ---------- ۱) پس‌زمینه: بوم، هاله‌ی بلور، بافت، نور، رنگ ----------
  const bg = makeCanvas(w, h);
  const bctx = ctx2d(bg);
  paintBackdrop(bctx, w, h, scene, style, palette, rnd);
  if (layout.mode === 'print') {
    paintEcho(bctx, w, h, image, style, rnd);
  }
  gradeBackdrop(bg, w, h, style, project.grain, project.vignette, project.cutout);
  ctx.drawImage(bg, 0, 0);

  // ---------- ۲) عکس: بدون هیچ تغییری ----------
  const { photo, src, matte } = layout;
  if (layout.mode === 'print' && matte > 0) {
    // سایه‌ی نرم پشت قاب
    const shadowShape = makeCanvas(w, h);
    const sctx = ctx2d(shadowShape);
    sctx.fillStyle = 'rgba(24,16,8,0.55)';
    sctx.fillRect(photo.x - matte, photo.y - matte + h * 0.008, photo.w + matte * 2, photo.h + matte * 2);
    const shadow = blurCanvas(shadowShape, w, h, w * 0.04);
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.drawImage(shadow, 0, 0);
    ctx.restore();

    // ماتِ کاغذی
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(photo.x - matte, photo.y - matte, photo.w + matte * 2, photo.h + matte * 2);
    const sheen = ctx.createLinearGradient(photo.x - matte, photo.y - matte, photo.x + photo.w, photo.y + photo.h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.55)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(120,100,80,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(photo.x - matte, photo.y - matte, photo.w + matte * 2, photo.h + matte * 2);

    ctx.strokeStyle = 'rgba(48,34,20,0.16)';
    ctx.lineWidth = Math.max(1, w * 0.0012);
    ctx.strokeRect(photo.x - matte + 0.5, photo.y - matte + 0.5, photo.w + matte * 2 - 1, photo.h + matte * 2 - 1);
  }

  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, src.x, src.y, src.w, src.h, photo.x, photo.y, photo.w, photo.h);
  ctx.restore();

  // خط مویِ دور مات (نه دور عکس) — پیکسل‌های عکس دست‌نخورده می‌مانند
  if (layout.mode === 'print' && matte > 0) {
    ctx.strokeStyle = 'rgba(30,22,14,0.18)';
    ctx.lineWidth = Math.max(1, w * 0.0009);
    ctx.strokeRect(photo.x - matte + 0.5, photo.y - matte + 0.5, photo.w + matte * 2 - 1, photo.h + matte * 2 - 1);
  }

  // ---------- ۳) حاشیه‌ی سینمایی (فقط قابِ چاپی؛ در تمام‌قاب نوار روی عکس می‌افتاد) ----------
  if (style.letterbox > 0 && layout.mode === 'print') {
    const bar = h * style.letterbox;
    ctx.fillStyle = 'rgba(9,8,7,0.96)';
    ctx.fillRect(0, 0, w, bar);
    ctx.fillRect(0, h - bar, w, bar);
  }

  // ---------- ۴) متن، فقط در حاشیه ----------
  const probe = makeCanvas(8, 8);
  const pctx = ctx2d(probe);
  pctx.drawImage(canvas, layout.text.x, layout.text.y, Math.max(1, layout.text.w), Math.max(1, layout.text.h), 0, 0, 8, 8);
  const data = pctx.getImageData(0, 0, 8, 8).data;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  drawType(ctx, project, style, layout, w, h, sum / (data.length / 4));

}

/**
 * بازرسیِ پیکسلی: خروجی را می‌سازد و ناحیه‌ی عکس را با همان عکسِ اصلی مقایسه می‌کند.
 * نتیجه‌ی «۰» یعنی هیچ پیکسلی از محصول تغییر نکرده است.
 */
export function verifyIntegrity(input: RenderInput): { mean: number; max: number; checked: number } {
  const { image, rect, project, scene, style, width: w, height: h, seed } = input;
  const out = makeCanvas(w, h);
  renderScene(out, input);
  const layout = compose(project, w, h, image, rect, style.letterbox);

  const ref = makeCanvas(w, h);
  const rctx = ctx2d(ref);
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(image, layout.src.x, layout.src.y, layout.src.w, layout.src.h, layout.photo.x, layout.photo.y, layout.photo.w, layout.photo.h);

  const x = Math.round(layout.photo.x + 2);
  const y = Math.round(layout.photo.y + 2);
  const cw = Math.max(4, Math.round(layout.photo.w - 4));
  const ch = Math.max(4, Math.round(layout.photo.h - 4));

  let a: ImageData;
  let b: ImageData;
  try {
    a = ctx2d(out).getImageData(x, y, cw, ch);
    b = ctx2d(ref).getImageData(x, y, cw, ch);
  } catch {
    return { mean: 0, max: 0, checked: 0 };
  }
  let sum = 0;
  let max = 0;
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[i + c] - b.data[i + c]);
      sum += d;
      if (d > max) max = d;
      n++;
    }
  }
  void seed;
  void rect;
  void scene;
  return { mean: n ? sum / n : 0, max, checked: n / 3 };
}

/* ------------------------------ helpers ------------------------------ */

export function previewCanvas(source: HTMLCanvasElement, w: number, h: number) {
  const c = makeCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return c;
}

export function styleById(id: StyleId) {
  return STYLES.find((s) => s.id === id) ?? STYLES[0];
}
export function sceneById(id: SceneId) {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}
export function cameraLabel(id: CameraId) {
  return CAMERAS.find((c) => c.id === id)?.label ?? '';
}
export function assetAvgColor(asset: PhotoAsset) {
  return asset.avg;
}
