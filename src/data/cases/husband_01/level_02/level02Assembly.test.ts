import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCase, validateCaseConfig } from '../../../../features/case-runtime/caseRuntime';
import { buildLockscreenConfig } from '../../../../features/game-flow/gameFlowData';
import {
  advanceScriptedConfrontation,
  calculateConfrontationPreflight,
  createScriptedConfrontation,
  getKeyConnectionProgress,
  getSuspectsOnBoard,
} from '../../../../features/wife-notebook/confrontationEngine';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from '../../../../features/wife-notebook/corkboardState';
import { createEdgeBetweenNodes, evaluateBoard, evaluateUnmaskedSuspects, getStringLinks } from '../../../../features/wife-notebook/evidenceEngine';
import type { BoardString } from '../../../../shared/contracts/knowledge-graph';
import { CorkboardCanvas } from '../../../../features/wife-notebook/components/CorkboardCanvas';
import type { TaggedEvidenceItem } from '../../../../features/wife-notebook/types';
import { readPhotosData } from '../../../../apps/photos/data';
import { readAppData as readRideHailingData } from '../../../../apps/ride-hailing/data';
import { readAppData as readEmailData } from '../../../../apps/email/data';
import { readMessagingData } from '../../../../apps/internet-messaging/data';
import { readBankingData, bankingSubAccountChallenge, bankingVaultChallenge } from '../../../../apps/banking/bankingData';

describe('Level 2 (case_02 - Sugar Baby của Phú bà)', () => {
  it('loads and validates cleanly with 4 strikes, shared PIN (3010) on Photos, Zola & Banking sub-account, and 10/12 active apps', () => {
    const case02 = loadCase('case_02');
    expect(validateCaseConfig(case02).isValid).toBe(true);
    expect(case02.levelNumber).toBe(2);
    expect(case02.allowedStrikes).toBe(4);
    expect(case02.narrativeDate).toBe('2026-10-30');
    expect(case02.deviceMetadata.narrativeTime).toBe('23:10');
    expect(case02.groundTruth.verdict).toBe('sugar_relationship');
    expect(case02.groundTruth.wifeTitle).toBe('Khắc tinh Sugar Baby');
    expect(case02.grayedOutAppIds).toEqual(['professional-network', 'team-collaboration']);

    // Suspect 01 starts as an unsaved raw phone number until unmasked via GeeMail contract or Shopoo
    const suspect01 = case02.suspectPool.find((s) => s.suspectId === 'suspect_01');
    expect(suspect01?.displayName).toBe('Số lạ 0909 888 999');

    // Shared PIN (3010) guards Photos Hidden Album, Zola Hidden Chat, and Techcornbank Thẻ phụ
    expect(case02.lockChallenges).toHaveLength(3);
    expect(case02.lockChallenges[0]).toMatchObject({
      challengeId: 'lock_photos',
      targetType: 'album',
      targetId: 'album_hidden',
      lockType: 'numeric_pin',
      expectedAnswer: '3010',
    });
    expect(case02.lockChallenges[1]).toMatchObject({
      challengeId: 'lock_zola_chat',
      targetType: 'chat',
      targetId: 'thread_l2_oanh',
      lockType: 'numeric_pin',
      expectedAnswer: '3010',
    });
    expect(case02.lockChallenges[2]).toMatchObject({
      challengeId: 'lock_banking_sub',
      targetType: 'account',
      targetId: 'sub_account_02',
      lockType: 'numeric_pin',
      expectedAnswer: '3010',
    });

    const lockscreen = buildLockscreenConfig(case02);
    expect(lockscreen.passcode).toBeUndefined();
    expect(lockscreen.narrativeDate).toBe('Th 6, 30 thg 10');
  });

  it('keeps 0909 888 999 unsaved in Phone & Zola contacts and hides watch-price & sub-account messages in Zola otherThreads', () => {
    const case02 = loadCase('case_02');
    const phoneData = case02.appsData.phone as {
      calls: Array<{ callId: string; contactName?: string; phoneNumber?: string }>;
      contacts: Array<{ contactId?: string; displayName?: string; primaryPhone?: string }>;
    };
    expect(phoneData.contacts.some((c) => c.primaryPhone?.replace(/\s+/g, '') === '0909888999')).toBe(false);
    expect(phoneData.calls.some((c) => c.callId === 'call_l2_01' && c.phoneNumber === '0909 888 999')).toBe(true);

    const zolaData = readMessagingData(case02.appsData['internet-messaging']);
    expect(zolaData.threads?.some((t) => t.threadId === 'thread_l2_oanh')).toBe(false);
    expect(zolaData.contacts?.some((c) => c.phone?.replace(/\s+/g, '') === '0909888999')).toBe(false);
    const otherOanh = zolaData.otherThreads?.find((t) => t.threadId === 'thread_l2_oanh');
    expect(otherOanh).toBeDefined();
    expect(otherOanh?.contactName).toBe('0909 888 999');
    expect(otherOanh?.lockChallengeId).toBe('lock_zola_chat');
    expect(otherOanh?.systemBanner).toContain('24 giờ');

    const msg01 = otherOanh?.messages.find((m) => m.id === 'msg_l2_oanh_01');
    const msg04 = otherOanh?.messages.find((m) => m.id === 'msg_l2_oanh_04');
    expect(msg01?.text).toContain('tài khoản phụ');
    expect(msg04?.time).toBe('30/10 22:55');
    expect(msg04?.text).toContain('đừng để lộ giá chiếc đồng hồ');

    // No Hai Trieu watch SMS leak in Messages
    const smsData = case02.appsData.messages as { threads: Array<{ threadId: string }> };
    expect(smsData.threads.some((t) => t.threadId === 'thread_l2_sms_watch')).toBe(false);
  });

  it('matches GeeMail contract receiving STK 1903 8866 5522 with PIN-locked Techcornbank Thẻ phụ and replaces Hũ Quỹ Ngoài', () => {
    const case02 = loadCase('case_02');
    const emailData = readEmailData(case02.appsData.email);
    const contractMail = emailData.emails.find((m) => m.id === 'email_l2_01');
    expect(contractMail?.attachmentDocument).toBeDefined();
    expect(contractMail?.attachmentDocument?.nationalHeader).toContain('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM');
    expect(contractMail?.attachmentDocument?.documentNumber).toBe('HĐ-AP-2026-8386');
    expect(contractMail?.attachmentDocument?.partyA.representative).toContain('Trần Kiều Oanh');
    expect(contractMail?.attachmentDocument?.partyA.dob).toBe('30/10/1983');
    expect(contractMail?.attachmentDocument?.partyA.phone).toBe('0909 888 999');
    expect(contractMail?.attachmentDocument?.partyA.address).toContain('Indochina Plaza');
    expect(contractMail?.attachmentDocument?.partyB?.bankAccount).toBe('1903 8866 5522');
    expect(contractMail?.attachmentDocument?.partyB?.bankName).toContain('Techcornbank');
    expect(contractMail?.attachmentDocument?.contractValue).toContain('3.000.000đ/tháng');
    expect(contractMail?.attachmentDocument?.paymentTerms).toContain('1903 8866 5522');

    const banking = readBankingData(case02.appsData.banking)!;
    expect(banking.vaults.find((v) => v.id === 'vault_secret_02')).toBeUndefined();
    const babyVault = banking.vaults.find((v) => v.id === 'vault_l2_baby');
    expect(babyVault).toBeDefined();
    expect(babyVault?.currentAmount).toBe('5.000.000 đ');
    expect(babyVault?.lockChallengeId).toBeUndefined();
    expect(bankingVaultChallenge(case02, babyVault!)).toBeUndefined();

    const subAccount = banking.subAccounts.find((sub) => sub.id === 'sub_account_02');
    expect(subAccount).toBeDefined();
    expect(subAccount?.accountNumber).toBe(contractMail?.attachmentDocument?.partyB?.bankAccount);
    expect(subAccount?.maskedAccountNumber).toBe('1903****5522');
    expect(subAccount?.balance).toBe('16.700.000 đ');
    expect(subAccount?.lockChallengeId).toBe('lock_banking_sub');
    expect(subAccount?.clueRefId).toBe('CLUE-BANK-08');
    expect(subAccount?.transactions).toHaveLength(5);
    expect(subAccount?.transactions.filter((tx) => tx.clueRefId === 'CLUE-BANK-08')).toHaveLength(4);
    expect(bankingSubAccountChallenge(case02, subAccount!)).toMatchObject({
      challengeId: 'lock_banking_sub',
      targetType: 'account',
      targetId: 'sub_account_02',
    });

    const photosState = readPhotosData(case02.appsData.photos);
    expect(photosState.hiddenAlbumLocked).toBe(true);
    expect(photosState.lockChallengeId).toBe('lock_photos');
    const watchPhoto = photosState.photos.find((p) => p.id === 'photo_l2_watch_purchase');
    expect(watchPhoto).toBeDefined();
    expect(watchPhoto?.isHiddenAlbum).toBe(true);
    expect(watchPhoto?.highResUrl).toBeTruthy();
    expect(watchPhoto?.title).toContain('18.500.000đ');
  });

  it('exposes the 21:25 Zola OT video and Grap map routes to Indochina Plaza (19:00 & 22:55) without requiring Tim', () => {
    const case02 = loadCase('case_02');
    const grapData = readRideHailingData(case02.appsData['ride-hailing']);
    const outbound = grapData.trips.find((t) => t.id === 'trip_l2_01');
    const inbound = grapData.trips.find((t) => t.id === 'trip_l2_02');

    expect(outbound).toBeDefined();
    expect(outbound?.displayTime).toBe('19:00');
    expect(outbound?.route.stops.find((s) => s.kind === 'pickup')?.nodeId).toBe('dt_minhan');
    expect(outbound?.route.stops.find((s) => s.kind === 'dropoff')?.nodeId).toBe('iph_241');
    expect(outbound?.route.primaryLeg.points.length).toBeGreaterThanOrEqual(2);
    expect(outbound?.driverNote).toContain('Indochina Plaza');

    expect(inbound).toBeDefined();
    expect(inbound?.displayTime).toBe('22:55');
    expect(inbound?.route.stops.find((s) => s.kind === 'pickup')?.nodeId).toBe('iph_241');
    expect(inbound?.route.stops.find((s) => s.kind === 'dropoff')?.nodeId).toBe('an_binh');
    expect(inbound?.route.primaryLeg.points.length).toBeGreaterThanOrEqual(2);

    const zolaData = readMessagingData(case02.appsData['internet-messaging']);
    const wifeThread = zolaData.threads?.find((t) => t.threadId === 'thread_l2_wife');
    const videoMsg = wifeThread?.messages.find((m) => m.id === 'msg_l2_wife_video');
    expect(videoMsg).toBeDefined();
    expect(videoMsg?.type).toBe('video');
    expect(videoMsg?.videoAsset).toBe('office-server-clip');
    expect(videoMsg?.time).toContain('21:25');
    expect(videoMsg?.clueRefId).toBe('CLUE-ZOLA-13');
  });

  it('solves 4/4 key connections with the 6-card minimum path, supports OR for SG1 only, enforces strict GeeMail <-> Thẻ phụ for SG2, and avoids early spoilers', () => {
    const case02 = loadCase('case_02');
    const kg = case02.knowledgeGraph!;

    const proofsOf = (evidenceId: string) => kg.evidence.find(item => item.evidenceId === evidenceId)!.proofs
      .map(proof => kg.edges.find(edge => [edge.sourceNodeId, edge.targetNodeId].sort().join() === [...proof].sort().join())!.edgeId);
    expect(kg.evidence.filter(item => item.strength === 'undeniable').map(item => proofsOf(item.evidenceId))).toEqual([
      [
        'edge_l2_sg1_mask',
        'edge_l2_sg1_mask_shopoo',
        'edge_l2_sg1_mask_phone',
        'edge_l2_sg1_mask_phone_shopoo',
      ],
      ['edge_l2_sg2_subaccount'],
      ['edge_l2_sg3_gift'],
      ['edge_l2_sg4_alibi'],
    ]);

    const minimumTags: TaggedEvidenceItem[] = [
      {
        suspectId: 'tag_zola_oanh',
        displayName: '0909 888 999',
        sourceApp: 'internet-messaging',
        timestamp: 1,
        conversationId: 'thread_l2_oanh',
        messages: [{ recordId: 'msg_l2_oanh_04', text: 'Nhớ đừng để lộ giá chiếc đồng hồ chiều nay nhé' }],
        evidence: { caseId: 'case_02', recordId: 'thread_l2_oanh', conversationId: 'thread_l2_oanh', clueRefId: 'CLUE-ZOLA-12', title: '0909 888 999', snippet: 'tài khoản phụ' },
      },
      {
        suspectId: 'tag_email',
        displayName: 'Hợp đồng An Phát',
        sourceApp: 'email',
        timestamp: 2,
        evidence: { caseId: 'case_02', recordId: 'email_l2_01', clueRefId: 'CLUE-MAIL-01', title: 'HĐ-AP-2026-8386', snippet: 'STK 1903 8866 5522' },
      },
      {
        suspectId: 'tag_sub_account',
        displayName: 'Thẻ phụ Techcornbank',
        sourceApp: 'banking',
        timestamp: 3,
        evidence: { caseId: 'case_02', recordId: 'sub_account_02', clueRefId: 'CLUE-BANK-08', title: 'Thẻ phụ 1903 8866 5522', snippet: '+42.000.000đ' },
      },
      {
        suspectId: 'tag_watch',
        displayName: 'Ảnh đồng hồ',
        sourceApp: 'photos',
        timestamp: 4,
        evidence: { caseId: 'case_02', recordId: 'photo_l2_watch_purchase', clueRefId: 'CLUE-PHOT-WATCH-L2', title: 'Đồng hồ 18.5tr', snippet: '18.500.000đ' },
      },
      {
        suspectId: 'tag_zola_wife',
        displayName: 'Vợ',
        sourceApp: 'internet-messaging',
        timestamp: 5,
        conversationId: 'thread_l2_wife',
        messages: [{ recordId: 'msg_l2_wife_video', text: 'Anh đang ngồi OT đêm tới 11h đây này' }],
        evidence: { caseId: 'case_02', recordId: 'msg_l2_wife_video', conversationId: 'thread_l2_wife', clueRefId: 'CLUE-ZOLA-13', title: 'Vợ', snippet: 'OT đêm' },
      },
      {
        suspectId: 'tag_grap_notif',
        displayName: 'Chuyến Grap',
        sourceApp: 'ride-hailing',
        timestamp: 6,
        evidence: { caseId: 'case_02', recordId: 'notif-trip_l2_01', clueRefId: 'CLUE-GRAP-04', title: 'GrapCar', snippet: 'Indochina Plaza' },
      },
    ];

    const extraTags: TaggedEvidenceItem[] = [
      ...minimumTags,
      {
        suspectId: 'tag_shopoo',
        displayName: 'Đơn quà Shopoo',
        sourceApp: 'ecommerce',
        timestamp: 7,
        evidence: { caseId: 'case_02', recordId: 'order_l2_01', clueRefId: 'CLUE-POSH-07', title: 'Quà 20/10 Chị Oanh', snippet: '0909 888 999' },
      },
      {
        suspectId: 'tag_video',
        displayName: 'Video văn phòng',
        sourceApp: 'photos',
        timestamp: 8,
        evidence: { caseId: 'case_02', recordId: 'video_office_ot', clueRefId: 'CLUE-PHOT-VIDEO-OFFICE', title: 'Video 18:12', snippet: '18:12' },
      },
    ];

    const minNodes = deriveNodesFromTaggedEvidence(kg, minimumTags);
    const { placedNodes: minPlaced } = restoreCorkboardState(null, minNodes);
    expect(minPlaced.map((n) => n.nodeId)).toEqual([
      'node_l2_zola_oanh',
      'node_l2_email_contract',
      'node_l2_sub_account',
      'node_l2_photo_watch',
      'node_l2_zola_wife_video',
      'node_l2_grap_trip',
    ]);

    // Pinning Thẻ phụ + contract + watch + locked Zola before SG1 must NOT unmask Trần Kiều Oanh
    expect(evaluateUnmaskedSuspects(kg, [])).toEqual([]);
    const suspectsBeforeSg1 = getSuspectsOnBoard({
      placedNodes: minPlaced,
      caseConfig: case02,
      knowledgeGraph: kg,
      edges: [],
    });
    expect(suspectsBeforeSg1.find((s) => s.id === 'suspect_01')?.isUnmasked).toBe(false);
    expect(suspectsBeforeSg1.find((s) => s.id === 'suspect_01')?.displayName).toBe('Số lạ 0909 888 999 (Zola · Khác)');

    const allNodes = deriveNodesFromTaggedEvidence(kg, extraTags);
    const { placedNodes } = restoreCorkboardState(null, allNodes);
    const link = (a: string, b: string) =>
      createEdgeBetweenNodes(kg, [], a, b, placedNodes).newEdge!;
    const carried = (...strings: BoardString[]) =>
      strings.flatMap(string => getStringLinks(kg, string, placedNodes).map(edge => edge.edgeId));

    // SG2 is strict: Zola/Shopoo -> Thẻ phụ cannot form a canonical bridge
    expect(carried(link('node_l2_zola_oanh', 'node_l2_sub_account'))).toEqual([]);
    expect(carried(link('node_l2_shopoo_gift', 'node_l2_sub_account'))).toEqual([]);

    // Supporting yellow links never count toward the 4 key slots
    const supportingEdges = [
      link('node_l2_photo_watch', 'node_l2_sub_account'),
      link('node_l2_zola_wife_video', 'node_l2_photo_video'),
    ];
    expect(supportingEdges.every(string => carried(string).length > 0)).toBe(true);
    expect(evaluateBoard(kg, supportingEdges, placedNodes).redStringIds).toEqual([]);
    expect(getKeyConnectionProgress(supportingEdges, kg)).toEqual({
      verifiedCount: 0,
      requiredCount: 4,
    });
    // Video time plus original clip to Grap bridge into the video and Grap proof.
    expect(getKeyConnectionProgress([supportingEdges[1], link('node_l2_photo_video', 'node_l2_grap_trip')], kg).verifiedCount).toBe(1);

    // OR-group SG1: Shopoo <-> Zola OR GeeMail <-> Zola counts as 1/4 without double-counting
    const sg1ViaShopoo = link('node_l2_zola_oanh', 'node_l2_shopoo_gift');
    const sg1ViaEmail = link('node_l2_zola_oanh', 'node_l2_email_contract');
    expect(carried(sg1ViaShopoo)).toContain('edge_l2_sg1_mask_shopoo');
    expect(carried(sg1ViaEmail)).toContain('edge_l2_sg1_mask');
    expect(getKeyConnectionProgress([sg1ViaShopoo], kg)).toEqual({ verifiedCount: 1, requiredCount: 4 });
    expect(getKeyConnectionProgress([sg1ViaShopoo, sg1ViaEmail], kg)).toEqual({ verifiedCount: 1, requiredCount: 4 });

    // Unmasking happens once SG1 is connected (either variant)
    expect(evaluateUnmaskedSuspects(kg, [sg1ViaShopoo])).toContain('node_suspect_01');
    const suspectsAfterSg1 = getSuspectsOnBoard({
      placedNodes,
      caseConfig: case02,
      knowledgeGraph: kg,
      edges: [sg1ViaShopoo],
    });
    expect(suspectsAfterSg1.find((s) => s.id === 'suspect_01')?.isUnmasked).toBe(true);
    expect(suspectsAfterSg1.find((s) => s.id === 'suspect_01')?.displayName).toBe('Trần Kiều Oanh');

    // Minimum 4 smoking guns via GeeMail path
    const smokingGunEdges = [
      sg1ViaEmail,
      link('node_l2_email_contract', 'node_l2_sub_account'),
      link('node_l2_photo_watch', 'node_l2_zola_oanh'),
      link('node_l2_zola_wife_video', 'node_l2_grap_trip'),
    ];
    expect(carried(...smokingGunEdges)).toEqual([
      'edge_l2_sg1_mask',
      'edge_l2_sg2_subaccount',
      'edge_l2_sg3_gift',
      'edge_l2_sg4_alibi',
    ]);
    for (let i = 1; i <= 4; i++) {
      expect(getKeyConnectionProgress(smokingGunEdges.slice(0, i), kg)).toEqual({
        verifiedCount: i,
        requiredCount: 4,
      });
    }

    // Visual yarn check: a supporting string turns red once its group proves the question.
    const allEdges = [...supportingEdges, ...smokingGunEdges];
    const allHtml = renderToStaticMarkup(
      createElement(CorkboardCanvas, {
        placedNodes,
        edges: allEdges,
        verifiedKeyEdgeIds: evaluateBoard(kg, allEdges, placedNodes).redStringIds,
        viewport: { x: 0, y: 0, zoom: 1 },
        activePairing: { sourceNodeId: null },
        unmaskedSuspectIds: [],
        contradictionStringIds: [],
        selectedEdgeId: null,
        onSelectNode: () => {},
        onMoveNode: () => {},
        onSelectEdge: () => {},
        onNavigateToSource: () => {},
      }),
    );
    // Each string is drawn twice: in full under the cards and faintly over them.
    const red = evaluateBoard(kg, allEdges, placedNodes).redStringIds;
    expect(red).toEqual(expect.arrayContaining(smokingGunEdges.map(string => string.edgeId)));
    expect(allHtml.match(/stroke="#DC2626"/g)).toHaveLength(red.length * 2);
    expect(allHtml.match(/stroke="#FBBF24"/g) ?? []).toHaveLength((allEdges.length - red.length) * 2);

    // 4-beat confrontation succeeds using the Shopoo alternative edge for Beat 1 as well
    const shopooSolveEdges = [sg1ViaShopoo, ...smokingGunEdges.slice(1)];
    expect(getKeyConnectionProgress(shopooSolveEdges, kg)).toEqual({
      verifiedCount: 4,
      requiredCount: 4,
    });

    let state = createScriptedConfrontation({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: shopooSolveEdges,
      accusedSuspectId: 'suspect_01',
      currentStrikes: 4,
    })!;
    expect(state.phase).toBe('opening');

    state = advanceScriptedConfrontation(state, 'l2_choice_001', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    state = advanceScriptedConfrontation(state, 'l2_choice_003', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    state = advanceScriptedConfrontation(state, 'l2_choice_006', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    state = advanceScriptedConfrontation(state, 'l2_choice_009', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    state = advanceScriptedConfrontation(state, 'l2_choice_011', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    expect(state.phase).toBe('ending');
    expect(state.wifeTitle).toBe('Khắc tinh Sugar Baby');

    state = advanceScriptedConfrontation(state, 'l2_choice_013', { caseConfig: case02, knowledgeGraph: kg, activeEdges: shopooSolveEdges });
    expect(state.phase).toBe('resolved');
    expect(state.stars).toBe(3);
    expect(state.wifeTitle).toBe('Khắc tinh Sugar Baby');
  });

  it('derives accurate preflight relationship labels and includes culprit alibi contradictions for Level 2 confrontation', () => {
    const case02 = loadCase('case_02');
    const kg = case02.knowledgeGraph!;

    const fullTags: TaggedEvidenceItem[] = [
      {
        suspectId: 'tag_zola_oanh',
        displayName: '0909 888 999',
        sourceApp: 'internet-messaging',
        timestamp: 1,
        conversationId: 'thread_l2_oanh',
        messages: [{ recordId: 'msg_l2_oanh_04', text: 'Nhớ đừng để lộ giá chiếc đồng hồ chiều nay nhé' }],
        evidence: { caseId: 'case_02', recordId: 'thread_l2_oanh', conversationId: 'thread_l2_oanh', clueRefId: 'CLUE-ZOLA-12', title: '0909 888 999', snippet: 'tài khoản phụ' },
      },
      {
        suspectId: 'tag_phone_oanh',
        displayName: '0909 888 999',
        sourceApp: 'phone',
        timestamp: 2,
        evidence: { caseId: 'case_02', recordId: 'call_l2_01', clueRefId: 'CLUE-PHONE-02', title: '0909 888 999', snippet: 'Cuộc gọi đi · 48s' },
      },
      {
        suspectId: 'tag_email',
        displayName: 'Hợp đồng An Phát',
        sourceApp: 'email',
        timestamp: 3,
        evidence: { caseId: 'case_02', recordId: 'email_l2_01', clueRefId: 'CLUE-MAIL-01', title: 'Hợp đồng bảo trì VIP HĐ-AP-2026-8386 - An Phát Holdings', snippet: 'STK 1903 8866 5522' },
      },
      {
        suspectId: 'tag_sub_account',
        displayName: 'Thẻ phụ Techcornbank',
        sourceApp: 'banking',
        timestamp: 4,
        evidence: { caseId: 'case_02', recordId: 'sub_account_02', clueRefId: 'CLUE-BANK-08', title: 'Thẻ phụ Techcornbank (1903 8866 5522)', snippet: '+42.000.000đ' },
      },
      {
        suspectId: 'tag_watch',
        displayName: 'IMG_9805.HEIC',
        sourceApp: 'photos',
        timestamp: 5,
        evidence: { caseId: 'case_02', recordId: 'photo_l2_watch_purchase', clueRefId: 'CLUE-PHOT-WATCH-L2', title: 'IMG_9805.HEIC', snippet: '18.500.000đ' },
      },
      {
        suspectId: 'tag_zola_wife',
        displayName: 'Vợ',
        sourceApp: 'internet-messaging',
        timestamp: 6,
        conversationId: 'thread_l2_wife',
        messages: [{ recordId: 'msg_l2_wife_video', text: 'Anh đang ngồi OT đêm tới 11h đây này' }],
        evidence: { caseId: 'case_02', recordId: 'msg_l2_wife_video', conversationId: 'thread_l2_wife', clueRefId: 'CLUE-ZOLA-13', title: 'Vợ', snippet: 'OT đêm' },
      },
      {
        suspectId: 'tag_grap_notif',
        displayName: 'Chuyến Grap',
        sourceApp: 'ride-hailing',
        timestamp: 7,
        evidence: { caseId: 'case_02', recordId: 'notif-trip_l2_01', clueRefId: 'CLUE-GRAP-04', title: 'Hoàn thành GrapCar - 4 chỗ · 42.000đ', snippet: 'Indochina Plaza' },
      },
    ];

    const allNodes = deriveNodesFromTaggedEvidence(kg, fullTags);
    const { placedNodes } = restoreCorkboardState(null, allNodes);
    const link = (a: string, b: string) =>
      createEdgeBetweenNodes(kg, [], a, b, placedNodes).newEdge!;

    const watchSubaccountEdge = link('node_l2_photo_watch', 'node_l2_sub_account');
    expect(getStringLinks(kg, watchSubaccountEdge, placedNodes).map(edge => edge.relationship)).toContain('contradicts_alibi');

    const activeEdges = [
      link('node_l2_zola_oanh', 'node_l2_email_contract'),
      link('node_l2_email_contract', 'node_l2_sub_account'),
      link('node_l2_photo_watch', 'node_l2_zola_oanh'),
      link('node_l2_zola_wife_video', 'node_l2_grap_trip'),
      link('node_l2_zola_oanh', 'node_l2_phone_unknown'),
      watchSubaccountEdge,
    ];

    const preflight = calculateConfrontationPreflight({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges,
      placedNodes,
      taggedSuspects: fullTags,
      accusedSuspectId: 'suspect_01',
    });

    const trueLinkId = new Map(activeEdges.map(string =>
      [string.edgeId, getStringLinks(kg, string, placedNodes)[0].edgeId]));
    const labelById = Object.fromEntries(
      preflight.verifiedStringsList.map(item => [trueLinkId.get(item.id), item.relationshipLabel]),
    );
    expect(labelById).toEqual({
      edge_l2_sg1_mask: 'Khớp danh tính',
      edge_l2_sg2_subaccount: 'Khớp dòng tiền',
      edge_l2_sg3_gift: 'Mâu thuẫn lời khai',
      edge_l2_sg4_alibi: 'Mâu thuẫn lời khai',
      edge_l2_zola_phone: 'Trùng số liên hệ',
      edge_l2_watch_subaccount: 'Mâu thuẫn lời khai',
    });

    // All 6 verified bridges (including SG4 alibi contradiction) remain visible for Trần Kiều Oanh
    expect(preflight.verifiedStringsList.every(item => item.isConnectedToSuspect)).toBe(true);

    // Wrong suspect accusation must not expose culprit's alibi contradictions
    const wrongPreflight = calculateConfrontationPreflight({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges,
      placedNodes,
      taggedSuspects: fullTags,
      accusedSuspectId: 'suspect_02',
    });
    expect(wrongPreflight.isWrongSuspect).toBe(true);
    expect(wrongPreflight.verifiedStringsList.some(item => item.isConnectedToSuspect)).toBe(false);
  });
});
