import { calculateClueCardsCenter } from '../../graphEngine';
import { FOCUS_ZOOM } from '../../corkboardState';
import type { CorkboardViewport, PlacedNode } from '../../types';

/** How long the whole wall stays on screen before the camera flies to the clues. */
export const OPENING_BEAT_MS = 700;
/** Share of the board that must be on screen: it is mounted off-screen and slides in. */
const VISIBLE_RATIO = 0.98;
/** Card text stays near 12px at this zoom; a wider cluster is panned, not shrunk further. */
const MIN_READABLE_ZOOM = 0.9;
const CARD = { width: 210, height: 150 };
/** Screen space kept free around the centred cluster: twice the taller side (status bar plus the tools pill). */
const CHROME = { x: 24, y: 220 };
/** Board height under the status bar and the top pill: a card above this line is covered. */
const TOP_CHROME = 112;
/** Left strip owned by the swipe-back gesture. */
const SWIPE_BACK_EDGE_PX = 44;

type CardSize = (nodeId: string) => { width?: number; height?: number } | undefined;

export function frameClueCluster(
  nodes: PlacedNode[],
  getSize: CardSize,
  board: { width: number; height: number },
): CorkboardViewport {
  const boxes = nodes.map(node => {
    const size = getSize(node.nodeId);
    return {
      left: node.x,
      top: node.y,
      right: node.x + (size?.width || CARD.width),
      bottom: node.y + (size?.height || CARD.height),
    };
  });
  const width = Math.max(...boxes.map(b => b.right)) - Math.min(...boxes.map(b => b.left));
  const height = Math.max(...boxes.map(b => b.bottom)) - Math.min(...boxes.map(b => b.top));
  const fit = Math.min((board.width - CHROME.x) / width, (board.height - CHROME.y) / height);
  const zoom = Math.min(FOCUS_ZOOM, Math.max(MIN_READABLE_ZOOM, fit));
  const center = calculateClueCardsCenter(nodes, getSize);
  // A cluster too tall to centre starts under the top pill; the rest is reached by panning down.
  const y = height * zoom > board.height - TOP_CHROME * 2
    ? Math.min(...boxes.map(b => b.top)) + (board.height / 2 - TOP_CHROME) / zoom
    : center.y;
  return { x: center.x, y, zoom };
}

/**
 * Calls `onFly` once, `delayMs` after the board is on screen. A pointer on the board during that
 * beat calls `onCancel` instead. Returns the cleanup.
 */
export function watchOpeningBeat(
  board: HTMLElement,
  delayMs: number,
  onFly: () => void,
  onCancel: () => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let observer: IntersectionObserver | undefined;

  const disarm = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const stop = () => {
    disarm();
    observer?.disconnect();
    board.removeEventListener('pointerdown', handlePointer, true);
  };
  const arm = () => {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      stop();
      onFly();
    }, delayMs);
  };
  function handlePointer(event: PointerEvent) {
    if (timer === undefined) return;
    // Closing or swiping the notebook away is not a choice of view: the next opening gets the beat again.
    if ((event.target as Element).closest?.('.corkboard-close')) return;
    if (event.clientX - board.getBoundingClientRect().left <= SWIPE_BACK_EDGE_PX) return;
    stop();
    onCancel();
  }

  board.addEventListener('pointerdown', handlePointer, true);
  if (typeof IntersectionObserver === 'undefined') {
    arm();
  } else {
    observer = new IntersectionObserver(
      entries => {
        if (entries[entries.length - 1].intersectionRatio >= VISIBLE_RATIO) arm();
        else disarm();
      },
      { threshold: [0, VISIBLE_RATIO] },
    );
    observer.observe(board);
  }
  return stop;
}
