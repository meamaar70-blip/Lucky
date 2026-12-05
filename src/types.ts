export type FormatId = 'square' | 'portrait' | 'story';

export interface FormatDef {
  id: FormatId;
  label: string;
  w: number;
  h: number;
  ratio: string;
  hint: string;
}

export type StyleId = 'noir' | 'amber' | 'film' | 'editorial' | 'gallery' | 'dusk' | 'chrome';

export interface StyleDef {
  id: StyleId;
  label: string;
  sub: string;
  temp: number; // -1 cool .. +1 warm
  tint: number; // -1 green .. +1 magenta
  contrast: number;
  saturate: number;
  lift: number; // shadow lift
  bloom: number;
  grain: number;
  vignette: number;
  letterbox: number;
  fontPair: 'editorial' | 'modern' | 'noir' | 'soft';
  ink: string;
  accent: string;
}

export type SceneId = 'auto' | 'plaster' | 'silk' | 'stone' | 'terrazzo' | 'paper' | 'velvet' | 'window' | 'marble';

export interface SceneDef {
  id: SceneId;
  label: string;
  sub: string;
  base: [string, string];
  texture: 'plaster' | 'fabric' | 'stone' | 'chips' | 'fiber' | 'velvet' | 'marble';
}

export type CameraId = 'hero' | 'macro' | 'flatlay' | 'mirror' | 'duet';

export interface CameraDef {
  id: CameraId;
  label: string;
  hint: string;
}

export interface SubjectDef {
  id: string;
  label: string;
  icon: string;
  scenes: SceneId[];
  styles: StyleId[];
  materials: string[];
  care: string[];
  hashes: string[];
}

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProductRect extends Bounds {
  cx: number;
  cy: number;
  tight: Bounds;
}

export type FrameMode = 'print' | 'full';

export type TextMode = 'none' | 'brand' | 'hook' | 'price';

export interface Project {
  subject: string;
  material: string;
  mood: string;
  story: string;
  format: FormatId;
  style: StyleId;
  scene: SceneId;
  camera: CameraId;
  lightAngle: number;
  intensity: number;
  grain: number;
  vignette: number;
  frame: FrameMode;
  cutout: boolean;
  protect: boolean;
  showMeta: boolean;
  textMode: TextMode;
  brand: string;
  headline: string;
  price: string;
  cta: string;
  seed: number;
}

export interface PhotoAsset {
  id: string;
  name: string;
  url: string;
  image: HTMLImageElement;
  width: number;
  height: number;
  aspect: number;
  avg: [number, number, number];
  hash: string;
  bytes: number;
  /** ماسک نرم خودِ محصول؛ برای قفل پیکسل */
  mask?: HTMLCanvasElement;
  coverage?: number;
}

export interface ShotDef {
  id: string;
  camera: CameraId;
  scene: SceneId;
  style: StyleId;
  seed: number;
  label: string;
  note: string;
  headline: string;
  textMode: TextMode;
}
