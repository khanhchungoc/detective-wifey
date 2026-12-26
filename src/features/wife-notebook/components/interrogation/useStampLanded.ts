import { useEffect, useState } from 'react';

/** Time for the verdict stamp to hit the paper before anything else pops up. */
const STAMP_LAND_MS = 900;

export function useStampLanded(isStamping: boolean, prefersReducedMotion: boolean): boolean {
  const [hasLanded, setHasLanded] = useState(false);
  useEffect(() => {
    if (!isStamping) {
      setHasLanded(false);
      return undefined;
    }
    const timer = setTimeout(() => setHasLanded(true), STAMP_LAND_MS);
    return () => clearTimeout(timer);
  }, [isStamping]);
  return isStamping && (prefersReducedMotion || hasLanded);
}
