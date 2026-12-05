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

export function safeName(s: string) {
  return (s || 'lucky')
    .replace(/[\\/:*?"<>|#\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .toLowerCase();
}

export async function downloadSet(
  items: { canvas: HTMLCanvasElement; name: string }[],
  zipName: string,
  onProgress?: (done: number, total: number) => void,
) {
  const zip = new JSZip();
  let i = 0;
  for (const item of items) {
    const blob = await canvasToBlob(item.canvas);
    zip.file(`${item.name}.jpg`, blob);
    i++;
    onProgress?.(i, items.length);
  }
  const manifest = items.map((it) => `${it.name}.jpg`).join('\n');
  zip.file('README.txt', `لاکی استودیو — ست محتوا\n${manifest}\n\nدستورالعمل: هیچ‌کدام از این فایل‌ها محصول را بازسازی نکرده‌اند؛ پیکسل‌های خود عکس اصلی‌اند.\n`);
  const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' }, (meta) => {
    onProgress?.(items.length, Math.max(1, Math.round(items.length / Math.max(0.01, meta.percent / 100))));
  });
  downloadBlob(out, `${zipName}.zip`);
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
