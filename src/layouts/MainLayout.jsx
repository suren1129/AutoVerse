import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { CompareTray } from '@/components/vehicles/CompareTray';
import { AudioControls } from '@/components/audio';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ShowroomExperienceModal } from '@/components/intro/ShowroomExperienceModal';
import { useExperiencePopup } from '@/hooks/useExperiencePopup';

/**
 * Primary application shell wrapping all standard AutoVerse routes.
 * Includes route-level scroll restoration and resilient ErrorBoundary recovery.
 */
export function MainLayout() {
  const { pathname } = useLocation();
  const {
    isOpen: experienceOpen,
    initialVehicleType,
    prefersReducedMotion,
    closePopup: closeExperiencePopup,
  } = useExperiencePopup(pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="flex min-h-svh flex-col bg-[var(--av-bg-void)] text-[var(--av-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--av-radius-sm)] focus:bg-[var(--av-accent-blue)] focus:text-white focus:text-sm"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        <ErrorBoundary resetKey={pathname} variant="route">
          <Outlet />
        </ErrorBoundary>
      </main>

      <CompareTray />
      <AudioControls />
      <ShowroomExperienceModal
        isOpen={experienceOpen}
        initialVehicleType={initialVehicleType}
        prefersReducedMotion={prefersReducedMotion}
        onClose={closeExperiencePopup}
      />
      <Footer />
    </div>
  );
}
