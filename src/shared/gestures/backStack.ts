import { useContext, useEffect, useRef } from 'react';
import { AppVisibilityContext } from '../ui/AppVisibilityContext';

interface BackEntry {
  isVisible: () => boolean;
  run: () => void;
}

/** Open layers in the order they opened. The last visible one owns the next Back press. */
const layers: BackEntry[] = [];

export function pushBackLayer(entry: BackEntry): () => void {
  layers.push(entry);
  return () => {
    const index = layers.indexOf(entry);
    if (index !== -1) layers.splice(index, 1);
  };
}

/** Closes the top visible layer. Returns false when nothing is open, so the caller can decide what Back means. */
export function runTopBackLayer(): boolean {
  for (let index = layers.length - 1; index >= 0; index--) {
    if (!layers[index].isVisible()) continue;
    layers[index].run();
    return true;
  }
  return false;
}

/**
 * Makes the browser or Android Back button close this layer while it is active.
 * Hidden apps stay mounted, so their layers are skipped but keep their place in the order.
 */
export function useBackLayer(active: boolean, onBack: () => void): void {
  const visible = useContext(AppVisibilityContext);
  const latest = useRef({ visible, onBack });
  latest.current = { visible, onBack };
  useEffect(() => {
    if (!active) return undefined;
    return pushBackLayer({
      isVisible: () => latest.current.visible,
      run: () => latest.current.onBack(),
    });
  }, [active]);
}
