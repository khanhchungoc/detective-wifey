import { case01 } from '../../../../data/cases';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { describeLink, LINK_NOTICES, restoreEdge, restorePositions } from './useBoardActions';
import { EvidenceCard } from '../board/EvidenceCard';
import { StringLayer } from '../board/StringLayer';
import { createEdgeBetweenNodes } from '../../evidenceEngine';
import type { PlacedNode } from '../../types';

const LEVEL_01_KNOWLEDGE_GRAPH = case01.knowledgeGraph!;

const graph = LEVEL_01_KNOWLEDGE_GRAPH;
const link = (a: string, b: string) => createEdgeBetweenNodes(graph, [], a, b).newEdge!;
const at = (nodeId: string, x: number, y: number): PlacedNode => ({ nodeId, type: 'record_clue', label: nodeId, x, y });

describe('link feedback', () => {
  it('answers a repeat and a non-key link, and marks a key link', () => {
    expect(describeLink(graph, [], null, true)).toEqual({ text: LINK_NOTICES.repeat });
    expect(describeLink(graph, [], link('a', 'b'), false)).toEqual({ text: LINK_NOTICES.noMatch });
    expect(describeLink(graph, [], link('node_record_ecommerce_order', 'node_bridge_phone'), false))
      .toEqual({ text: LINK_NOTICES.match, isMatch: true });
    expect(describeLink(graph, [], null, false)).toBeNull();
  });
});

describe('undo for cut and arrange', () => {
  it('adds a cut string back, but not twice for the same two cards', () => {
    const cut = link('a', 'b');
    expect(restoreEdge([], cut)).toEqual([cut]);
    const relinked = [link('b', 'a')];
    expect(restoreEdge(relinked, cut)).toBe(relinked);
  });

  it('puts earlier positions back and leaves newer cards alone', () => {
    const restored = restorePositions([at('a', 500, 500), at('new', 7, 8)], [at('a', 1, 2)]);
    expect(restored).toEqual([at('a', 1, 2), at('new', 7, 8)]);
  });
});

describe('board markup', () => {
  it('gives a card one keyboard button that holds no other button', () => {
    const html = renderToStaticMarkup(
      <EvidenceCard
        node={at('a', 0, 0)} tiltDeg={0} isSelected isDragging={false} isUnmasked={false}
        dragHandlers={{}} onPress={() => {}} onNavigateToSource={() => {}} onDelete={() => {}}
      />,
    );
    expect(html).toContain('<button type="button" aria-label="Thẻ manh mối: a" aria-pressed="true"');
    expect(html).toMatch(/aria-label="Thẻ manh mối: a"[^>]*><\/button>/);
  });

  it('draws the full string under the cards and only a faint copy over them', () => {
    const nodeMap = new Map([['a', at('a', 0, 0)], ['b', at('b', 300, 300)]]);
    const html = renderToStaticMarkup(
      <StringLayer svgRef={null} edges={[link('a', 'b')]} nodeMap={nodeMap} isKeyEdge={() => false} selectedEdgeId={null} onSelectEdge={() => {}} />,
    );
    expect(html).toMatch(/z-10.*data-edge-under.*stroke-opacity="0.85".*z-30.*data-edge-id.*stroke-opacity="0.3"/);
  });
});
