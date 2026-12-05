import type { ProductRect } from '../types';

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تصویر خوانده نشد'));
    img.src = url;
  });
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function ctx2d(c: HTMLCanvasElement) {
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas 2d در دسترس نیست');
  return ctx;
}

/** رنگ پس‌زمینه‌ی عکس محصول (میانه‌ی حاشیه‌ها) */
export function borderColor(img: HTMLImageElement): [number, number, number] {
  const s = 128;
  const scale = Math.min(s / img.naturalWidth, s / img.naturalHeight);
  const c = makeCanvas(img.naturalWidth * scale, img.naturalHeight * scale);
  const ctx = ctx2d(c);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const pad = Math.max(2, Math.round(Math.min(c.width, c.height) * 0.04));
  const zones: [number, number, number, number][] = [
    [0, 0, c.width, pad],
    [0, c.height - pad, c.width, pad],
    [0, 0, pad, c.height],
    [c.width - pad, 0, pad, c.height],
  ];
  const samples: [number, number, number][] = [];
  for (const [x, y, w, h] of zones) {
    const data = ctx.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data;
    for (let i = 0; i < data.length; i += 4 * 5) samples.push([data[i], data[i + 1], data[i + 2]]);
  }
  const med = (k: number) => {
    const arr = samples.map((s) => s[k]).sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)] ?? 128;
  };
  return [med(0), med(1), med(2)];
}

/**
 * کادر محصول را با تحلیل لبه/رنگ پیدا می‌کند. هیچ‌چیز روی عکس تغییر نمی‌کند؛
 * فقط برای «قفل پیکسل» و برش هوشمند ماکرو استفاده می‌شود.
 */
export function findProductRect(img: HTMLImageElement): ProductRect {
  const W = 220;
  const scale = Math.min(W / img.naturalWidth, W / img.naturalHeight);
  const w = Math.max(24, Math.round(img.naturalWidth * scale));
  const h = Math.max(24, Math.round(img.naturalHeight * scale));
  const c = makeCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const bg = borderColor(img);
  const bgLum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
  void bgLum;

  const signal = new Float32Array(w * h);
  let maxSig = 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dColor = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const gx = x > 0 && x < w - 1 ? l - (0.299 * data[i - 4] + 0.587 * data[i - 3] + 0.114 * data[i - 2]) : 0;
      const gy = y > 0 && y < h - 1 ? l - (0.299 * data[i - 4 * w] + 0.587 * data[i - 4 * w + 1] + 0.114 * data[i - 4 * w + 2]) : 0;
      const edge = Math.min(255, Math.hypot(gx, gy) * 2.4);
      const v = dColor * 0.5 + edge;
      signal[y * w + x] = v;
      if (v > maxSig) maxSig = v;
    }
  }

  const sorted = Float32Array.from(signal).sort();
  const p90 = sorted[Math.floor(sorted.length * 0.9)] || maxSig * 0.4;
  const threshold = Math.max(maxSig * 0.24, p90 * 0.6, 16);
  const inMask = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && signal[y * w + x] >= threshold;

  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  let best = { score: 0, x0: w, y0: h, x1: 0, y1: 0, area: 0 };

  for (let sy = 0; sy < h; sy++) {
    for (let sx = 0; sx < w; sx++) {
      const idx = sy * w + sx;
      if (seen[idx] || !inMask(sx, sy)) continue;
      stack.length = 0;
      stack.push(idx);
      seen[idx] = 1;
      let count = 0;
      let x0 = sx;
      let x1 = sx;
      let y0 = sy;
      let y1 = sy;
      while (stack.length) {
        const cur = stack.pop() as number;
        const cx = cur % w;
        const cy = (cur - cx) / w;
        count++;
        if (cx < x0) x0 = cx;
        if (cx > x1) x1 = cx;
        if (cy < y0) y0 = cy;
        if (cy > y1) y1 = cy;
        const nbrs = [cur - 1, cur + 1, cur - w, cur + w];
        for (let n = 0; n < 4; n++) {
          const ni = nbrs[n];
          if (ni < 0 || ni >= w * h) continue;
          if ((n === 0 && cx === 0) || (n === 1 && cx === w - 1)) continue;
          const nx = ni % w;
          const ny = (ni - nx) / w;
          if (seen[ni] || !inMask(nx, ny)) continue;
          seen[ni] = 1;
          stack.push(ni);
        }
      }
      if (count < w * h * 0.0015) continue;
      const bx = (x0 + x1) / 2;
      const by = (y0 + y1) / 2;
      const distToCenter = Math.hypot((bx - w / 2) / w, (by - h / 2) / h);
      // شیء بزرگ و نزدیک به مرکز، محتمل‌ترین محصول است
      const score = count * (1.2 - Math.min(0.8, distToCenter)) * (1 + (count / (w * h)) * 0.5);
      if (score > best.score) best = { score, x0, y0, x1, y1, area: count };
    }
  }

  const toOrig = (v: number, axis: 'x' | 'y') => (v / (axis === 'x' ? w : h)) * (axis === 'x' ? img.naturalWidth : img.naturalHeight);

  if (!best.score) {
    const ww = img.naturalWidth * 0.62;
    const hh = img.naturalHeight * 0.62;
    const x = (img.naturalWidth - ww) / 2;
    const y = (img.naturalHeight - hh) / 2;
    return { x, y, w: ww, h: hh, cx: x + ww / 2, cy: y + hh / 2, tight: { x, y, w: ww, h: hh } };
  }

  const padX = (best.x1 - best.x0) * 0.06;
  const padY = (best.y1 - best.y0) * 0.06;
  const x = toOrig(Math.max(0, best.x0 - padX), 'x');
  const y = toOrig(Math.max(0, best.y0 - padY), 'y');
  const wBox = toOrig(Math.min(w, best.x1 + padX), 'x') - x;
  const hBox = toOrig(Math.min(h, best.y1 + padY), 'y') - y;

  return { x, y, w: wBox, h: hBox, cx: x + wBox / 2, cy: y + hBox / 2, tight: { x, y, w: wBox, h: hBox } };
}

/**
 * ماسک نرمِ خودِ محصول (نه مستطیل دور آن).
 * پس‌زمینه از لبه‌ها flood می‌شود؛ آنچه به لبه وصل نیست، محصول است.
 * هیچ‌چیز روی عکس تغییر نمی‌کند — فقط برای «قفل پیکسل» و برش استفاده می‌شود.
 */
export interface ProductMask {
  mask: HTMLCanvasElement;
  rect: ProductRect;
  coverage: number;
  scale: number;
}

export function segmentProduct(img: HTMLImageElement): ProductMask {
  const target = 320;
  const scale = Math.min(1, target / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * scale));
  const h = Math.max(16, Math.round(img.naturalHeight * scale));
  const c = makeCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const bg = borderColor(img);

  const n = w * h;
  const colorDist = new Float32Array(n);
  const gray = new Float32Array(n);
  for (let i = 0, p = 0; p < n; p++, i += 4) {
    colorDist[p] = (Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2])) / 3;
    gray[p] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  }

  // بافت/لبه‌ی محلی: محصول لبه‌ی تیز دارد، پارچه و کاغذ بافت نرم
  const detail = new Float32Array(n);
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      const gx = Math.abs(gray[i + 2] - gray[i - 2]);
      const gy = Math.abs(gray[i + 2 * w] - gray[i - 2 * w]);
      let avg = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) avg += gray[i + dy * w + dx];
      avg /= 9;
      detail[i] = Math.min(1, (gx + gy) * 2.4 + Math.abs(gray[i] - avg) * 3.6);
    }
  }
  const dSorted = Float32Array.from(detail).sort();
  const dThr = Math.max(0.06, (dSorted[Math.floor(dSorted.length * 0.92)] || 0.1) * 0.45);

  const objness = new Float32Array(n);
  let maxObj = 1;
  for (let p = 0; p < n; p++) {
    const v = colorDist[p] * 1.5 + detail[p] * 255 * 1.1;
    objness[p] = v;
    if (v > maxObj) maxObj = v;
  }
  const oSorted = Float32Array.from(objness).sort();
  const oThr = Math.max(18, (oSorted[Math.floor(oSorted.length * 0.86)] || 30) * 0.6);

  const isObj = new Uint8Array(n);
  for (let p = 0; p < n; p++) isObj[p] = objness[p] >= oThr ? 1 : 0;

  // مؤلفه‌های هم‌بند
  const seen = new Uint8Array(n);
  const comps: number[][] = [];
  for (let p = 0; p < n; p++) {
    if (!isObj[p] || seen[p]) continue;
    const comp: number[] = [];
    const st = [p];
    seen[p] = 1;
    while (st.length) {
      const cur = st.pop() as number;
      comp.push(cur);
      const x = cur % w;
      const y = (cur - x) / w;
      const nb = [cur - 1, cur + 1, cur - w, cur + w];
      for (let k = 0; k < 4; k++) {
        if ((k === 0 && x === 0) || (k === 1 && x === w - 1)) continue;
        const q = nb[k];
        if (q < 0 || q >= n || seen[q] || !isObj[q]) continue;
        seen[q] = 1;
        st.push(q);
      }
    }
    comps.push(comp);
  }

  const stats = comps
    .filter((comp) => comp.length >= n * 0.0015)
    .map((comp) => {
      let x0 = w, y0 = h, x1 = 0, y1 = 0, dist = 0;
      for (const p of comp) {
        const x = p % w;
        const y = (p - x) / w;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        dist += colorDist[p];
      }
      const meanDist = dist / comp.length;
      const bw = x1 - x0 + 1;
      const bh = y1 - y0 + 1;
      const fill = comp.length / (bw * bh);
      const borderGap = Math.min(x0, y0, w - 1 - x1, h - 1 - y1) / Math.min(w, h);
      const touches = borderGap < 0.02;
      const ccx = (x0 + x1) / 2 / w;
      const ccy = (y0 + y1) / 2 / h;
      const centrality = 1 - Math.min(0.85, Math.hypot(ccx - 0.5, ccy - 0.5));
      // محصول: از پس‌زمینه متمایز، فشرده، دور از لبه، نزدیکِ مرکز
      const score =
        (meanDist + 12) ** 1.35 * (0.45 + fill) * (touches ? 0.08 : 1) * (0.55 + centrality) * Math.sqrt(comp.length);
      return { comp, x0, y0, x1, y1, meanDist, fill, touches, borderGap, score, bw, bh };
    })
    .sort((a, b) => b.score - a.score);

  const fallback = (): ProductMask => {
    const rect = findProductRect(img);
    return { mask: roundedMask(img.naturalWidth, img.naturalHeight, rect, 0.08, 0.03), rect, coverage: (rect.w * rect.h) / (img.naturalWidth * img.naturalHeight), scale };
  };

  if (!stats.length) return fallback();

  // اگر دو مؤلفه‌ی نزدیک و هم‌اهمیت (ست گوشواره/دستبند) داریم، با هم در نظر می‌گیریم
  let group = [stats[0]];
  for (let i = 1; i < Math.min(4, stats.length); i++) {
    const s = stats[i];
    if (s.score < stats[0].score * 0.78) continue;
    const g = group[0];
    const gapX = Math.max(0, Math.max(g.x0, s.x0) - Math.min(g.x1, s.x1));
    const gapY = Math.max(0, Math.max(g.y0, s.y0) - Math.min(g.y1, s.y1));
    if (gapX < w * 0.1 && gapY < h * 0.1) group.push(s);
  }

  let x0 = Math.min(...group.map((g) => g.x0));
  let y0 = Math.min(...group.map((g) => g.y0));
  let x1 = Math.max(...group.map((g) => g.x1));
  let y1 = Math.max(...group.map((g) => g.y1));

  // پاک‌سازی پرت‌ها: اگر مستطیل خیلی بزرگ‌تر از بدنه است، از چارکِ چگال استفاده کن
  const area = (x1 - x0 + 1) * (y1 - y0 + 1);
  const denseArea = group.reduce((a, g) => a + g.comp.length, 0);
  if (area > denseArea * 3.2) {
    const xs = group.flatMap((g) => [g.x0, g.x1]).sort((a, b) => a - b);
    const ys = group.flatMap((g) => [g.y0, g.y1]).sort((a, b) => a - b);
    x0 = xs[0];
    x1 = xs[xs.length - 1];
    y0 = ys[0];
    y1 = ys[ys.length - 1];
  }

  // حاشیه‌ی کوچک + کفِ اندازه، تا بند/قفل/آویز هم داخل ناحیه‌ی محافظت بیفتد
  const bw0 = x1 - x0;
  const bh0 = y1 - y0;
  const areaTarget = Math.sqrt(Math.max(0.12 * n, (bw0 + 1) * (bh0 + 1)));
  const scaleUp = Math.min(140, Math.max(1, areaTarget / Math.max(1, Math.sqrt((bw0 + 1) * (bh0 + 1)))));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const halfW = ((bw0 + 1) * scaleUp) / 2;
  const halfH = ((bh0 + 1) * scaleUp) / 2;
  x0 = Math.max(0, cx - halfW);
  x1 = Math.min(w - 1, cx + halfW);
  y0 = Math.max(0, cy - halfH);
  y1 = Math.min(h - 1, cy + halfH);

  const toX = (v: number) => (v / w) * img.naturalWidth;
  const toY = (v: number) => (v / h) * img.naturalHeight;
  const rx = toX(x0);
  const ry = toY(y0);
  const rw = Math.max(1, toX(x1 + 1) - rx);
  const rh = Math.max(1, toY(y1 + 1) - ry);
  const rect: ProductRect = { x: rx, y: ry, w: rw, h: rh, cx: rx + rw / 2, cy: ry + rh / 2, tight: { x: rx, y: ry, w: rw, h: rh } };
  const coverage = (rw * rh) / (img.naturalWidth * img.naturalHeight);
  if (coverage < 0.01) return fallback();
  return { mask: roundedMask(img.naturalWidth, img.naturalHeight, rect, 0.05, 0.02), rect, coverage, scale };
}

/** ماسک مستطیلِ گوشه‌گرد با لبه‌ی نرم */
export function roundedMask(w: number, h: number, rect: ProductRect, padFrac: number, blurFrac: number) {
  const canvas = makeCanvas(w, h);
  const ctx = ctx2d(canvas);
  const px = rect.w * padFrac;
  const py = rect.h * padFrac;
  const bx = rect.x - px;
  const by = rect.y - py;
  const bw = rect.w + px * 2;
  const bh = rect.h + py * 2;
  const r = Math.min(bw, bh) * 0.1;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  const x2 = bx + bw;
  const y2 = by + bh;
  ctx.moveTo(bx + r, by);
  ctx.lineTo(x2 - r, by);
  ctx.quadraticCurveTo(x2, by, x2, by + r);
  ctx.lineTo(x2, y2 - r);
  ctx.quadraticCurveTo(x2, y2, x2 - r, y2);
  ctx.lineTo(bx + r, y2);
  ctx.quadraticCurveTo(bx, y2, bx, y2 - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();
  ctx.fill();
  const soft = makeCanvas(w, h);
  const sctx = ctx2d(soft);
  const k = Math.max(2, Math.round(Math.min(w, h) * (blurFrac + 0.06)));
  const small = makeCanvas(k, k);
  const smctx = ctx2d(small);
  smctx.imageSmoothingQuality = 'high';
  smctx.drawImage(canvas, 0, 0, k, k);
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(small, 0, 0, w, h);
  return soft;
}
