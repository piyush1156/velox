import dynamic from 'next/dynamic';
import LegendHero from '@/components/LegendHero';

// Below-fold sections are code-split so the hero hydrates first; they are
// still server-rendered, so there is no layout shift or missing content.
const LegendPerformance = dynamic(() => import('@/components/LegendPerformance'));
const LegendDesign = dynamic(() => import('@/components/LegendDesign'));
const LegendCTA = dynamic(() => import('@/components/LegendCTA'));
const LegendFooter = dynamic(() => import('@/components/LegendFooter'));

export const metadata = {
  title: 'VELOX LX1 | Hypercar',
  description: '1200 HP. 0–60 in 1.9s. The VELOX LX1 — 25 units. A legend built for those who demand the absolute.',
};

export default function LegendPage() {
  return (
    <main className="bg-[#04030a]">
      {/* First hero frame starts downloading with the HTML, before any JS. */}
      <link rel="preload" as="image" href="/legend-frames/v2/mobile/000.webp" media="(max-width: 768px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/legend-frames/v2/desktop/000.webp" media="(min-width: 769px)" fetchPriority="high" />
      <LegendHero />
      <LegendPerformance />
      <LegendDesign />
      <LegendCTA />
      <LegendFooter />
    </main>
  );
}
