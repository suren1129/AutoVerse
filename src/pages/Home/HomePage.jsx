import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { CinematicIntro } from '@/components/home/CinematicIntro';
import { HeroSection } from '@/components/home/HeroSection';
import { DiscoverySection } from '@/components/home/DiscoverySection';
import { FeaturedVehiclesSection } from '@/components/home/FeaturedVehiclesSection';
import { TrendingSection } from '@/components/home/TrendingSection';
import { CompareShowcase } from '@/components/home/CompareShowcase';
import { AdvisorSection } from '@/components/home/AdvisorSection';
import { ScrollShowcaseSection } from '@/components/home/ScrollShowcaseSection';
import { ToolsSection } from '@/components/home/ToolsSection';
import { FinalCTASection } from '@/components/home/FinalCTASection';
import { RevealOnScroll } from '@/components/motion';
import { useAuth } from '@/hooks/useAuth';
import { useCinematicIntro } from '@/hooks/useCinematicIntro';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { triggerShowroomExperience } from '@/hooks/useExperiencePopup';
import { ROUTES } from '@/constants/navigation';

export function HomePage() {
  useDocumentTitle('', {
    description:
      'AutoVerse is an Indian-market automotive discovery platform—explore cars and motorcycles, compare specifications, calculate ownership costs, and consult the AI Vehicle Advisor.',
    canonicalPath: '/',
  });

  const { isAuthenticated, authLoading } = useAuth();
  const { hash } = useLocation();
  const {
    introActive,
    scene,
    runId,
    isCompactViewport,
    skipIntro,
  } = useCinematicIntro({ disabled: true });

  useEffect(() => {
    if (!hash || isAuthenticated) return;
    const id = hash.replace(/^#/, '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash, isAuthenticated]);

  // Authenticated users go directly into Cars discovery instead of the landing page
  if (!authLoading && isAuthenticated) {
    return <Navigate to={ROUTES.CARS} replace />;
  }

  return (
    <>
      <CinematicIntro
        active={introActive}
        scene={scene}
        runId={runId}
        compact={isCompactViewport}
        onSkip={skipIntro}
      />

      <div id="overview" className="scroll-mt-20">
        <HeroSection
          introActive={introActive}
          onReplayIntro={() => triggerShowroomExperience({ vehicleType: 'car' })}
        />
      </div>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <div id="showroom" className="scroll-mt-20">
          <DiscoverySection />
        </div>
      </RevealOnScroll>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <div id="featured" className="scroll-mt-20">
          <FeaturedVehiclesSection />
        </div>
      </RevealOnScroll>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <TrendingSection />
      </RevealOnScroll>

      {/* Dedicated Phase 4 GSAP ScrollTrigger Showcase */}
      <ScrollShowcaseSection />

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <div id="compare-preview" className="scroll-mt-20">
          <CompareShowcase />
        </div>
      </RevealOnScroll>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <div id="advisor-preview" className="scroll-mt-20">
          <AdvisorSection />
        </div>
      </RevealOnScroll>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <div id="tools-preview" className="scroll-mt-20">
          <ToolsSection />
        </div>
      </RevealOnScroll>

      <RevealOnScroll preset="subtleFade" amount={0.08}>
        <FinalCTASection />
      </RevealOnScroll>
    </>
  );
}

export default HomePage;
