# VELOX

A cinematic automotive website built around scroll-driven frame-sequence heroes for three machines:

- **GT-X** — twin-turbo V8 supercar (`/car`)
- **RS1** — inline-four superbike (`/moto`)
- **LX1** — hybrid V12 hypercar (`/legend`)

The landing page opens with a WebGL light-streak shader over the three model cards, and each model page plays a frame-by-frame hero animation as you scroll — doors rising, bodywork unfolding — followed by performance, design/engineering, technology and specification sections.

**Live:** https://car-main-future-inspire1.vercel.app

## Tech

- Next.js 14 (App Router) + React 18
- TypeScript
- Tailwind CSS
- Canvas frame-sequence rendering with progressive WebP streaming (mobile 960w / desktop 1600w), first-frame reveal and immutable asset caching for fast loads — see `SPEED-OPTIMIZATION.md`

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

> Note: the scroll-frame image sequences under `public/` (1,130 WebP frames, ~48 MB) are not included in this repository. The live site above serves the complete experience; locally the pages render without the frame heroes until those assets are added.
