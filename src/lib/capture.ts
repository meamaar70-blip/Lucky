import JSZip from 'jszip';
import { toFa } from './random';

export async function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('خروجی تصویر ساخته نشد'))), type, quality);
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** نامِ فایل: حروف فارسی حفظ می‌شوند، فقط نویسه‌های غیرمجاز حذف می‌شوند */
export function safeName(s: string) {
  return (s || 'lucky')
    .normalize('NFKC')
    .replace(/[\\/:*?"<>|#\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .toLowerCase();
}

export interface SetItem {
  canvas: HTMLCanvasElement;
  name: string;
  label?: string;
  info?: string;
}

/** برگه‌ی تماس: یک نگاه به کل ست */
export function buildContactSheet(items: SetItem[], cols = 4, cell = 420): HTMLCanvasElement {
  const gap = 16;
  const pad = 24;
  const rows = Math.ceil(items.length / cols);
  const ratio = items[0]?.canvas.height / items[0]?.canvas.width || 1.25;
  const cellH = Math.round(cell * Math.min(1.6, Math.max(0.85, ratio)));
  const header = 74;
  const w = pad * 2 + cols * cell + (cols - 1) * gap;
  const h = header + pad + rows * (cellH + 26) + (rows - 1) * gap + pad;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.fillStyle = '#f6f1e7';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1b1613';
  ctx.textAlign = 'right';
  ctx.direction = 'rtl';
  ctx.font = "600 22px 'Vazirmatn', sans-serif";
  ctx.fillText('ست تبلیغاتی', w - pad, 42);
  ctx.font = "400 13px 'Vazirmatn', sans-serif";
  ctx.fillStyle = '#8b7f70';
  ctx.fillText(`${items.length} قاب · همه با عکس اصلیِ دست‌نخورده`, w - pad, 62);

  items.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (cell + gap);
    const y = header + row * (cellH + 26 + gap);
    const ratioCell = item.canvas.width / item.canvas.height;
    let dw = cell;
    let dh = dw / ratioCell;
    if (dh > cellH) {
      dh = cellH;
      dw = dh * ratioCell;
    }
    const dx = x + (cell - dw) / 2;
    const dy = y + (cellH - dh) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(40,24,8,0.18)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
    ctx.restore();
    ctx.drawImage(item.canvas, dx, dy, dw, dh);
    ctx.fillStyle = '#3b332c';
    ctx.textAlign = 'right';
    ctx.font = "500 12px 'Vazirmatn', sans-serif";
    ctx.fillText(item.label ?? item.name, x + cell, y + cellH + 18);
  });
  return c;
}

export async function downloadSet(
  items: SetItem[],
  zipName: string,
  onProgress?: (done: number, total: number) => void,
  readme?: string,
) {
  const zip = new JSZip();
  let i = 0;
  for (const item of items) {
    const blob = await canvasToBlob(item.canvas);
    zip.file(`${item.name}.jpg`, blob);
    i++;
    onProgress?.(i, items.length + 1);
  }
  const sheet = buildContactSheet(items);
  const sheetBlob = await canvasToBlob(sheet, 'image/jpeg', 0.86);
  zip.file('00-contact-sheet.jpg', sheetBlob);

  const manifest = items.map((it) => `- ${it.name}.jpg${it.info ? `  ·  ${it.info}` : ''}`).join('\n');
  zip.file(
    'README.txt',
    `${readme ?? 'ست تبلیغاتی لاکی استودیو'}\n\n${manifest}\n\n` +
      'در همه‌ی فایل‌ها، خودِ عکس محصول بدون ریتوش، بدون فیلتر و بدون بازسازی استفاده شده است؛\n' +
      'نور، رنگ، بافت و متن فقط در حاشیه و پس‌زمینه ساخته شده‌اند.\n',
  );
  const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  downloadBlob(out, `${zipName}.zip`);
  onProgress?.(items.length + 1, items.length + 1);
}

export function canvasToDataURL(canvas: HTMLCanvasElement) {
  return canvas.toDataURL('image/jpeg', 0.9);
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function countLabel(n: number) {
  return toFa(n);
}
