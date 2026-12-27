'use client';

import { useEffect, useRef } from 'react';

/**
 * Landing hero shader, loaded lazily: the WebGL module is code-split out of
 * the landing page's initial JS and only fetched/started once the browser is
 * idle, so the headline and model selector paint and hydrate first. The
 * canvas is plain black until then — exactly what the shader fades in from.
 */
export default function LandingShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const start = () => {
      import('./ui/animated-shader-hero').then(({ mountShaderBackground }) => {
        if (!cancelled) cleanup = mountShaderBackground(canvas);
      });
    };

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(start, { timeout: 1200 });
    } else {
      timeoutId = setTimeout(start, 350);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      cleanup?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full touch-none"
      style={{ background: '#000' }}
      aria-hidden="true"
    />
  );
}
