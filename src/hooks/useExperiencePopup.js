import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  EXPERIENCE_POPUP_SESSION_KEY,
  OPEN_EXPERIENCE_EVENT,
  shouldAutoOpenExperience,
  triggerShowroomExperience,
  writeExperienceSeenFlag,
} from '@/lib/intro/experienceState';

export {
  EXPERIENCE_POPUP_SESSION_KEY,
  OPEN_EXPERIENCE_EVENT,
  shouldAutoOpenExperience,
  triggerShowroomExperience,
};

/**
 * Controls session-aware auto-launch and global manual replay for the
 * 360-degree Car & Bike Ignition Experience modal.
 */
export function useExperiencePopup(pathname = '/') {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(() =>
    shouldAutoOpenExperience({ pathname, prefersReducedMotion })
  );
  const [initialVehicleType, setInitialVehicleType] = useState(() =>
    pathname === '/bikes' ? 'bike' : 'car'
  );

  useEffect(() => {
    if (shouldAutoOpenExperience({ pathname, prefersReducedMotion })) {
      setInitialVehicleType(pathname === '/bikes' ? 'bike' : 'car');
      setIsOpen(true);
    }
  }, [pathname, prefersReducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenRequest = (event) => {
      const requestedType =
        event?.detail?.vehicleType === 'bike'
          ? 'bike'
          : event?.detail?.vehicleType === 'car'
            ? 'car'
            : pathname === '/bikes'
              ? 'bike'
              : 'car';
      setInitialVehicleType(requestedType);
      setIsOpen(true);
    };
    window.addEventListener(OPEN_EXPERIENCE_EVENT, handleOpenRequest);
    return () => window.removeEventListener(OPEN_EXPERIENCE_EVENT, handleOpenRequest);
  }, [pathname]);

  const closePopup = useCallback(() => {
    writeExperienceSeenFlag();
    setIsOpen(false);
  }, []);

  const openPopup = useCallback((type = 'car') => {
    setInitialVehicleType(type === 'bike' ? 'bike' : 'car');
    setIsOpen(true);
  }, []);

  return {
    isOpen,
    initialVehicleType,
    prefersReducedMotion,
    openPopup,
    closePopup,
  };
}
