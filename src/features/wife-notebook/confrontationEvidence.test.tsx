import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BoardString } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';
import { calculateConfrontationPreflight } from './confrontationEngine';
import { CONFRONTATION_LABELS, ConfrontationConfirmModal, getDeckTrackOffsetPct, resolveSwipeStep } from './components/ConfrontationConfirmModal';
import { case01 } from '../../data/cases';
import { loadCase } from '../case-runtime';
import { husbandFixture } from '../../tests/helpers/husbandFixture';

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
    const html = renderToStaticMarkup(<ConfrontationConfirmModal husbandName={husbandFixture.shortName} isOpen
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
    const html = renderToStaticMarkup(<ConfrontationConfirmModal husbandName={husbandFixture.shortName} isOpen
      suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Contact' }]} selectedSuspectId="suspect_01"
      preflight={{ ...calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges }), successRate }}
      onCancel={() => {}} onConfirmConfront={() => {}} />);
    expect(html).not.toContain('Tỉ lệ thành công');
    expect(html).not.toContain('role="progressbar"');
    expect(html).not.toMatch(/>\s*\d+%\s*</);
  });

  it('renders a darkroom dossier popup with Polaroid face-off, swipeable dark-mode evidence cards, and centered CTA', () => {
    const html = renderToStaticMarkup(<ConfrontationConfirmModal husbandName={husbandFixture.shortName} isOpen
      suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Contact' }]} selectedSuspectId="suspect_01"
      preflight={calculateConfrontationPreflight({ placedNodes: nodes, knowledgeGraph, activeEdges })}
      getSourceApp={() => ({ displayName: 'Zola', iconAsset: '/zola.svg', icon: () => null, themeGradient: '' })}
      onCancel={() => {}} onConfirmConfront={() => {}} />);
    expect(html).toContain('max-w-[560px]');
    expect(html).toContain('dossier-folder-sheet');
    expect(html).toContain('dossier-evidence-card');
    expect(html).not.toContain('dossier-paper-card');
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('data-swipe-surface=""');
    expect(html).toContain('1/2');
    expect(html).toContain('overflow-x-hidden');
    expect(html).not.toContain('FILE 01');
    expect(html).not.toContain('border-l-[6px]');
    expect(html).toContain('husband-01-dossier-portrait');
    expect(html).toContain('Chat');
    expect(html).toContain('Receipt');
    expect(html).toContain('Khớp danh tính');
    expect(html).not.toContain('Bằng chứng (');
    expect(html).not.toContain('manh mối');
    expect(html).toContain('Vào việc!');
    expect(html).toContain('Điều tra thêm');
    expect(html).not.toContain('underline');
    expect(html).not.toContain('TÔI BIẾT HẾT RỒI');
    const ctaMatch = html.match(/<button[^>]*data-testid="confrontation-confirm-cta"[\s\S]*?<\/button>/);
    expect(ctaMatch?.[0]).toContain('game-btn-primary');
    expect(ctaMatch?.[0]).not.toContain('#01');
    expect(ctaMatch?.[0]).not.toContain('<svg');
    expect(html).toContain('src="/zola.svg"');
    expect(html).toContain('width:128px;height:128px');
    expect(html).not.toContain('bg-white');
  });

  it('renders Step 1 as a horizontally swipeable cover-flow suspect dossier carousel with nav controls', () => {
    const html = renderToStaticMarkup(
      <ConfrontationConfirmModal
        isOpen
        husbandName={husbandFixture.shortName}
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

  it('computes swipe deck offsets and swipe step thresholds cleanly across edge cases', () => {
    expect(getDeckTrackOffsetPct(0, 1)).toBe(0);
    expect(getDeckTrackOffsetPct(0, 5)).toBe(0);
    expect(getDeckTrackOffsetPct(1, 5)).toBe(-100);
    expect(getDeckTrackOffsetPct(4, 5)).toBe(-400);

    expect(resolveSwipeStep(-10, 200)).toBe(0);
    expect(resolveSwipeStep(-40, 300)).toBe(1);
    expect(resolveSwipeStep(40, 300)).toBe(-1);
    expect(resolveSwipeStep(-22, 40)).toBe(1);
    expect(resolveSwipeStep(22, 40)).toBe(-1);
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
      edgeId: 'edge_order_name',
      sourceNodeId: 'node_record_ecommerce_order',
      targetNodeId: 'node_bridge_name',
      relationship: 'bridges_identity',
    };
    const eAlias: BoardString = {
      edgeId: 'edge_alias_phone',
      sourceNodeId: 'node_alias_01',
      targetNodeId: 'node_bridge_phone',
      relationship: 'bridges_identity',
    };

    const scenarios: Array<[BoardString[], number, boolean]> = [
      [[eAlias], 0, true],
      [[eAlias, ePhone], 33, true],
      [[eAlias, ePhone, eAlibi], 67, true],
      [[eAlias, ePhone, eAlibi, eName], 100, false],
    ];

    for (const [edges, expectedRate, expectsWarning] of scenarios) {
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
          husbandName={case01.husband.shortName}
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
      if (expectsWarning) {
        expect(html).toContain('Đối chất thất bại: mất 1 lượt.');
      } else {
        expect(html).not.toContain('Đối chất thất bại: mất 1 lượt.');
      }
    }
  });

  it('includes culprit alibi contradictions on ConfrontationConfirmModal without leaking to wrong suspects', () => {
    const alibiNodes: PlacedNode[] = [
      { nodeId: 'node_alias_01', type: 'alias', label: '0909 888 999', suspectId: 'suspect_01', x: 0, y: 0 },
      { nodeId: 'node_wife', type: 'record_clue', label: 'Vợ', sourceAppId: 'internet-messaging', x: 100, y: 0 },
      { nodeId: 'node_grap', type: 'record_clue', label: 'GrapCar · 42.000đ', sourceAppId: 'ride-hailing', x: 200, y: 0 },
      { nodeId: 'node_other', type: 'suspect', label: 'Hồng Emerald', suspectId: 'suspect_02', x: 300, y: 0 },
    ];
    const alibiEdge: BoardString = {
      edgeId: 'edge_l2_sg4_alibi',
      sourceNodeId: 'node_wife',
      targetNodeId: 'node_grap',
      relationship: 'contradicts_alibi',
    };

    const alibiGraph = { nodes: alibiNodes, evidence: [],
      edges: [{ ...alibiEdge, beatId: 'beat', relationship: 'contradicts_alibi' as const }] };
    const culpritPf = calculateConfrontationPreflight({
      knowledgeGraph: alibiGraph,
      placedNodes: alibiNodes,
      activeEdges: [alibiEdge],
      accusedSuspectId: 'suspect_01',
    });
    expect(culpritPf.verifiedStringsList[0].isConnectedToSuspect).toBe(true);
    expect(culpritPf.verifiedStringsList[0].relationshipLabel).toBe('Mâu thuẫn lời khai');

    const culpritHtml = renderToStaticMarkup(
      <ConfrontationConfirmModal
        isOpen
        husbandName={husbandFixture.shortName}
        levelNumber={2}
        suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Trần Kiều Oanh' }]}
        selectedSuspectId="suspect_01"
        preflight={culpritPf}
        onCancel={() => {}}
        onConfirmConfront={() => {}}
      />,
    );
    expect(culpritHtml).toContain('Mâu thuẫn lời khai');
    expect(culpritHtml).toContain('GrapCar · 42.000đ');

    const wrongPf = calculateConfrontationPreflight({
      knowledgeGraph: alibiGraph,
      placedNodes: alibiNodes,
      activeEdges: [alibiEdge],
      accusedSuspectId: 'suspect_02',
    });
    expect(wrongPf.verifiedStringsList[0].isConnectedToSuspect).toBe(false);
  });
});

describe('dossier lists every link that proves the accused', () => {
  const graphs = {
    level0: loadCase('case_00'),
    level1: { ...loadCase('case_01'), knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH },
    level2: loadCase('case_02'),
  };
  const run = (level: keyof typeof graphs, edgeIds: string[], accusedSuspectId: string, extraNodeIds: string[] = []) => {
    const caseConfig = graphs[level];
    const knowledgeGraph = caseConfig.knowledgeGraph!;
    const activeEdges = knowledgeGraph.edges
      .filter(item => edgeIds.includes(item.edgeId))
      .map(item => ({ ...item }));
    const nodeIds = new Set([...extraNodeIds, ...activeEdges.flatMap(item => [item.sourceNodeId, item.targetNodeId])]);
    // As on real cards, the order and the phone record print the number that ties them.
    const placedNodes = knowledgeGraph.nodes.filter(node => nodeIds.has(node.nodeId)).map(node => ({
      ...node, x: 0, y: 0,
      ...(node.sourceAppId === 'ecommerce' || node.sourceAppId === 'phone' ? { subtitle: '0988886677' } : {}),
    }));
    const preflight = calculateConfrontationPreflight({
      caseConfig, knowledgeGraph, activeEdges, placedNodes, accusedSuspectId,
    });
    return {
      preflight,
      listed: preflight.verifiedStringsList.filter(item => item.isConnectedToSuspect).map(item => item.id).sort(),
    };
  };
  const LEVEL_1_KEYS = ['edge_alibi_contradiction', 'edge_order_name', 'edge_order_phone'];
  // The "Khoa BE" call puts the culprit in the picker without being part of any key link.
  const call = ['node_record_phone_call'];

  it('Level 1: all three key links for the culprit, without changing the score', () => {
    const { listed, preflight } = run('level1', LEVEL_1_KEYS, 'suspect_01', call);
    expect(listed).toEqual(LEVEL_1_KEYS);
    expect(preflight.successRate).toBe(100);
    expect(preflight.potentialStars).toBe(3);
  });

  it('Level 1: a wrong suspect gets none of them', () => {
    expect(run('level1', LEVEL_1_KEYS, 'suspect_04', call).listed).toEqual([]);
  });

  it.each([
    [['edge_order_phone']],
    [['edge_order_name']],
    [['edge_order_phone', 'edge_alibi_contradiction']],
  ])('Level 1: a partial board lists exactly %j', edgeIds => {
    expect(run('level1', edgeIds, 'suspect_01', call).listed).toEqual([...edgeIds].sort());
  });

  it.each([
    ['level0', ['edge_l0_alias_identity', 'edge_l0_alibi_photo']],
    ['level2', ['edge_l2_sg1_mask', 'edge_l2_sg2_subaccount', 'edge_l2_sg3_gift', 'edge_l2_sg4_alibi']],
  ] as const)('%s: all key links for the culprit', (level, edgeIds) => {
    expect(run(level, [...edgeIds], 'suspect_01').listed).toEqual([...edgeIds].sort());
  });
});
