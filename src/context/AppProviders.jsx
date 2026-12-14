import { MotionProvider } from '@/components/motion';
import { AudioProvider } from '@/context/AudioContext';
import { AuthProvider } from '@/context/AuthContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { CompareProvider } from '@/context/CompareContext';

/**
 * Global application context providers wrapper.
 */
export function AppProviders({ children }) {
  return (
    <MotionProvider>
      <AudioProvider>
        <AuthProvider>
          <WishlistProvider>
            <CompareProvider>{children}</CompareProvider>
          </WishlistProvider>
        </AuthProvider>
      </AudioProvider>
    </MotionProvider>
  );
}
