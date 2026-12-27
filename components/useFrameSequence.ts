'use client';

import { useEffect, useRef, useState } from 'react';
import { FRAME_SEQUENCES, type FrameSequenceKey } from './frameSequences';

/**
 * Progressive scroll-scrubbed frame sequence.
 *
 * The old heroes blocked behind a loading screen until every one of the
 * 215–240 full-size JPG frames (12–14 MB) had downloaded and decoded.
 * This hook instead:
 *  - reveals the hero as soon as the first frame is ready (~50 KB),
 *  - loads keyframes (every 16th slot) next so the whole scroll range is
 *    scrubbable within a second, then fills in frames nearest to wherever
 *    the user currently is, with a small concurrency cap,
 *  - draws the nearest loaded frame while the exact one is still in flight,
 *  - serves a 960w set to phones / data-saver / 2G and 1600w to desktop,
 *  - scrubs with a native rAF lerp (no GSAP) and caps the canvas buffer at
 *    the source width so retina screens don't pay for invisible pixels.
 */
export function useFrameSequence(
  key: FrameSequenceKey,
  onFrame?: (frame: number, total: number) => void,
) {
  const seq = FRAME_SEQUENCES[key];
  const outerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  const [loadProgress, setLoadProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const outer = outerRef.current;
    const canvas = canvasRef.current;
    if (!outer || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;

    const connection = (navigator as any).connection as
      | { saveData?: boolean; effectiveType?: string }
      | undefined;
    const saveData = Boolean(connection?.saveData);
    const slowNetwork = /(^|-)2g$/.test(connection?.effectiveType ?? '');
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const variant = isMobile || saveData || slowNetwork ? 'mobile' : 'desktop';
    const sourceWidth = variant === 'mobile' ? 960 : 1600;
    const concurrency = variant === 'mobile' ? 4 : 6;

    const images: (HTMLImageElement | null)[] = new Array(seq.slots).fill(null);
    const loaded: boolean[] = new Array(seq.slots).fill(false);
    const pending = new Set<number>();
    for (let slot = 0; slot < seq.slots; slot++) {
      // Data-saver: keyframes + every second frame is plenty to scrub with.
      if (saveData && slot % 2 === 1 && slot % 16 !== 0) continue;
      pending.add(slot);
    }
    const keyframeTotal = Array.from(pending).filter(
      (slot) => slot % 16 === 0 || slot === seq.slots - 1,
    ).length;
    let keyframesDone = 0;
    let inFlight = 0;
    let revealed = false;

    let targetFrame = 0;
    let currentFrame = 0;
    let drawnSlot = -1;
    let rafId = 0;
    let animating = false;

    const targetSlot = () =>
      seq.map[Math.max(0, Math.min(seq.total - 1, Math.round(targetFrame)))];

    const nearestLoadedSlot = (slot: number): number => {
      if (loaded[slot]) return slot;
      for (let d = 1; d < seq.slots; d++) {
        if (slot - d >= 0 && loaded[slot - d]) return slot - d;
        if (slot + d < seq.slots && loaded[slot + d]) return slot + d;
      }
      return -1;
    };

    const draw = (frame: number, force = false) => {
      const wanted = seq.map[Math.max(0, Math.min(seq.total - 1, Math.round(frame)))];
      const slot = nearestLoadedSlot(wanted);
      if (slot >= 0 && (force || slot !== drawnSlot)) {
        const img = images[slot];
        if (img && img.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
          const ox = (canvas.width - img.naturalWidth * scale) / 2;
          const oy = (canvas.height - img.naturalHeight * scale) / 2;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, ox, oy, img.naturalWidth * scale, img.naturalHeight * scale);
          drawnSlot = slot;
        }
      }
      onFrameRef.current?.(frame, seq.total);
    };

    const resize = () => {
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      // Never render more pixels than the source frame actually has.
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, sourceWidth / cssW);
      canvas.width = Math.max(1, Math.round(cssW * scale));
      canvas.height = Math.max(1, Math.round(cssH * scale));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      draw(currentFrame, true);
    };

    const readScrollTarget = () => {
      const scrollable = outer.offsetHeight - window.innerHeight;
      const progress =
        scrollable > 0
          ? Math.max(0, Math.min(1, -outer.getBoundingClientRect().top / scrollable))
          : 0;
      targetFrame = progress * (seq.total - 1);
    };

    const tick = () => {
      pump();
      const diff = targetFrame - currentFrame;
      if (Math.abs(diff) < 0.05) {
        currentFrame = targetFrame;
        draw(currentFrame);
        animating = false;
        return;
      }
      // ~0.5s catch-up, matching the old GSAP scrub feel.
      currentFrame += diff * 0.14;
      draw(currentFrame);
      rafId = requestAnimationFrame(tick);
    };

    const startAnimating = () => {
      if (!animating) {
        animating = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      readScrollTarget();
      startAnimating();
    };

    function pickNextSlot(): number {
      const near = targetSlot();
      let best = -1;
      let bestScore = Infinity;
      for (const slot of Array.from(pending)) {
        const isKeyframe = slot % 16 === 0 || slot === seq.slots - 1;
        // Don't download the whole sequence for a visitor who never
        // scrolls: beyond keyframes, only fill a window around the current
        // position. Scrolling (via tick -> pump) expands the window.
        if (!isKeyframe && (slot > near + 48 || slot < near - 32)) continue;
        // Keyframes across the whole range first, then whatever is closest
        // to the frame the user is looking at right now.
        const score = (isKeyframe ? 0 : 100000) + Math.abs(slot - near);
        if (score < bestScore) {
          bestScore = score;
          best = slot;
        }
      }
      return best;
    }

    function pump() {
      while (!cancelled && !document.hidden && inFlight < concurrency && pending.size > 0) {
        const slot = pickNextSlot();
        if (slot < 0) break;
        pending.delete(slot);
        inFlight++;
        const img = new Image();
        img.decoding = 'async';
        (img as any).fetchPriority = slot === 0 ? 'high' : 'low';
        images[slot] = img;
        const settle = (ok: boolean) => {
          if (cancelled) return;
          inFlight--;
          if (ok) {
            loaded[slot] = true;
            if (slot % 16 === 0 || slot === seq.slots - 1) {
              keyframesDone++;
              if (!revealed) {
                setLoadProgress(Math.round((keyframesDone / keyframeTotal) * 100));
              }
            }
            if (slot === 0 && !revealed) {
              revealed = true;
              setLoadProgress(100);
              setIsLoaded(true);
            }
            // A closer frame just arrived — show it if we're waiting on it.
            const wanted = targetSlot();
            if (Math.abs(slot - wanted) < Math.abs(drawnSlot - wanted) || drawnSlot < 0) {
              draw(currentFrame, true);
            }
          } else if (slot === 0 && !revealed) {
            // Poster <img> behind the canvas still shows; don't trap the user.
            revealed = true;
            setIsLoaded(true);
          }
          pump();
        };
        img.onload = () => {
          if (img.decode) {
            img.decode().then(() => settle(true), () => settle(true));
          } else {
            settle(true);
          }
        };
        img.onerror = () => settle(false);
        img.src = `${seq.base}/${variant}/${String(slot).padStart(3, '0')}.webp`;
      }
    }

    resize();
    readScrollTarget();
    currentFrame = targetFrame;
    pump();
    startAnimating();

    const onVisibility = () => pump();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      for (const img of images) {
        if (img) {
          img.onload = null;
          img.onerror = null;
          img.src = '';
        }
      }
    };
    // seq is a module-level constant per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { outerRef, canvasRef, loadProgress, isLoaded, totalFrames: seq.total };
}
