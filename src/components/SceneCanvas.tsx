import { useEffect, useRef, useState } from 'react';
import { renderScene } from '../lib/studio';
import type { PhotoAsset, ProductRect, Project, SceneDef, StyleDef } from '../types';

export function SceneCanvas({
  asset,
  rect,
  mask,
  project,
  scene,
  style,
  width,
  height,
  scale = 1,
  seed,
  className,
  afterRender,
}: {
  asset: PhotoAsset;
  rect: ProductRect;
  mask?: HTMLCanvasElement;
  project: Project;
  scene: SceneDef;
  style: StyleDef;
  width: number;
  height: number;
  scale?: number;
  seed: number;
  className?: string;
  afterRender?: (c: HTMLCanvasElement) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cbRef = useRef(afterRender);
  const [ready, setReady] = useState(false);
  cbRef.current = afterRender;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      const k = Math.min(1, scale * dpr);
      try {
        renderScene(canvas, {
          image: asset.image,
          mask,
          rect,
          project,
          scene,
          style,
          width: Math.max(2, Math.round(width * k)),
          height: Math.max(2, Math.round(height * k)),
          seed,
        });
        setReady(true);
        cbRef.current?.(canvas);
      } catch (e) {
        console.error('render failed', e);
      }
    }, 24);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [asset.image, mask, rect, project, scene, style, width, height, scale, seed]);

  return <canvas ref={ref} className={`scene-canvas ${ready ? 'is-ready' : ''} ${className ?? ''}`} />;
}
