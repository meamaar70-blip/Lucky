import { CAPTION_ALT, CAPTION_BANK, MOODS } from './subjects';
import { mulberry32, toFa } from './random';
import type { Project } from '../types';

const MOOD_FLAVOR: Record<string, string> = {
  quiet: 'سکوتِ تصویر هم بخشی از محصول است.',
  warm: 'حس دست‌ساز بودن، همان چیزی است که دست نمی‌خورد.',
  bold: 'این یکی برای چشم‌هایی است که دنبال تفاوت‌اند.',
  nostalgic: 'حس آلبوم خانوادگی؛ بدون روتوش و بدون ادعا.',
  clean: 'واضح، دقیق، آماده‌ی انتخاب.',
};

const HASHTAG_BASE = ['#لاکی_استودیو', '#اکسسوری_دست_ساز', '#زیورآلات_نقره', '#استایل_روزمره'];

export interface CaptionPackage {
  hook: string;
  body: string;
  close: string;
  caption: string;
  hashtags: string[];
  alt: string;
  reel: string;
}

export function buildCaption(project: Project, variant = 0): CaptionPackage {
  const bank = CAPTION_BANK[project.subject] ?? CAPTION_BANK.ring;
  const rnd = mulberry32(project.seed + variant * 7919);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
  const hook = variant === 0 ? bank.hook[0] : pick(bank.hook);
  const body = `${pick(bank.body)}${project.mood ? ` ${MOOD_FLAVOR[project.mood] ?? ''}` : ''}`;
  const close = pick(bank.close);
  const hashtags = [...HASHTAG_BASE.slice(0, 2), ...((project as Project & { hashExtra?: string[] }).hashExtra ?? [])];
  const caption = `${hook}\n\n${body}\n\n${close}\n\n${project.brand ? `${project.brand} — ` : ''}${project.material}`.replace(/\n{3,}/g, '\n\n');
  const alt = (CAPTION_ALT[project.subject] ?? ['عکس محصول'])[0] + '، نور طبیعی، بدون تغییر در جزئیات محصول.';
  const reel = [
    'نمای اول: قاب بسته روی جزئیات (۳ ثانیه)',
    'نمای دوم: چرخش آرام ۹۰ درجه روی سطح',
    'نمای سوم: مکث روی نور و بازتاب',
    'نمای آخر: لوگو و قیمت',
  ].join(' · ');
  return { hook, body, close, caption, hashtags, alt, reel };
}

export function moodLabel(id: string) {
  return MOODS.find((m) => m.id === id)?.label ?? 'آرام و لوکس';
}

export function priceLabel(price: string) {
  if (!price.trim()) return '';
  const onlyDigits = price.replace(/[^\d.,۰-۹]/g, '');
  return onlyDigits ? `${toFa(onlyDigits)} تومان` : price;
}

const STORY_TIPS = [
  'در استوری، محصول را در یک‌سوم بالای کادر نگه دار تا نوار پاسخ و نام کاربری روی آن نیفتد.',
  'پیش از انتشار، عکس را در گالری با روشنایی ۷۰٪ ببین؛ اگر جزئیات سنگ هنوز دیده می‌شود، آماده است.',
  'برای ریلز، یک قاب ثابت با حرکت آرام دوربین بهتر از زومِ تند جواب می‌دهد.',
  'قیمت را در کپشن نگذار؛ در دایرکت بفرست تا نرخ پاسخ بالا برود.',
  'نام فایل را حذف نکن؛ آرشیو مرتب یعنی پیدا کردن همین عکس برای پستِ بعدی.',
];

export function storyTip(seed: number) {
  return STORY_TIPS[Math.abs(seed) % STORY_TIPS.length];
}

export function shotPlan(project: Project) {
  return [
    { key: 'hero', title: 'قاب اصلی', text: `${project.camera === 'hero' ? 'همین قاب' : 'هِرو ۳۴میل'} — برای پست فید` },
    { key: 'macro', title: 'جزئیات', text: 'ماکرو روی سنگ و پرداخت سطح' },
    { key: 'story', title: 'استوری', text: 'کادر ۹:۱۶ با فضای متن' },
  ];
}
