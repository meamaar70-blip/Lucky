import { FORMATS, STYLES } from './studio';
import { SUBJECTS, STYLE_BY_SUBJECT } from './subjects';
import { buildCaption, priceLabel } from './content';
import type { CameraId, FormatId, Project, SceneId, StyleId, TextMode } from '../types';

export interface AdSpec {
  id: string;
  purpose: string;
  title: string;
  note: string;
  format: FormatId;
  project: Project;
}

const PURPOSE: Record<string, { purpose: string; title: string; note: string }> = {
  hero: { purpose: 'کاور فید', title: 'هِرو ادیتوریال', note: 'قاب اصلی برای اولین پست؛ فضای خالی زیاد، تمرکز روی محصول' },
  macro: { purpose: 'جزئیات', title: 'ماکرو کهربا', note: 'نزدیک روی جنس و سنگ؛ برای اسلاید دوم یا ریلز' },
  flat: { purpose: 'فید مربع', title: 'فلت‌لی فیلم', note: 'از بالا با فضای متن؛ خوب برای معرفی مجموعه' },
  story: { purpose: 'استوری', title: 'استوری نوآر', note: 'کادر ۹:۱۶ با نوار سینمایی؛ آماده‌ی استوری و ریلز' },
  price: { purpose: 'کارت قیمت', title: 'کارت قیمت', note: 'قیمت در حاشیه، بدون افتادن روی محصول' },
  gallery: { purpose: 'تمام‌قاب', title: 'گالری شبانه', note: 'عکس کل کادر با نوار متن پایین؛ حس ادیتوریال تیره' },
  duet: { purpose: 'مربع معرفی', title: 'دابل کروم', note: 'قاب جمع‌تر با حاشیه‌ی پهن؛ برای پست معرفی' },
  mirror: { purpose: 'پست دوم', title: 'بازتاب گرگ‌ومیش', note: 'کادر بسته با حال سرد؛ تنوع در فید' },
  paper: { purpose: 'هدیه', title: 'کاغذ کاهی', note: 'پس‌زمینه‌ی گرم کاغذی؛ مناسب محتوای دست‌ساز' },
  light: { purpose: 'تجاری', title: 'سفید تجاری', note: 'روشن و تمیز؛ مناسب فروشگاه و کاتالوگ' },
  amber2: { purpose: 'لایف‌استایل', title: 'نور پنجره', note: 'پرتو مورب روی صحنه؛ حس زندگی واقعی' },
  noir2: { purpose: 'برند', title: 'نوآر برند', note: 'سیاه‌وسفید مینیمال با امضای برند' },
};

interface Recipe {
  key: keyof typeof PURPOSE;
  format: FormatId;
  camera: CameraId;
  frame: 'print' | 'full';
  scene: SceneId;
  style?: StyleId;
  textMode: TextMode;
  lightAngle?: number;
  intensity?: number;
  grain?: number;
  vignette?: number;
  usePrice?: boolean;
}

const RECIPES: Recipe[] = [
  { key: 'hero', format: 'portrait', camera: 'hero', frame: 'print', scene: 'auto', textMode: 'hook', style: 'editorial', lightAngle: 35, intensity: 0.55, grain: 0.1, vignette: 0.16 },
  { key: 'macro', format: 'portrait', camera: 'macro', frame: 'print', scene: 'window', textMode: 'hook', style: 'amber', lightAngle: 18, intensity: 0.6, grain: 0.16, vignette: 0.26 },
  { key: 'flat', format: 'square', camera: 'flatlay', frame: 'print', scene: 'paper', textMode: 'brand', style: 'film', lightAngle: 60, intensity: 0.6, grain: 0.34, vignette: 0.24 },
  { key: 'story', format: 'story', camera: 'hero', frame: 'print', scene: 'auto', textMode: 'hook', style: 'noir', lightAngle: 42, intensity: 0.6, grain: 0.24, vignette: 0.42 },
  { key: 'price', format: 'square', camera: 'hero', frame: 'print', scene: 'silk', textMode: 'price', style: 'chrome', lightAngle: 30, intensity: 0.5, grain: 0.08, vignette: 0.2 },
  { key: 'gallery', format: 'portrait', camera: 'hero', frame: 'full', scene: 'stone', textMode: 'brand', style: 'gallery', lightAngle: 28, intensity: 0.5, grain: 0.2, vignette: 0.36 },
  { key: 'duet', format: 'square', camera: 'duet', frame: 'print', scene: 'terrazzo', textMode: 'hook', style: 'editorial', lightAngle: 52, intensity: 0.5, grain: 0.1, vignette: 0.24 },
  { key: 'mirror', format: 'portrait', camera: 'mirror', frame: 'print', scene: 'velvet', textMode: 'brand', style: 'dusk', lightAngle: 44, intensity: 0.55, grain: 0.2, vignette: 0.32 },
  { key: 'paper', format: 'portrait', camera: 'flatlay', frame: 'print', scene: 'plaster', textMode: 'hook', style: 'film', lightAngle: 64, intensity: 0.55, grain: 0.4, vignette: 0.26 },
  { key: 'light', format: 'square', camera: 'hero', frame: 'print', scene: 'marble', textMode: 'brand', style: 'editorial', lightAngle: 30, intensity: 0.45, grain: 0.05, vignette: 0.1 },
  { key: 'amber2', format: 'portrait', camera: 'macro', frame: 'print', scene: 'plaster', textMode: 'price', style: 'amber', lightAngle: 20, intensity: 0.65, grain: 0.18, vignette: 0.28 },
  { key: 'noir2', format: 'square', camera: 'hero', frame: 'full', scene: 'velvet', textMode: 'brand', style: 'noir', lightAngle: 36, intensity: 0.55, grain: 0.26, vignette: 0.45 },
];

export function buildCampaign(base: Project, count = 8, reroll = 0): AdSpec[] {
  const subject = SUBJECTS.find((s) => s.id === base.subject) ?? SUBJECTS[0];
  const palette = (STYLE_BY_SUBJECT[base.subject] ?? ['editorial', 'amber', 'film', 'gallery']) as StyleId[];
  // تیترها: از بانک کپشن چند نسخه می‌گیریم و تکراری‌ها را حذف می‌کنیم
  // تا هر قابِ متنی، حرف تازه‌ای بزند
  const pool: string[] = [];
  for (let v = 0; v < 9; v++) {
    const h = buildCaption({ ...base, seed: base.seed + v * 13 }, v).hook.trim();
    if (h && !pool.includes(h)) pool.push(h);
  }
  if (!pool.length) pool.push(base.headline);
  /** قیمت را با واحد فارسی می‌نویسیم، بدون دست‌زدن به خود عدد */
  const priceText = base.price.trim() && !/تومان|ریال|\$|€/.test(base.price) ? priceLabel(base.price) : base.price;

  return RECIPES.slice(0, Math.max(4, Math.min(RECIPES.length, count))).map((recipe, i) => {
    const meta = PURPOSE[recipe.key];
    const style =
      recipe.style ??
      palette[i % palette.length] ??
      STYLES[i % STYLES.length].id;
    const hook = pool[i % pool.length];
    const spec: Project = {
      ...base,
      format: recipe.format,
      camera: recipe.camera,
      frame: recipe.frame,
      scene: recipe.scene === 'auto' ? 'auto' : (recipe.scene as SceneId),
      style,
      textMode: recipe.textMode,
      lightAngle: recipe.lightAngle ?? base.lightAngle,
      intensity: recipe.intensity ?? base.intensity,
      grain: recipe.grain ?? base.grain,
      vignette: recipe.vignette ?? base.vignette,
      headline: hook,
      price: priceText || base.price,
      seed: (base.seed + i * 977 + reroll * 7919) % 9000,
      showMeta: true,
      protect: true,
    };
    const f = FORMATS.find((x) => x.id === recipe.format) ?? FORMATS[1];
    return {
      id: `${recipe.key}-${i}`,
      purpose: meta.purpose,
      title: meta.title,
      note: `${meta.note} · ${f.ratio}`,
      format: recipe.format,
      project: spec,
    };
  });
  void subject;
}

export function campaignSummary(specs: AdSpec[], brand: string) {
  const lines = specs.map(
    (s, i) => `${String(i + 1).padStart(2, '0')}. ${s.title} — ${s.purpose} — ${s.format}`,
  );
  return [
    `ست تبلیغاتی ${brand}`,
    `تعداد قاب: ${specs.length}`,
    '',
    ...lines,
    '',
    'توجه: در همه‌ی قاب‌ها خودِ عکس محصول بدون هیچ ریتوش، فیلتر یا بازسازی استفاده شده است.',
    'نور، رنگ و بافت فقط در حاشیه و پس‌زمینه ساخته شده‌اند.',
  ].join('\n');
}
