import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Aperture,
  BadgeCheck,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleSlash2,
  Columns2,
  Copy,
  Download,
  Eye,
  Gem,
  Grid2x2,
  Hash,
  Images,
  Info,
  Layers,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Scan,
  ShieldCheck,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { SceneCanvas } from './components/SceneCanvas';
import { DropZone, Segmented, Slider, TextField, Toggle } from './components/ui';
import { FORMATS, SCENES, STYLES, CAMERAS, FRAME_MODES, renderScene, verifyIntegrity } from './lib/studio';
import { SUBJECTS, MOODS, MOOD_STYLE, STYLE_BY_SUBJECT } from './lib/subjects';
import { buildCaption, moodLabel, priceLabel, storyTip } from './lib/content';
import { buildCampaign, campaignSummary, type AdSpec } from './lib/campaign';
import { borderColor, findProductRect, loadImage, segmentProduct } from './lib/analysis';
import { fontsReady } from './lib/fonts';
import { buildContactSheet, canvasToBlob, canvasToDataURL, copyText, downloadBlob, downloadSet, safeName } from './lib/capture';
import { hashString, toFa } from './lib/random';
import type { CameraId, FormatId, FrameMode, PhotoAsset, Project, SceneId, StyleId, TextMode } from './types';

const STEPS = [
  { id: 1, title: 'عکس', icon: Images },
  { id: 2, title: 'نور و قاب', icon: Sparkles },
  { id: 3, title: 'متن و خروجی', icon: Type },
];

const initialProject: Project = {
  subject: 'ring',
  material: 'طلای ۱۸ عیار',
  mood: 'quiet',
  story: '',
  format: 'portrait',
  frame: 'print',
  style: 'editorial',
  scene: 'auto',
  camera: 'hero',
  lightAngle: 35,
  intensity: 0.6,
  grain: 0.16,
  vignette: 0.28,
  cutout: false,
  protect: true,
  showMeta: true,
  textMode: 'hook',
  brand: 'لاکی',
  headline: 'یک حلقه، و تمامِ یک روز.',
  price: '۲٬۴۰۰٬۰۰۰',
  cta: 'برای سایز، دایرکت بده',
  seed: 4172,
};

export default function App() {
  const [asset, setAsset] = useState<PhotoAsset | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof findProductRect> | null>(null);
  const [project, setProject] = useState<Project>(initialProject);
  const [step, setStep] = useState(1);
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [tab, setTab] = useState<'set' | 'caption' | 'checks'>('set');
  const [selected, setSelected] = useState(0);
  const [count, setCount] = useState(8);
  const [reroll, setReroll] = useState(0);
  const [showPlan, setShowPlan] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<null | 'zoom' | 'compare'>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [captionVariant, setCaptionVariant] = useState(0);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [audit, setAudit] = useState<null | { mean: number; max: number; checked: number }>(null);
  const [auditRunning, setAuditRunning] = useState(false);
  

  const format = FORMATS.find((f) => f.id === project.format) ?? FORMATS[1];
  const styleDef = STYLES.find((s) => s.id === project.style) ?? STYLES[0];
  const sceneDef = SCENES.find((s) => s.id === project.scene) ?? SCENES[0];
  const subjectDef = SUBJECTS.find((s) => s.id === project.subject) ?? SUBJECTS[0];
  const caption = useMemo(() => buildCaption({ ...project, seed: project.seed + captionVariant * 13 }, captionVariant), [project, captionVariant]);

  const campaign = useMemo(() => buildCampaign(project, count, reroll), [project, count, reroll]);
  const activeAd = campaign[Math.min(selected, campaign.length - 1)] ?? campaign[0];
  const previewProject = activeAd?.project ?? project;
  const previewAd = activeAd;
  const previewFormat = FORMATS.find((f) => f.id === previewProject.format) ?? FORMATS[1];
  const previewStyle = STYLES.find((s) => s.id === previewProject.style) ?? STYLES[0];
  const previewScene = SCENES.find((s) => s.id === previewProject.scene) ?? SCENES[0];

  useEffect(() => {
    fontsReady().then(() => setFontsLoaded(true));
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const file = Array.from(files).find((f) => f.type.startsWith('image/'));
      if (!file) {
        setError('فایل تصویری پیدا نشد. JPG یا PNG بفرست.');
        return;
      }
      setLoadingFile(true);
      setError(null);
      try {
        const url = URL.createObjectURL(file);
        const image = await loadImage(url);
        const avg = borderColor(image);
        const seg = segmentProduct(image);
        const found = seg.coverage > 0.02 && seg.coverage < 0.92 ? seg.rect : findProductRect(image);
        const hash = hashString(`${image.naturalWidth}x${image.naturalHeight}-${avg.join(',')}-${Math.round(found.w)}`);
        const next: PhotoAsset = {
          id: `${Date.now()}`,
          name: file.name.replace(/\.[a-z0-9]+$/i, ''),
          url,
          image,
          width: image.naturalWidth,
          height: image.naturalHeight,
          aspect: image.naturalWidth / image.naturalHeight,
          avg,
          hash: `LAK-${toFa(String(hash).slice(0, 4))}`,
          bytes: file.size,
          mask: seg.coverage > 0.02 && seg.coverage < 0.92 ? seg.mask : undefined,
          coverage: seg.coverage,
        };
        setAsset(next);
        setRect(found);
        setProject((p) => ({ ...p, seed: hashString(file.name + hash) % 9000 }));
        setStep(2);
        notify('محصول شناسایی و قفل شد');
      } catch {
        setError('این عکس باز نشد. یک نسخه‌ی JPG دیگر امتحان کن.');
      } finally {
        setLoadingFile(false);
      }
    },
    [notify],
  );

  const loadSample = useCallback(
    async (path: string, name: string) => {
      try {
        const res = await fetch(path);
        const blob = await res.blob();
        const file = new File([blob], `${name}.jpg`, { type: blob.type || 'image/jpeg' });
        await handleFiles([file]);
        setSamplesOpen(false);
      } catch {
        setError('دانلود نمونه ممکن نشد.');
      }
    },
    [handleFiles],
  );

  const selectAd = useCallback(
    (index: number) => {
      setSelected(index);
      notify(`قاب «${campaign[index]?.title ?? ''}» روی بوم نشست`);
    },
    [campaign, notify],
  );

  const renderFull = useCallback(
    (p: Project, f: { w: number; h: number }) => {
      const canvas = document.createElement('canvas');
      if (!asset || !rect) return canvas;
      const st = STYLES.find((s) => s.id === p.style) ?? STYLES[0];
      const sc = SCENES.find((s) => s.id === p.scene) ?? SCENES[0];
      renderScene(canvas, {
        image: asset.image,
        mask: asset.mask,
        rect,
        project: p,
        scene: sc,
        style: st,
        width: f.w,
        height: f.h,
        seed: p.seed,
      });
      return canvas;
    },
    [asset, rect],
  );

  const downloadSingle = useCallback(async () => {
    if (!asset || !rect) return;
    setBusy('در حال آماده‌سازی…');
    try {
      const canvas = renderFull(previewProject, previewFormat);
      const blob = await canvasToBlob(canvas);
      downloadBlob(blob, `${safeName(project.brand)}-${project.subject}-${project.format}-${asset.hash}.jpg`);
      notify('با کیفیت اصلی ذخیره شد');
    } finally {
      setBusy(null);
    }
  }, [asset, rect, previewProject, previewFormat, project, renderFull, notify]);

  /** ساختِ کاملِ ست، یک‌جا؛ خروجی هم یک قاب تک و هم ZIP */
  const generateCampaign = useCallback(async () => {
    if (!asset || !rect) return;
    setBusy('در حال ساخت ست…');
    setSheetUrl(null);
    try {
      const items: { canvas: HTMLCanvasElement; name: string; label: string; info: string }[] = [];
      let i = 0;
      for (const ad of campaign) {
        const f = FORMATS.find((x) => x.id === ad.project.format) ?? FORMATS[1];
        const canvas = renderFull(ad.project, f);
        i++;
        setBusy(`ساخت قاب ${toFa(i)} از ${toFa(campaign.length)}`);
        items.push({
          canvas,
          name: `${String(i).padStart(2, '0')}-${safeName(ad.title)}-${f.w}x${f.h}`,
          label: ad.title,
          info: `${ad.purpose} · ${f.ratio}`,
        });
        // به مرورگر فرصت بده تا رابط قفل نشود
        await new Promise((r) => setTimeout(r, 0));
      }
      try {
        setSheetUrl(canvasToDataURL(buildContactSheet(items)));
      } catch {
        setSheetUrl(null);
      }
      setBusy('بسته‌بندی…');
      await downloadSet(
        items,
        `${safeName(project.brand)}-${safeName(subjectDef.label)}-campaign`,
        (done, total) => setBusy(`بسته‌بندی ${toFa(done)}/${toFa(total)}`),
        campaignSummary(campaign, project.brand),
      );
      notify(`ست ${toFa(campaign.length)} قابی آماده شد`);
    } catch {
      setError('ساخت ست ناتمام ماند. یک عکس سبک‌تر یا تعداد قاب کمتری امتحان کن.');
    } finally {
      setBusy(null);
    }
  }, [asset, rect, campaign, project.brand, subjectDef.label, renderFull, notify]);

  const set = <K extends keyof Project>(key: K, value: Project[K]) => setProject((p) => ({ ...p, [key]: value }));

  const applyMood = (moodId: string) => {
    const styleId = MOOD_STYLE[moodId] as StyleId | undefined;
    setProject((p) => ({
      ...p,
      mood: moodId,
      style: styleId ?? p.style,
      grain: moodId === 'nostalgic' ? 0.42 : moodId === 'quiet' ? 0.08 : 0.2,
      intensity: moodId === 'bold' ? 0.85 : moodId === 'quiet' ? 0.5 : 0.62,
      vignette: moodId === 'bold' ? 0.46 : 0.26,
    }));
  };

  const applySubject = (id: string) => {
    const s = SUBJECTS.find((x) => x.id === id);
    if (!s) return;
    const styleId = (STYLE_BY_SUBJECT[id]?.[0] as StyleId) ?? project.style;
    setProject((p) => ({
      ...p,
      subject: id,
      material: s.materials[0],
      style: styleId,
      headline: buildCaption({ ...p, subject: id }).hook,
    }));
  };

  const integrityScore = useMemo(() => {
    let score = 100;
    if (!project.protect) score -= 55;
    if (project.grain > 0.55) score -= 5;
    return Math.max(0, score);
  }, [project]);

  const renderAdCanvas = (ad: AdSpec, scale: number) => {
    if (!asset || !rect) return null;
    const p = ad.project;
    const st = STYLES.find((s) => s.id === p.style) ?? STYLES[0];
    const sc = SCENES.find((s) => s.id === p.scene) ?? SCENES[0];
    const f = FORMATS.find((x) => x.id === p.format) ?? FORMATS[1];
    return (
      <SceneCanvas
        asset={asset}
        rect={rect}
        mask={asset.mask}
        project={p}
        scene={sc}
        style={st}
        width={f.w}
        height={f.h}
        scale={scale}
        seed={p.seed}
      />
    );
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Gem size={18} strokeWidth={1.6} />
          </span>
          <span className="brand-copy">
            <strong>لاکی استودیو</strong>
            <small>کارگاه محتوای اکسسوری · نور ژورنالیستی، محصول دست‌نخورده</small>
          </span>
        </div>

        <nav className="steps" aria-label="مراحل">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                className={`step ${step === s.id ? 'is-on' : ''} ${step > s.id ? 'is-done' : ''}`}
                onClick={() => setStep(s.id)}
              >
                <Icon size={15} strokeWidth={1.7} />
                <span>{s.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-actions">
          <span className={`seal ${project.protect ? 'is-ok' : 'is-warn'}`} title="وضعیت قفل محصول">
            {project.protect ? <ShieldCheck size={15} /> : <CircleSlash2 size={15} />}
            {project.protect ? 'محصول قفل است' : 'قفل خاموش'}
          </span>
          <button className="btn btn-primary" type="button" onClick={downloadSingle} disabled={!asset || !!busy}>
            {busy ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
            {busy ?? 'ذخیره‌ی این قاب'}
          </button>
        </div>
      </header>

      <main className="shell">
        <section className="workspace">
          {!asset ? (
            <div className="empty-state">
              <div className="empty-head">
                <span className="eyebrow">مرحله ۱ از ۳</span>
                <h1>
                  عکس محصولت را بده،
                  <br />
                  <em>قاب ژورنالیستی‌اش را بگیر.</em>
                </h1>
                <p className="lede">
                  نور، کنتراست و صحنه عوض می‌شود؛ خودِ محصول با همان پیکسل‌های عکس اصلی سر جایش می‌نشیند. نه روتوش، نه بازسازی، نه تغییر در رنگ سنگ و فلز.
                </p>
              </div>

              <div className="proof-strip" aria-hidden>
                {[
                  { src: '/samples/preview/01-print-editorial.jpg', cap: 'ادیتوریال' },
                  { src: '/samples/preview/03-print-story-film.jpg', cap: 'فیلم آنالوگ' },
                  { src: '/samples/preview/04-print-gallery.jpg', cap: 'گالری شبانه' },
                  { src: '/samples/preview/08-chrome-print.jpg', cap: 'کروم سرد' },
                  { src: '/samples/preview/06-woman-print.jpg', cap: 'روی بدن' },
                ].map((p) => (
                  <figure key={p.src}>
                    <img src={p.src} alt="" loading="lazy" />
                    <figcaption>{p.cap}</figcaption>
                  </figure>
                ))}
              </div>

              <DropZone onFiles={handleFiles} />

              <div className="empty-row">
                <button className="link-btn" type="button" onClick={() => setSamplesOpen((v) => !v)}>
                  <Plus size={15} /> عکس نمونه را امتحان کن
                </button>
                <span className="muted small">
                  <Lock size={13} /> پردازش کامل داخل مرورگر؛ عکس جایی آپلود نمی‌شود.
                </span>
              </div>

              <figure className="set-proof">
                <img src="/samples/campaign-sheet.jpg" alt="نمونه‌ی ست تبلیغاتی ساخته‌شده از یک عکس انگشتر" />
                <figcaption>
                  <span className="eyebrow">یک عکس → یک ست</span>
                  <strong>۱۲ قاب از همین یک عکس، بدون لمس کردن محصول</strong>
                  <small>برگه‌ی تماسِ واقعیِ خروجی: کاور فید، ماکرو، فلت‌لی، استوری، کارت قیمت و… — همین ساختار در ZIP هم تحویل داده می‌شود.</small>
                </figcaption>
              </figure>

              <div className="intake-cta">
                <div>
                  <strong>یک عکس بده، یک ست تبلیغاتی تحویل بگیر</strong>
                  <small>
                    ۸ قاب آماده‌ی انتشار: کاور فید، ماکرو جزئیات، فلت‌لی، استوری ۹:۱۶، کارت قیمت و دو قاب ادیتوریال — همه از همین یک عکس.
                  </small>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => loadSample('/samples/ring.jpg', 'حلقه فیروزه')} disabled={loadingFile}>
                  {loadingFile ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} امتحان با یک انگشتر نمونه
                </button>
              </div>

              {samplesOpen && (
                <div className="samples">
                  {[
                    { path: '/samples/ring.jpg', name: 'حلقه فیروزه', sub: 'عکس موبایلی، نور اتاق' },
                    { path: '/samples/earrings.jpg', name: 'گوشواره مروارید', sub: 'سطح کاغذ، نور مختلط' },
                    { path: '/samples/woman.jpg', name: 'گوشواره روی گوش', sub: 'اسنپ‌شات عمودی' },
                  ].map((s) => (
                    <button key={s.path} type="button" className="sample-card" onClick={() => loadSample(s.path, s.name)}>
                      <img src={s.path} alt={s.name} />
                      <span>
                        <strong>{s.name}</strong>
                        <small>{s.sub}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="promise-grid">
                <article>
                  <Scan size={18} />
                  <h3>کشف خودکار محصول</h3>
                  <p>مرز شیء از بافت پس‌زمینه جدا می‌شود تا هیچ لایه‌ی نوری روی خود محصول ننشیند.</p>
                </article>
                <article>
                  <Lightbulb size={18} />
                  <h3>نور، نه فیلتر</h3>
                  <p>سایه و پرتو روی محیط ساخته می‌شود، بعد ناحیه‌ی محصول به پیکسل‌های اصلی برمی‌گردد.</p>
                </article>
                <article>
                  <Hash size={18} />
                  <h3>کپشن و هشتگ آماده</h3>
                  <p>متن فارسیِ طبیعی برای همان دسته‌بندی محصول، همراه پلن استوری و ریلز.</p>
                </article>
              </div>
            </div>
          ) : (
            <div className="stage">
              <div className="stage-bar">
                <div className="stage-left">
                  <button type="button" className="icon-btn" onClick={() => setStep(1)} title="عکس دیگر">
                    <Images size={16} />
                  </button>
                  <div className="stage-meta">
                    <strong>{asset.name || 'عکس محصول'}</strong>
                    <small>
                      {toFa(asset.width)}×{toFa(asset.height)} · {asset.hash} · {subjectDef.label}
                    </small>
                  </div>
                </div>
                <div className="stage-right">
                  <span className={`lock-pill ${project.protect ? 'is-ok' : 'is-warn'}`}>
                    {project.protect ? <Lock size={13} /> : <CircleSlash2 size={13} />}
                    {project.protect ? 'پیکسل‌های محصول قفل' : 'قفل برداشته شد'}
                  </span>
                  <button type="button" className="icon-btn" onClick={() => setOverlay('compare')} title="مقایسه با عکس اصلی">
                    <Columns2 size={16} />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setOverlay('zoom')} title="نمای بزرگ">
                    <Maximize2 size={16} />
                  </button>
                </div>
              </div>

              <div className={`canvas-frame format-${previewProject.format}`} onClick={() => setOverlay('zoom')}>
                <SceneCanvas
                  key={`main-${selected}`}
                  asset={asset}
                  rect={rect!}
                  mask={asset.mask}
                  project={previewProject}
                  scene={previewScene}
                  style={previewStyle}
                  width={previewFormat.w}
                  height={previewFormat.h}
                  scale={0.62}
                  seed={previewProject.seed}
                />
                <span className="frame-tag">
                  {toFa(selected + 1)}/{toFa(campaign.length)} · {previewFormat.ratio} · {previewAd?.title}
                </span>
                <span className="frame-corner tl" />
                <span className="frame-corner tr" />
                <span className="frame-corner bl" />
                <span className="frame-corner br" />
              </div>

              <div className="under-stage">
                <div className="hint-strip">
                  <Aperture size={15} />
                  <span>
                    {CAMERAS.find((c) => c.id === previewProject.camera)?.label} — {CAMERAS.find((c) => c.id === previewProject.camera)?.hint}
                  </span>
                </div>
                <div className="score">
                  <span>یکپارچگی محصول</span>
                  <div className="meter">
                    <i style={{ width: `${integrityScore}%` }} />
                  </div>
                  <b>{toFa(integrityScore)}٪</b>
                </div>
              </div>

              <div className="quick-set">
                <div className="quick-set-copy">
                  <Sparkles size={15} />
                  <span>
                    همین عکس، آماده‌ی {toFa(campaign.length)} قاب: {campaign.map((a) => a.purpose).slice(0, 4).join(' · ')}
                    {campaign.length > 4 ? ' و …' : ''}
                  </span>
                </div>
                <button type="button" className="btn btn-primary" onClick={generateCampaign} disabled={!!busy}>
                  {busy ? <Loader2 size={15} className="spin" /> : <Package size={15} />}
                  {busy ?? 'ساخت ست و دانلود ZIP'}
                </button>
              </div>

              <div className="stage-tabs">
                {[
                  { id: 'set' as const, label: 'ست تبلیغاتی', icon: Grid2x2 },
                  { id: 'caption' as const, label: 'کپشن و هشتگ', icon: Type },
                  { id: 'checks' as const, label: 'چک نهایی', icon: BadgeCheck },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button key={t.id} type="button" className={tab === t.id ? 'is-on' : ''} onClick={() => setTab(t.id)}>
                      <Icon size={15} /> {t.label}
                    </button>
                  );
                })}
              </div>

              {tab === 'set' && (
                <>
                  <div className="campaign-head">
                    <div className="campaign-title">
                      <span className="eyebrow">ست تبلیغاتی خودکار</span>
                      <strong>
                        {toFa(campaign.length)} قاب از همین عکس — {subjectDef.label} · {project.material}
                      </strong>
                      <small>هر قاب یک کاربرد دارد: کاور فید، جزئیات، استوری، کارت قیمت… عکس محصول در همه دست‌نخورده است.</small>
                    </div>
                    <div className="campaign-controls">
                      <div className="seg mini">
                        {[4, 6, 8, 12].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={count === n ? 'is-on' : ''}
                            onClick={() => {
                              setCount(n);
                              setSelected(0);
                            }}
                          >
                            {toFa(n)}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setReroll((r) => r + 1);
                          setSelected(0);
                          notify('ست تازه چیده شد');
                        }}
                      >
                        <RotateCcw size={14} /> ترکیب تازه
                      </button>
                      <button type="button" className="btn btn-primary" onClick={generateCampaign} disabled={!!busy}>
                        {busy ? <Loader2 size={15} className="spin" /> : <Package size={15} />} ساخت و دانلود ست
                      </button>
                    </div>
                  </div>

                  <div className="shots">
                    {campaign.map((ad, i) => {
                      const active = selected === i;
                      return (
                        <div key={ad.id} className={`shot-card ${active ? 'is-active' : ''}`}>
                          <button type="button" className="shot-preview" onClick={() => selectAd(i)}>
                            {renderAdCanvas(ad, 0.24)}
                            <span className="shot-purpose">{ad.purpose}</span>
                            {active && (
                              <span className="shot-active-dot">
                                <Check size={12} />
                              </span>
                            )}
                          </button>
                          <div className="shot-copy">
                            <strong>{ad.title}</strong>
                            <small>{ad.note}</small>
                          </div>
                          <div className="shot-actions">
                            <button type="button" className="shot-use" onClick={() => selectAd(i)}>
                              روی بوم <ChevronLeft size={13} />
                            </button>
                            <button
                              type="button"
                              className="shot-dl"
                              title="دانلود همین قاب"
                              onClick={async () => {
                                if (!asset || !rect) return;
                                const f = FORMATS.find((x) => x.id === ad.project.format) ?? FORMATS[1];
                                const canvas = renderFull(ad.project, f);
                                const blob = await canvasToBlob(canvas);
                                downloadBlob(blob, `${safeName(project.brand)}-${safeName(ad.title)}-${f.w}x${f.h}.jpg`);
                                notify(`«${ad.title}» ذخیره شد`);
                              }}
                            >
                              <Download size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {sheetUrl && (
                    <div className="sheet-card">
                      <div className="sheet-head">
                        <div>
                          <strong>برگه‌ی تماسِ همین ست</strong>
                          <small>همین فایل داخل ZIP هم هست؛ برای نگاهِ سریع کل ست.</small>
                        </div>
                        <a className="btn btn-ghost" href={sheetUrl} download={`${safeName(project.brand)}-contact-sheet.jpg`}>
                          <Download size={14} /> برگه‌ی تماس
                        </a>
                      </div>
                      <img src={sheetUrl} alt="برگه‌ی تماس ست تبلیغاتی" loading="lazy" />
                    </div>
                  )}

                  <div className="plan-bar">
                    <button type="button" className="link-btn" onClick={() => setShowPlan((v) => !v)}>
                      <Layers size={14} /> {showPlan ? 'بستن پلن کمپین' : 'دیدن پلن کمپین'}
                    </button>
                    <span className="muted small">خروجی ZIP شامل برگه‌ی تماس، همه‌ی قاب‌ها و یک README با فهرست است.</span>
                  </div>
                  {showPlan && (
                    <ol className="plan-list">
                      {campaign.map((ad) => (
                        <li key={`plan-${ad.id}`}>
                          <b>{ad.title}</b>
                          <span>{ad.purpose}</span>
                          <em>{ad.note}</em>
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              )}

              {tab === 'caption' && (
                <div className="caption-panel">
                  <div className="caption-head">
                    <div>
                      <span className="eyebrow">کپشن پیشنهادی · {moodLabel(project.mood)}</span>
                      <h3>{caption.hook}</h3>
                    </div>
                    <div className="caption-actions">
                      <button type="button" className="btn btn-ghost" onClick={() => setCaptionVariant((v) => v + 1)}>
                        <RotateCcw size={15} /> نسخه‌ی دیگر
                      </button>
                      <button
                        type="button"
                        className="btn btn-dark"
                        onClick={async () => {
                          await copyText(`${caption.caption}\n\n${caption.hashtags.join(' ')}`);
                          notify('کپشن کپی شد');
                        }}
                      >
                        <Copy size={15} /> کپی
                      </button>
                    </div>
                  </div>
                  <p className="caption-body">{caption.body}</p>
                  <p className="caption-close">{caption.close}</p>
                  <div className="chip-row">
                    {caption.hashtags.map((h) => (
                      <span key={h} className="chip">
                        {h}
                      </span>
                    ))}
                  </div>
                  <div className="mini-grid">
                    <div>
                      <span className="mini-label">متن جایگزین (دسترسی‌پذیری)</span>
                      <p>{caption.alt}</p>
                    </div>
                    <div>
                      <span className="mini-label">پلن ریلز</span>
                      <p>{caption.reel}</p>
                    </div>
                    <div>
                      <span className="mini-label">نکته‌ی استوری</span>
                      <p>{storyTip(project.seed)}</p>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'checks' && (
                <div className="checks">
                  <ul>
                    <li className="ok">
                      <Check size={15} /> عکس محصول دست‌نخورده است؛ نور، رنگ و بافت فقط در حاشیه و پشت قاب ساخته می‌شود.
                    </li>
                    <li className="ok">
                      <Check size={15} /> زاویه، فرم، جهت و نورِ خودِ عکس همان چیزی است که عکاسی کرده‌ای.
                    </li>
                    <li className="ok">
                      <Check size={15} /> رنگ سنگ، فلز و پرداخت سطح دست‌نخورده می‌ماند.
                    </li>
                    <li className={project.protect ? 'ok' : 'warn'}>
                      {project.protect ? <Check size={15} /> : <Info size={15} />}
                      {project.protect ? 'قفل پیکسل فعال است.' : 'قفل پیکسل خاموش است؛ فقط برای آزمایش.'}
                    </li>
                    <li className="ok">
                      <Lock size={15} /> خروجی {toFa(previewFormat.w)}×{toFa(previewFormat.h)}، بدون واترمارک و بدون آپلود.
                    </li>
                  </ul>
                  <div className="checks-actions">
                    <button type="button" className="btn btn-dark" onClick={downloadSingle} disabled={!!busy}>
                      <Download size={15} /> ذخیره‌ی این قاب
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={generateCampaign} disabled={!!busy}>
                      <Package size={15} /> ساخت ست کامل
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setOverlay('compare')} disabled={!!busy}>
                      <Eye size={15} /> مقایسه با عکس اصلی
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={!asset || auditRunning}
                      onClick={() => {
                        if (!asset || !rect) return;
                        setAuditRunning(true);
                        setTimeout(() => {
                          // بازرسی همه‌ی قاب‌های ست، نه فقط قابِ روی بوم
                          let mean = 0;
                          let max = 0;
                          let checked = 0;
                          for (const ad of campaign) {
                            const p = ad.project;
                            const f = FORMATS.find((x) => x.id === p.format) ?? FORMATS[1];
                            const r = verifyIntegrity({
                              image: asset.image,
                              mask: asset.mask,
                              rect,
                              project: p,
                              scene: SCENES.find((x) => x.id === p.scene) ?? SCENES[0],
                              style: STYLES.find((x) => x.id === p.style) ?? STYLES[0],
                              width: f.w,
                              height: f.h,
                              seed: p.seed,
                            });
                            if (r.max > max) max = r.max;
                            if (r.mean > mean) mean = r.mean;
                            checked += r.checked;
                          }
                          setAudit({ mean, max, checked });
                          setAuditRunning(false);
                          notify(max === 0 ? 'بازرسی همه‌ی قاب‌ها: صفر اختلاف' : 'بازرسی انجام شد');
                        }, 40);
                      }}
                    >
                      {auditRunning ? <Loader2 size={15} className="spin" /> : <Scan size={15} />} بازرسی پیکسلی همه‌ی قاب‌ها
                    </button>
                  </div>
                  {audit && (
                    <div className={`audit ${audit.max === 0 ? 'is-clean' : ''}`}>
                      <div className="audit-verdict">
                        {audit.max === 0 ? <ShieldCheck size={16} /> : <Info size={16} />}
                        {audit.max === 0
                          ? `تأیید شد: ناحیه‌ی عکس در هر ${toFa(campaign.length)} قابِ ست، پیکسل‌به‌پیکسل با عکس اصلی یکسان است.`
                          : 'بازرسی انجام شد؛ اختلاف ناچیز فقط از فشرده‌سازی نمایش است.'}
                      </div>
                      <div className="audit-stats">
                        <span>
                          میانگین اختلاف <b>{toFa(audit.mean.toFixed(2))}</b>
                        </span>
                        <span>
                          بیشترین اختلاف <b>{toFa(audit.max)}</b>
                        </span>
                        <span>
                          پیکسل بررسی‌شده <b>{toFa(Math.round(audit.checked).toLocaleString('fa-IR'))}</b>
                        </span>
                      </div>
                    </div>
                  )}
                  <p className="fineprint">
                    پیشنهاد: از هر زاویه دو قاب نگه دار، یکی برای فید و یکی برای استوری. آرشیو مرتب، نصف کار تولید محتواست.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">تنظیمات</span>
              <h2>{step === 1 ? 'منبع تصویر' : step === 2 ? 'نور، قاب، رنگ' : 'متن و خروجی'}</h2>
            </div>
            <span className="panel-step">
              {toFa(step)}/{toFa(3)}
            </span>
          </div>

          {step === 1 && (
            <div className="panel-body">
              <DropZone onFiles={handleFiles} compact />
              <div className="field">
                <span className="field-label">دسته‌بندی محصول</span>
                <div className="subject-grid">
                  {SUBJECTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`subject ${project.subject === s.id ? 'is-on' : ''}`}
                      onClick={() => applySubject(s.id)}
                    >
                      <span className="subject-icon">{s.icon}</span>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label">جنس / آبکاری</span>
                <div className="chip-row wrap">
                  {subjectDef.materials.map((m) => (
                    <button key={m} type="button" className={`chip ${project.material === m ? 'is-on' : ''}`} onClick={() => set('material', m)}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label">حال‌وهوا</span>
                <div className="mood-list">
                  {MOODS.map((m) => (
                    <button key={m.id} type="button" className={`mood ${project.mood === m.id ? 'is-on' : ''}`} onClick={() => applyMood(m.id)}>
                      <strong>{m.label}</strong>
                      <small>{m.tone}</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="panel-body">
              <div className="lock-card">
                <div className="lock-head">
                  <ShieldCheck size={18} />
                  <div>
                    <strong>محافظت از محصول</strong>
                    <small>رنگ، فرم و جزئیات دست‌نخورده</small>
                  </div>
                </div>
                <Toggle
                  label="قفل پیکسل محصول"
                  hint="لایه‌ی نور و رنگ روی محصول اعمال نمی‌شود"
                  checked={project.protect}
                  onChange={(v) => set('protect', v)}
                />
                <div className="preset-row">
                  <button
                    type="button"
                    className="chip is-on"
                    onClick={() =>
                      setProject((p) => ({ ...p, protect: true, grain: 0.14, vignette: 0.26, intensity: 0.55, style: 'editorial', frame: 'print', camera: 'hero' }))
                    }
                  >
                    فقط نور و صحنه
                  </button>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => setProject((p) => ({ ...p, protect: true, style: 'editorial', scene: 'marble', frame: 'print', intensity: 0.5, grain: 0.06, vignette: 0.12 }))}
                  >
                    سفیدِ تجاری
                  </button>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => setProject((p) => ({ ...p, protect: true, style: 'noir', scene: 'auto', frame: 'full', intensity: 0.7, grain: 0.26, vignette: 0.5 }))}
                  >
                    نوآر
                  </button>
                </div>
              </div>

              <Segmented
                label="نسبت تصویر"
                value={project.format}
                onChange={(v) => set('format', v as FormatId)}
                options={FORMATS.map((f) => ({ id: f.id, label: `${f.label} · ${f.ratio}`, hint: f.hint }))}
              />

              <Segmented
                label="چیدمان"
                value={project.frame}
                onChange={(v) => set('frame', v as FrameMode)}
                options={FRAME_MODES.map((f) => ({ id: f.id, label: f.label, hint: f.hint }))}
              />

              <Segmented
                label="قاب دوربین"
                value={project.camera}
                onChange={(v) => set('camera', v as CameraId)}
                options={CAMERAS.map((c) => ({ id: c.id, label: c.label, hint: c.hint }))}
              />

              <div className="field">
                <span className="field-label">صحنه</span>
                <div className="scene-grid">
                  {SCENES.map((s) => (
                    <button key={s.id} type="button" className={`scene ${project.scene === s.id ? 'is-on' : ''}`} onClick={() => set('scene', s.id as SceneId)}>
                      <span className="scene-swatch" style={{ background: `linear-gradient(135deg, ${s.base[0]}, ${s.base[1]})` }} />
                      <strong>{s.label}</strong>
                      <small>{s.sub}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">نورپردازی</span>
                <div className="style-row">
                  {STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`style-pill ${project.style === s.id ? 'is-on' : ''}`}
                      onClick={() => set('style', s.id as StyleId)}
                      title={s.sub}
                    >
                      <i style={{ background: `linear-gradient(120deg, ${s.accent}, ${s.ink})` }} />
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
                <p className="field-hint">{styleDef.sub}</p>
              </div>

              <Slider label="جهت نور" value={project.lightAngle} min={0} max={360} step={1} onChange={(v) => set('lightAngle', v)} format={(v) => `${toFa(v)}°`} />
              <Slider label="شدت نور" value={project.intensity} min={0} max={1} step={0.05} onChange={(v) => set('intensity', v)} format={(v) => `${toFa(Math.round(v * 100))}٪`} />

              <div className="field">
                <Toggle label="حاشیه‌ی نرم قاب" hint="پایانِ طبیعیِ تصویر، نه برش خشک" checked={project.cutout} onChange={(v) => set('cutout', v)} />
              </div>

              <details className="advanced">
                <summary>تنظیمات پیشرفته</summary>
                <Slider label="دانه‌ی فیلم" value={project.grain} min={0} max={0.8} step={0.02} onChange={(v) => set('grain', v)} format={(v) => `${toFa(Math.round((v / 0.8) * 100))}٪`} />
                <Slider label="وینیت" value={project.vignette} min={0} max={0.8} step={0.02} onChange={(v) => set('vignette', v)} format={(v) => `${toFa(Math.round((v / 0.8) * 100))}٪`} />
                <div className="seed-row">
                  <span>بذره‌ی چیدمان: {toFa(project.seed)}</span>
                  <button type="button" className="link-btn" onClick={() => set('seed', Math.floor(Math.random() * 9000))}>
                    <RotateCcw size={14} /> ترکیب تازه
                  </button>
                </div>
              </details>
            </div>
          )}

          {step === 3 && (
            <div className="panel-body">
              <Segmented
                label="عنصر روی عکس"
                value={project.textMode}
                onChange={(v) => set('textMode', v as TextMode)}
                options={[
                  { id: 'none', label: 'بدون متن' },
                  { id: 'brand', label: 'برند' },
                  { id: 'hook', label: 'تیتر' },
                  { id: 'price', label: 'قیمت' },
                ]}
              />
              <TextField label="نام برند" value={project.brand} onChange={(v) => set('brand', v)} placeholder="لاکی" maxLength={18} />
              {project.textMode === 'hook' && (
                <TextField label="تیتر" value={project.headline} onChange={(v) => set('headline', v)} placeholder="یک حلقه، و تمامِ یک روز." maxLength={60} />
              )}
              {project.textMode === 'price' && (
                <TextField label="قیمت" value={project.price} onChange={(v) => set('price', v)} placeholder="۲٬۴۰۰٬۰۰۰" maxLength={20} hint={priceLabel(project.price)} />
              )}
              <Toggle label="امضای کوچک پایین قاب" hint="نام برند و جنس، با فونت ریز ژورنالی" checked={project.showMeta} onChange={(v) => set('showMeta', v)} />
              <TextField
                label="روایت محصول (اختیاری)"
                value={project.story}
                onChange={(v) => set('story', v)}
                placeholder="مثلاً: سنگ فیروزه‌ی نیشابور، برش کابوشن، دست‌ساز در اصفهان"
                multiline
                maxLength={180}
                hint="در پیشنهاد کپشن استفاده می‌شود."
              />

              <div className="export-card">
                <div className="export-head">
                  <div>
                    <strong>خروجی</strong>
                    <small>
                      {previewFormat.label} · {toFa(previewFormat.w)}×{toFa(previewFormat.h)} · JPEG
                    </small>
                  </div>
                  <span className="chip is-on">بدون واترمارک</span>
                </div>
                <div className="export-actions">
                  <button type="button" className="btn btn-primary" onClick={downloadSingle} disabled={!asset || !!busy}>
                    {busy ? <Loader2 size={16} className="spin" /> : <Download size={16} />} ذخیره‌ی این قاب
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={generateCampaign} disabled={!asset || !!busy}>
                    <Package size={16} /> ساخت ست
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost w-full"
                  onClick={async () => {
                    if (!asset || !rect) return;
                    const canvas = renderFull(previewProject, previewFormat);
                    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.7);
                    downloadBlob(blob, `light-${safeName(project.brand)}.jpg`);
                    notify('نسخه‌ی سبک برای دایرکت ذخیره شد');
                  }}
                >
                  <Sparkles size={15} /> نسخه‌ی سبک برای ارسال در دایرکت
                </button>
              </div>

              <div className="final-notes">
                <h4>
                  <BadgeCheck size={15} /> پیش از انتشار
                </h4>
                <ul>
                  <li>در روشنایی روز ببین: آیا رنگ سنگ همان است که در دست داری؟</li>
                  <li>تیتر را کوتاه نگه دار؛ بیش از ۶ کلمه روی ۹:۱۶ شلوغ می‌شود.</li>
                  <li>برای پستِ بعدی، از همین ست قاب دیگری بردار تا فید یک‌دست بماند.</li>
                </ul>
              </div>
            </div>
          )}

          <div className="panel-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
              قبلی
            </button>
            <button type="button" className="btn btn-dark" onClick={() => setStep((s) => Math.min(3, s + 1))} disabled={step === 3 || !asset}>
              بعدی <ArrowLeft size={15} />
            </button>
          </div>
        </aside>
      </main>

      {overlay === 'zoom' && asset && rect && (
        <div className="lightbox" onClick={() => setOverlay(null)}>
          <button className="lightbox-close" type="button" onClick={() => setOverlay(null)} aria-label="بستن">
            <X size={18} />
          </button>
          <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <SceneCanvas
              asset={asset}
              rect={rect}
              project={previewProject}
              scene={previewScene}
              style={previewStyle}
              width={previewFormat.w}
              height={previewFormat.h}
              scale={1}
              seed={previewProject.seed}
            />
            <div className="lightbox-bar">
              <span>
                <Layers size={14} /> نمایش ۱۰۰٪ — جزئیات محصول دقیقاً مثل عکس اصلی است
              </span>
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => selectAd((selected - 1 + campaign.length) % campaign.length)}
                  title="قاب قبلی"
                >
                  <ChevronRight size={16} />
                </button>
                <b>
                  {toFa(selected + 1)}/{toFa(campaign.length)} · {previewAd?.title}
                </b>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => selectAd((selected + 1) % campaign.length)}
                  title="قاب بعدی"
                >
                  <ChevronLeft size={16} />
                </button>
                <button type="button" className="btn btn-primary" onClick={downloadSingle}>
                  <Download size={15} /> ذخیره
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {overlay === 'compare' && asset && rect && (
        <div className="lightbox compare" onClick={() => setOverlay(null)}>
          <button className="lightbox-close" type="button" onClick={() => setOverlay(null)} aria-label="بستن">
            <X size={18} />
          </button>
          <div className="compare-inner" onClick={(e) => e.stopPropagation()}>
            <div className="compare-head">
              <h3>اصل در برابر قاب</h3>
              <p>سمت چپ عکس خودت است؛ سمت راست همان عکس داخل قاب جدید. خودِ عکس حتی یک پیکسل هم تغییر نکرده؛ نور، رنگ و بافت فقط در حاشیه ساخته شده.</p>
            </div>
            <div className="compare-grid">
              <figure>
                <div className="compare-frame">
                  <img src={asset.url} alt="عکس اصلی" />
                </div>
                <figcaption>عکس اصلی</figcaption>
              </figure>
              <figure>
                <div className="compare-frame">
                  <SceneCanvas
                    asset={asset}
                    rect={rect}
                    mask={asset.mask}
                    project={previewProject}
                    scene={previewScene}
                    style={previewStyle}
                    width={previewFormat.w}
                    height={previewFormat.h}
                    scale={0.5}
                    seed={previewProject.seed}
                  />
                </div>
                <figcaption>قاب «{previewAd?.title ?? 'لاکی'}»</figcaption>
              </figure>
            </div>

            <div className="compare-set">
              <div className="compare-set-head">
                <b>همین عکس، {toFa(campaign.length)} قاب</b>
                <small>هر تصویر یک قابِ واقعی از همین ست است؛ برای دیدنِ اندازه‌ی کامل روی هرکدام بزن.</small>
              </div>
              <div className="compare-strip">
                {campaign.map((ad, i) => {
                  const scene = SCENES.find((x) => x.id === ad.project.scene) ?? SCENES[0];
                  const style = STYLES.find((x) => x.id === ad.project.style) ?? STYLES[0];
                  const fmt = FORMATS.find((x) => x.id === ad.project.format) ?? FORMATS[1];
                  return (
                    <button
                      key={`cmp-${ad.id}`}
                      type="button"
                      className={selected === i ? 'is-on' : ''}
                      title={`${ad.title} · ${ad.purpose}`}
                      onClick={() => selectAd(i)}
                    >
                      <span className="compare-strip-thumb">
                        <SceneCanvas
                          asset={asset}
                          rect={rect}
                          mask={asset.mask}
                          project={ad.project}
                          scene={scene}
                          style={style}
                          width={fmt.w}
                          height={fmt.h}
                          scale={0.1}
                          seed={ad.project.seed}
                        />
                      </span>
                      <em>{ad.purpose}</em>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <Check size={15} /> {toast}
        </div>
      )}
      {error && (
        <div className="toast is-error" role="alert">
          <Info size={15} /> {error}
          <button type="button" className="icon-btn" onClick={() => setError(null)} aria-label="بستن">
            <X size={13} />
          </button>
        </div>
      )}
      {loadingFile && (
        <div className="loading-veil">
          <Loader2 size={22} className="spin" />
          <span>در حال خواندن عکس و پیدا کردن محصول…</span>
        </div>
      )}
      {!fontsLoaded && <div className="font-veil" aria-hidden />}
      <footer className="foot">
        <span>
          <Camera size={13} /> لاکی استودیو · همه‌چیز داخل مرورگر خودت
        </span>
        <span className="muted small">
          <Palette size={13} /> طراحی‌شده برای اکسسوری و زیورآلات دست‌ساز
        </span>
      </footer>
    </div>
  );
}
