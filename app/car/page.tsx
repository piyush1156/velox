import dynamic from 'next/dynamic';
import HeroAnimation from '@/components/HeroAnimation';

// Below-fold sections are code-split so the hero hydrates first; they are
// still server-rendered, so there is no layout shift or missing content.
const PerformanceSection = dynamic(() => import('@/components/PerformanceSection'));
const DesignSection = dynamic(() => import('@/components/DesignSection'));
const TechSection = dynamic(() => import('@/components/TechSection'));
const SpecsSection = dynamic(() => import('@/components/SpecsSection'));
const CTASection = dynamic(() => import('@/components/CTASection'));
const Footer = dynamic(() => import('@/components/Footer'));

export const metadata = {
  title: 'VELOX GT-X | Supercar',
  description: '750 HP. 0–60 in 2.8s. The VELOX GT-X redefines what a supercar can be.',
};

export default function CarPage() {
  return (
    <main>
      {/* First hero frame starts downloading with the HTML, before any JS. */}
      <link rel="preload" as="image" href="/frames/v2/mobile/000.webp" media="(max-width: 768px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/frames/v2/desktop/000.webp" media="(min-width: 769px)" fetchPriority="high" />
      <HeroAnimation />
      <PerformanceSection />
      <DesignSection />
      <TechSection />
      <SpecsSection />
      <CTASection />
      <Footer />
    </main>
  );
}
