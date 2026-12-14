import { useEffect, useState } from 'react';

/**
 * Tracks whether the viewport has scrolled past a threshold (for sticky glass nav).
 *
 * @param {number} [threshold=16]
 * @returns {boolean}
 */
export function useScrollPosition(threshold = 16) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > threshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  return isScrolled;
}
