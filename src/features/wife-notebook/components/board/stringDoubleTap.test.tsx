import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react', async importOriginal => ({
  ...await importOriginal<typeof import('react')>(),
  useRef: (current: unknown) => ({ current }),
}));

import { StringLayer } from './StringLayer';
import type { PlacedNode } from '../../types';

type Props = { children?: unknown; 'data-edge-id'?: string; onClick?: (e: unknown) => void };

function findString(node: unknown, edgeId: string): Props | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findString(child, edgeId);
      if (match) return match;
    }
    return null;
  }
  const props = (node as ReactElement<Props> | null)?.props;
  if (!props) return null;
  return props['data-edge-id'] === edgeId ? props : findString(props.children, edgeId);
}

const at = (nodeId: string, x: number): PlacedNode => ({ nodeId, type: 'record_clue', label: nodeId, x, y: 0 });
const onSelectEdge = vi.fn();
const onCutEdge = vi.fn();

function tapper() {
  const tree = StringLayer({
    svgRef: null,
    edges: [
      { edgeId: 'e1', sourceNodeId: 'a', targetNodeId: 'b' },
      { edgeId: 'e2', sourceNodeId: 'b', targetNodeId: 'c' },
    ] as Parameters<typeof StringLayer>[0]['edges'],
    nodeMap: new Map([['a', at('a', 0)], ['b', at('b', 300)], ['c', at('c', 600)]]),
    isKeyEdge: edge => edge.edgeId === 'e2',
    selectedEdgeId: null,
    onSelectEdge,
    onCutEdge,
  });
  return (edgeId: string) => findString(tree, edgeId)!.onClick!({ stopPropagation() {}, clientX: 100, clientY: 100 });
}

describe('double tap on a string', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => vi.useRealTimers());

  it('selects on one tap', () => {
    tapper()('e1');
    expect(onSelectEdge).toHaveBeenCalledWith('e1');
    expect(onCutEdge).not.toHaveBeenCalled();
  });

  it('cuts on two quick taps, for neutral and red strings', () => {
    const tap = tapper();
    for (const edgeId of ['e1', 'e2']) {
      tap(edgeId);
      vi.advanceTimersByTime(150);
      tap(edgeId);
    }
    expect(onCutEdge.mock.calls).toEqual([['e1'], ['e2']]);
  });

  it('does not cut on two slow taps or taps on two different strings', () => {
    const tap = tapper();
    tap('e1');
    vi.advanceTimersByTime(600);
    tap('e1');
    tap('e2');
    expect(onCutEdge).not.toHaveBeenCalled();
    expect(onSelectEdge).toHaveBeenCalledTimes(3);
  });
});
