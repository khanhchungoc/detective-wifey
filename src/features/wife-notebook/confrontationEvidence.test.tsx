import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BoardString } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';
import { calculateConfrontationPreflight } from './confrontationEngine';
import { CONFRONTATION_LABELS, ConfrontationConfirmModal } from './components/ConfrontationConfirmModal';
import { case01 } from '../../data/cases';

const LEVEL_01_KNOWLEDGE_GRAPH = case01.knowledgeGraph!;

const nodes: PlacedNode[] = [
  { nodeId: 'suspect', type: 'alias', label: 'Contact', suspectId: 'suspect_01', x: 0, y: 0 },
  { nodeId: 'chat', type: 'record_clue', label: 'Chat', sourceAppId: 'internet-messaging', messages: [{ recordId: 'm1', text: 'Pinned message content' }], x: 0, y: 0 },
  { nodeId: 'receipt', type: 'record_clue', label: 'Receipt', subtitle: 'Pinned receipt content', x: 0, y: 0 },
  { nodeId: 'unverified', type: 'record_clue', label: 'Unverified', suspectId: 'suspect_01', x: 0, y: 0 },
  { nodeId: 'unrelated', type: 'record_clue', label: 'Unrelated', clueRefId: 'real-clue', x: 0, y: 0 },
  { nodeId: 'other', type: 'suspect', label: 'Other', suspectId: 'other', x: 0, y: 0 },
];
const edge = (sourceNodeId: string, targetNodeId: string): BoardString => ({
  edgeId: `${sourceNodeId}-${targetNodeId}`, sourceNodeId, targetNodeId,
  relationship: 'bridges_identity',
});
// The true links: every other string on these boards is a guess.
const knowledgeGraph = {
  nodes, evidence: [],
  edges: [edge('suspect', 'chat'), edge('receipt', 'chat'), edge('other', 'unrelated'), edge('node_901', 'missing_phone_node'),
    edge('node_901', 'chat_reply')].map(item => ({ ...item, beatId: 'beat', relationship: 'bridges_identity' as const })),
};
const activeEdges = [edge('suspect', 'chat'), edge('receipt', 'chat'),
  edge('suspect', 'unverified'), edge('other', 'unrelated'), edge('suspect', 'unrelated')];

describe('confrontation evidence review', () => {
  it('includes all verified paths in either direction, excluding unverified and unrelated clues', () => {
    const result = calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges });
    expect(result.verifiedCluesList.map(clue => clue.title)).toEqual(['Chat', 'Receipt']);
    expect(result.verifiedCluesList.map(clue => clue.snippet)).toEqual(['Pinned message content', 'Pinned receipt content']);
    expect(calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges: [] }).verifiedCluesList).toEqual([]);
    expect(calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges,
      accusedSuspectId: 'other' }).verifiedCluesList.map(clue => clue.title)).toEqual(['Unrelated']);
  });

  it('regrades saved strings from the graph, whatever id or flag was saved', () => {
    const saved = { ...edge('suspect', 'chat'), edgeId: 'custom_edge_1', isCanonical: false };
    expect(calculateConfrontationPreflight({ placedNodes: nodes, activeEdges: [saved], knowledgeGraph })
      .verifiedCluesList.map(clue => clue.title)).toEqual(['Chat']);
    const forged = { ...edge('suspect', 'unverified'), edgeId: 'suspect-chat', isCanonical: true };
    expect(calculateConfrontationPreflight({ placedNodes: nodes, activeEdges: [forged], knowledgeGraph })
      .verifiedCluesList).toEqual([]);
  });

  it.each([null, 'suspect_01', 'removed-suspect'])('never reveals a preflight identity without a pinned suspect (selection: %s)', selectedSuspectId => {
    const preflight = calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges });
    const html = renderToStaticMarkup(<ConfrontationConfirmModal isOpen
      preflight={{ ...preflight, accusedSuspectName: 'HIDDEN_CULPRIT' }}
      suspectsOnBoard={[]} selectedSuspectId={selectedSuspectId}
      onCancel={() => {}} onConfirmConfront={vi.fn()} />);
    expect(html).toContain('Chưa có nghi phạm');
    expect(html).toContain('Điều tra thêm');
    expect(html).not.toContain('underline');
    expect(html).not.toContain('HIDDEN_CULPRIT');
    for (const label of CONFRONTATION_LABELS) expect(html).not.toContain(label.toLocaleUpperCase('vi') + '!');
    expect(html).not.toContain('Pinned message content');
  });

  it.each([0, 45, 90, 100])('does not render the conviction progress bar for rate %s', successRate => {
    const html = renderToStaticMarkup(<ConfrontationConfirmModal isOpen
      suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Contact' }]} selectedSuspectId="suspect_01"
      preflight={{ ...calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges }), successRate }}
      onCancel={() => {}} onConfirmConfront={() => {}} />);
    expect(html).not.toContain('Tỉ lệ thành công');
    expect(html).not.toContain('role="progressbar"');
    expect(html).not.toMatch(/>\s*\d+%\s*</);
  });

  it('renders Step 1 as a horizontally swipeable cover-flow suspect dossier carousel with nav controls', () => {
    const html = renderToStaticMarkup(
      <ConfrontationConfirmModal
        isOpen
       
        suspectsOnBoard={[
          { id: 'suspect_01', displayName: 'Trần Kiều Oanh', isUnmasked: true, alias: 'Số lạ 0909', unmaskedEvidenceHint: 'Khớp dữ liệu nhận diện' },
          { id: 'suspect_02', displayName: 'Hồng Emerald' },
        ]}
        selectedSuspectId={null}
        preflight={calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges })}
        onCancel={() => {}}
        onConfirmConfront={() => {}}
      />,
    );
    expect(html).toContain('data-swipe-surface=""');
    expect(html).toContain('aria-label="Hồ sơ nghi phạm"');
    expect(html).toContain('aria-label="Nghi phạm trước"');
    expect(html).toContain('aria-label="Nghi phạm tiếp theo"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('HỒ SƠ #01');
    expect(html).toContain('HỒ SƠ #02');
    expect(html).toContain('data-suspect-polaroid="suspect_01"');
    expect(html).toContain('data-suspect-polaroid="suspect_02"');
  });

  it('ignores dangling canonical edges to unplaced nodes and does not leak culprit aliases to wrong suspects', () => {
    const partialNodes: PlacedNode[] = [
      { nodeId: 'node_901', type: 'alias', label: 'Anh Tuấn Thợ Điện', sourceAppId: 'internet-messaging',
        messages: [{ recordId: 'm1', text: 'Tin nhắn bình thường' }], x: 0, y: 0 },
      { nodeId: 'chat_reply', type: 'record_clue', label: 'Chat', sourceAppId: 'internet-messaging',
        messages: [{ recordId: 'm2', text: 'Nội dung khác' }], x: 100, y: 0 },
      { nodeId: 'other', type: 'suspect', label: 'Lan Anh Kế Toán', suspectId: 'suspect_04', x: 200, y: 0 },
    ];
    const danglingEdge = edge('node_901', 'missing_phone_node');
    const culpritPf = calculateConfrontationPreflight({
      placedNodes: partialNodes,
      knowledgeGraph,
      activeEdges: [danglingEdge],
      accusedSuspectId: 'suspect_01',
    });
    expect(culpritPf.verifiedCluesList).toEqual([]);

    const wrongSuspectPf = calculateConfrontationPreflight({
      placedNodes: partialNodes,
      knowledgeGraph,
      activeEdges: [edge('node_901', 'chat_reply')],
      accusedSuspectId: 'suspect_04',
    });
    expect(wrongSuspectPf.isWrongSuspect).toBe(true);
    expect(wrongSuspectPf.verifiedCluesList).toEqual([]);
  });

  it('never hits 100% in scripted Level 1 until all 3 required smoking guns are connected', () => {
    const ePhone: BoardString = {
      edgeId: 'edge_order_phone',
      sourceNodeId: 'node_record_ecommerce_order',
      targetNodeId: 'node_bridge_phone',
      relationship: 'bridges_identity',
    };
    const eAlibi: BoardString = {
      edgeId: 'edge_alibi_contradiction',
      sourceNodeId: 'node_record_wife_alibi',
      targetNodeId: 'node_record_bank_receipt',
      relationship: 'contradicts_alibi',
    };
    const eName: BoardString = {
      edgeId: 'edge_one_month',
      sourceNodeId: 'node_record_gift_card',
      targetNodeId: 'node_record_one_month',
      relationship: 'occurred_at',
    };
    const eAlias: BoardString = {
      edgeId: 'edge_alias_phone',
      sourceNodeId: 'node_alias_01',
      targetNodeId: 'node_bridge_phone',
      relationship: 'bridges_identity',
    };

    const scenarios: Array<[BoardString[], number]> = [
      [[eAlias], 0],
      [[eAlias, ePhone], 33],
      [[eAlias, ePhone, eAlibi], 67],
      [[eAlias, ePhone, eAlibi, eName], 100],
    ];

    for (const [edges, expectedRate] of scenarios) {
      const preflight = calculateConfrontationPreflight({
        caseConfig: case01,
        knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
        activeEdges: edges,
        accusedSuspectId: 'suspect_01',
      });
      expect(preflight.successRate).toBe(expectedRate);
      expect(preflight.potentialStars).toBe(expectedRate === 100 ? 3 : 0);

      const html = renderToStaticMarkup(
        <ConfrontationConfirmModal
          isOpen
          levelNumber={case01.levelNumber}
          suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Nguyễn Thị Thu Hương' }]}
          selectedSuspectId="suspect_01"
          preflight={preflight}
          onCancel={() => {}}
          onConfirmConfront={() => {}}
        />,
      );
      expect(html).not.toContain('Tỉ lệ thành công');
      expect(html).not.toContain('role="progressbar"');
    }
  });
});
