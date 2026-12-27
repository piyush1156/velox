# VELOX — loading-speed optimization (2026-12-26)

Design, content and scroll animation are unchanged. What changed is *when*
and *how much* the browser has to download before the site becomes usable.

## The problem

Each model page (`/car`, `/moto`, `/legend`) blocked behind its loading
screen until **every** scroll-animation frame had downloaded and decoded:

| Page | Frames | Blocking download |
| --- | ---: | ---: |
| `/car` | 215 JPG | 12.07 MB |
| `/moto` | 240 JPG | 13.46 MB |
| `/legend` | 240 JPG | 13.68 MB |

On top of that: GSAP + ScrollTrigger in the bundle, a WebGL mesh-gradient
canvas running in every below-fold section (5–6 at once), 12 font files
preloaded, landing-page card images loading eagerly below the fold, Next.js
prefetching all three model routes from the landing page, no cache headers
on frames, and ~39 MB of duplicate raw frame folders in the zip
(`Moto Racing/`, `legend/`, `car module/` were byte-identical copies of the
`public/` frames).

## Measured result (production build, headless Chrome)

Slow 4G profile: 1.6 Mbps down, 150 ms latency, 1440×900 desktop.

| | Before | After |
| --- | --- | --- |
| `/car` loading screen lifts | **not lifted after 45 s** (46%, 5.8 MB in) | **2.4 s** (~0.48 MB in) |
| `/moto` loading screen lifts (mobile 390px, slow 4G) | — | **2.2 s** (~0.21 MB in) |
| First Load JS `/car` | 155 kB | 104 kB |
| First Load JS `/moto` | 153 kB | 103 kB |
| First Load JS `/legend` | 152 kB | 102 kB |
| First Load JS `/` | 96.5 kB | 94.4 kB |
| Zip size | 76 MB | see deliverable (both frame variants included) |

## How it works now

- **Progressive frame streaming** (`components/useFrameSequence.ts`): the
  hero reveals on the first frame (~55–78 KB desktop, ~27–37 KB mobile,
  preloaded from the HTML and painted as a real `<img>` before JS runs).
  Keyframes (every 16th) load next so the full scroll range scrubs within
  about a second; remaining frames fill in nearest-first around the current
  scroll position with a 4–6 request concurrency cap, and pause when the tab
  is hidden. A visitor who never scrolls never downloads the whole sequence.
- **Deduplicated WebP frames**: 41–46 frames per sequence were exact
  duplicates; unique frames are encoded as 1600w WebP (desktop) and 960w
  WebP (phones, data-saver, 2G). Regenerate any time with
  `python3 scripts/optimize-frames.py` from the original JPGs.
- **No GSAP**: scroll scrubbing is a native rAF lerp with the same ~0.5 s
  catch-up feel. Canvas buffer is capped at source width (no invisible
  retina pixels), and frames are no longer all decoded into ImageBitmaps
  (that was up to ~2 GB of decoded bitmaps on mobile).
- **Section backgrounds** are CSS gradients instead of per-section WebGL
  canvases (`@paper-design/shaders-react` removed). The landing shader is
  code-split, starts on idle, and pauses off-screen / in hidden tabs.
- **Fonts**: only used weights load (Inter 300/400/600, Cormorant 300
  normal+italic) — 5 files instead of 12, same rendering.
- **Landing page**: card posters are lazy 640/960w WebP; model-route
  prefetch is off so the landing page doesn't download three pages of JS.
- **Caching**: `/frames/v2/*`, `/moto-frames/v2/*`, `/legend-frames/v2/*`
  and `/posters/*` ship `Cache-Control: public, max-age=31536000, immutable`
  (see `next.config.js`). Repeat visits load frames from cache. Ship a new
  frame cut as `/v3/` to bust it.
- Below-fold sections are code-split (`next/dynamic`, still SSR) so the
  hero hydrates first.

## Deploy

```bash
npm install
npm run build
npm start        # or deploy the folder to Vercel/Netlify as before
```

The original `car-main.zip` in Drive is untouched; this package simply does
not ship the duplicate raw folders or the old JPG frames.
