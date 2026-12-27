import dynamic from 'next/dynamic';
import MotoHero from '@/components/MotoHero';

// Below-fold sections are code-split so the hero hydrates first; they are
// still server-rendered, so there is no layout shift or missing content.
const MotoPerformance = dynamic(() => import('@/components/MotoPerformance'));
const MotoEngineering = dynamic(() => import('@/components/MotoEngineering'));
const MotoHeritage = dynamic(() => import('@/components/MotoHeritage'));
const MotoCTA = dynamic(() => import('@/components/MotoCTA'));
const MotoFooter = dynamic(() => import('@/components/MotoFooter'));

export const metadata = {
  title: 'VELOX RS1 | MotoRacing',
  description: '220 HP. 0–100 in 2.9s. The VELOX RS1 — born on the track, built for the limit.',
};

export default function MotoPage() {
  return (
    <main className="bg-[#080000]">
      {/* First hero frame starts downloading with the HTML, before any JS. */}
      <link rel="preload" as="image" href="/moto-frames/v2/mobile/000.webp" media="(max-width: 768px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/moto-frames/v2/desktop/000.webp" media="(min-width: 769px)" fetchPriority="high" />
      <MotoHero />
      <MotoPerformance />
      <MotoEngineering />
      <MotoHeritage />
      <MotoCTA />
      <MotoFooter />
    </main>
  );
}
