import vazir400 from '@fontsource/vazirmatn/files/vazirmatn-arabic-400-normal.woff2';
import vazir600 from '@fontsource/vazirmatn/files/vazirmatn-arabic-600-normal.woff2';
import vazirLatin400 from '@fontsource/vazirmatn/files/vazirmatn-latin-400-normal.woff2';
import vazirLatin600 from '@fontsource/vazirmatn/files/vazirmatn-latin-600-normal.woff2';
import naskh400 from '@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2';
import naskh600 from '@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-600-normal.woff2';
import naskh700 from '@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-700-normal.woff2';
import playfair400 from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2';
import playfair600 from '@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2';
import playfairItalic from '@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2';

const registry: { family: string; url: string; weight: string }[] = [
  { family: 'Vazir', url: vazir400, weight: '400' },
  { family: 'Vazir', url: vazir600, weight: '600' },
  { family: 'VazirLatin', url: vazirLatin400, weight: '400' },
  { family: 'VazirLatin', url: vazirLatin600, weight: '600' },
  { family: 'Naskh', url: naskh400, weight: '400' },
  { family: 'Naskh', url: naskh600, weight: '600' },
  { family: 'Naskh', url: naskh700, weight: '700' },
  { family: 'Playfair', url: playfair400, weight: '400' },
  { family: 'Playfair', url: playfair600, weight: '600' },
  { family: 'Playfair', url: playfairItalic, weight: '400', style: 'italic' } as never,
];

let loading: Promise<void> | null = null;

export function fontsReady(): Promise<void> {
  if (!loading) {
    loading = Promise.all(
      registry.map(async (item) => {
        try {
          const face = new FontFace(item.family, `url(${item.url})`, {
            weight: item.weight,
            style: (item as { style?: string }).style ?? 'normal',
          });
          await face.load();
          document.fonts.add(face);
        } catch {
          /* فونت جایگزین سیستم استفاده می‌شود */
        }
      }),
    ).then(() => undefined);
  }
  return loading;
}

export const FONT = {
  modern: "'Vazir', 'VazirLatin', sans-serif",
  serif: "'Playfair', 'Naskh', serif",
  naskh: "'Naskh', 'Playfair', serif",
  latin: "'Playfair', 'VazirLatin', serif",
  sansLatin: "'VazirLatin', 'Playfair', sans-serif",
};
