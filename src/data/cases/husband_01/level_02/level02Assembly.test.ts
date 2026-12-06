import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCase, validateCaseConfig } from '../../../../features/case-runtime/caseRuntime';
import { buildLockscreenConfig } from '../../../../features/game-flow/gameFlowData';
import {
  advanceScriptedConfrontation,
  createScriptedConfrontation,
  getKeyConnectionProgress,
  getVerifiedKeyEdgeIds,
} from '../../../../features/wife-notebook/confrontationEngine';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from '../../../../features/wife-notebook/corkboardState';
import { createEdgeBetweenNodes } from '../../../../features/wife-notebook/graphEngine';
import { CorkboardCanvas } from '../../../../features/wife-notebook/components/CorkboardCanvas';
import type { TaggedEvidenceItem } from '../../../../features/wife-notebook/types';
import { readPhotosData } from '../../../../apps/photos/data';
import { readAppData as readRideHailingData } from '../../../../apps/ride-hailing/data';
import { readAppData as readTimData } from '../../../../apps/team-collaboration/data';
import { readAppData as readEmailData } from '../../../../apps/email/data';
import { readMessagingData } from '../../../../apps/internet-messaging/data';
import { readBankingData, bankingVaultChallenge } from '../../../../apps/banking/bankingData';

describe('Level 2 (case_02 - Sugar Baby của Phú bà)', () => {
  it('loads and validates cleanly with 4 strikes, shared PIN (3010) on Photos Hidden Album & Zola Hidden Chat, and 11/12 active apps', () => {
    const case02 = loadCase('case_02');
    expect(validateCaseConfig(case02).isValid).toBe(true);
    expect(case02.levelNumber).toBe(2);
    expect(case02.allowedStrikes).toBe(4);
    expect(case02.narrativeDate).toBe('2026-10-30');
    expect(case02.deviceMetadata.narrativeTime).toBe('23:10');
    expect(case02.groundTruth.verdict).toBe('sugar_relationship');
    expect(case02.groundTruth.wifeTitle).toBe('Khắc tinh Sugar Baby');
    expect(case02.grayedOutAppIds).toEqual(['professional-network']);

    // Suspect 01 starts as an unsaved raw phone number until unmasked via GeeMail contract
    const suspect01 = case02.suspectPool.find((s) => s.suspectId === 'suspect_01');
    expect(suspect01?.displayName).toBe('Số lạ 0909 888 999');

    // Shared PIN (3010) guards Photos Hidden Album & Zola Hidden Chat, not the outer lockscreen
    expect(case02.lockChallenges).toHaveLength(2);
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
    const lockscreen = buildLockscreenConfig(case02);
    expect(lockscreen.passcode).toBeUndefined();
    expect(lockscreen.narrativeDate).toBe('Th 6, 30 thg 10');
  });

  it('keeps 0909 888 999 unsaved in Phone & Zola contacts and hides chat in Zola otherThreads', () => {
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

    // No Hai Trieu watch SMS leak in Messages
    const smsData = case02.appsData.messages as { threads: Array<{ threadId: string }> };
    expect(smsData.threads.some((t) => t.threadId === 'thread_l2_sms_watch')).toBe(false);
  });

  it('includes the official Vietnamese administrative contract in GeeMail and luxury watch photo in Hidden Album', () => {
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

    const photosState = readPhotosData(case02.appsData.photos);
    expect(photosState.hiddenAlbumLocked).toBe(true);
    expect(photosState.lockChallengeId).toBe('lock_photos');
    const watchPhoto = photosState.photos.find((p) => p.id === 'photo_l2_watch_purchase');
    expect(watchPhoto).toBeDefined();
    expect(watchPhoto?.isHiddenAlbum).toBe(true);
    expect(watchPhoto?.highResUrl).toBeTruthy();
    expect(watchPhoto?.title).toContain('18.500.000đ');
  });

  it('exposes the 18:12 original video vs 21:25 Zola forced video contradiction', () => {
    const case02 = loadCase('case_02');
    const photosState = readPhotosData(case02.appsData.photos);
    const officeVideo = photosState.photos.find((p) => p.id === 'video_office_ot');
    expect(officeVideo).toBeDefined();
    expect(officeVideo?.isVideo).toBe(true);
    expect(officeVideo?.timestamp).toContain('18:12');
    expect(officeVideo?.videoUrl).toBeTruthy();
    expect(officeVideo?.frames?.some((f) => f.atSec === 8 && f.caption?.includes('18:12'))).toBe(true);

    const zolaData = readMessagingData(case02.appsData['internet-messaging']);
    const wifeThread = zolaData.threads?.find((t) => t.threadId === 'thread_l2_wife');
    expect(wifeThread?.messages[0]?.text).toContain('quay cho em cái video');
    const videoMsg = wifeThread?.messages.find((m) => m.id === 'msg_l2_wife_video');
    expect(videoMsg).toBeDefined();
    expect(videoMsg?.type).toBe('video');
    expect(videoMsg?.videoAsset).toBe('office-server-clip');
    expect(videoMsg?.time).toContain('21:25');
  });

  it('resolves Grap map routes to Indochina Plaza · 241 Xuân Thủy (19:00 & 22:55) and Tim #server-ops 18:05', () => {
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

    const timData = readTimData(case02.appsData['team-collaboration']);
    const serverOps = timData.channels.find((c) => c.id === 'ch_server_ops');
    expect(serverOps?.messages.some((m) => m.sender === 'Nam Dev' && m.time.includes('18:05'))).toBe(true);
    expect(serverOps?.messages.some((m) => m.text.includes('Ok ông'))).toBe(true);
  });

  it('keeps the 32.000.000 đ Techcornbank vault unlocked and completes the 4-beat confrontation with Khắc tinh Sugar Baby', () => {
    const case02 = loadCase('case_02');
    const banking = readBankingData(case02.appsData.banking);
    const secretVault = banking?.vaults.find((v) => v.id === 'vault_secret_02');
    expect(secretVault?.currentAmount).toBe('32.000.000 đ');
    expect(secretVault?.deposits).toHaveLength(3);
    expect(secretVault?.lockChallengeId).toBeUndefined();
    expect(bankingVaultChallenge(case02, secretVault!)).toBeUndefined();

    const kg = case02.knowledgeGraph!;
    expect(kg.requiredSmokingGunEdgeIds).toEqual([
      'edge_l2_sg1_mask',
      'edge_l2_sg2_vault',
      'edge_l2_sg3_gift',
      'edge_l2_sg4_alibi',
    ]);

    const allSmokingGuns = kg.edges.filter((e) => e.isSmokingGun);
    let state = createScriptedConfrontation({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
      accusedSuspectId: 'suspect_01',
      currentStrikes: 4,
    })!;
    expect(state.phase).toBe('opening');

    state = advanceScriptedConfrontation(state, 'l2_choice_001', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    state = advanceScriptedConfrontation(state, 'l2_choice_003', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    state = advanceScriptedConfrontation(state, 'l2_choice_006', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    state = advanceScriptedConfrontation(state, 'l2_choice_009', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    state = advanceScriptedConfrontation(state, 'l2_choice_011', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(state.phase).toBe('ending');
    expect(state.wifeTitle).toBe('Khắc tinh Sugar Baby');

    state = advanceScriptedConfrontation(state, 'l2_choice_013', { caseConfig: case02, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(state.phase).toBe('resolved');
    expect(state.stars).toBe(3);
    expect(state.wifeTitle).toBe('Khắc tinh Sugar Baby');
  });

  it('keeps red strings strictly matched to the 0/4..4/4 key connections counter and resolves Safali tab + Grap notification pins', () => {
    const case02 = loadCase('case_02');
    const kg = case02.knowledgeGraph!;

    const tags: TaggedEvidenceItem[] = [
      {
        suspectId: 'tag_phone',
        displayName: '0909 888 999',
        sourceApp: 'phone',
        timestamp: 1,
        evidence: { caseId: 'case_02', recordId: 'call_l2_01', clueRefId: 'CLUE-PHONE-02', title: '0909 888 999', snippet: '0909 888 999' },
      },
      {
        suspectId: 'tag_email',
        displayName: 'Hợp đồng An Phát',
        sourceApp: 'email',
        timestamp: 2,
        evidence: { caseId: 'case_02', recordId: 'email_l2_01', clueRefId: 'CLUE-MAIL-01', title: 'HĐ-AP-2026-8386', snippet: 'Trần Kiều Oanh 0909 888 999' },
      },
      {
        suspectId: 'tag_vault',
        displayName: 'Hũ Quỹ Ngoài',
        sourceApp: 'banking',
        timestamp: 3,
        evidence: { caseId: 'case_02', recordId: 'vault_secret_02', clueRefId: 'CLUE-BANK-08', title: 'Hũ Quỹ Ngoài', snippet: '32.000.000 đ' },
      },
      {
        suspectId: 'tag_watch',
        displayName: 'Ảnh đồng hồ',
        sourceApp: 'photos',
        timestamp: 4,
        evidence: { caseId: 'case_02', recordId: 'photo_l2_watch_purchase', clueRefId: 'CLUE-PHOT-WATCH-L2', title: 'Đồng hồ 18.5tr', snippet: '18.500.000đ' },
      },
      {
        suspectId: 'tag_browser_tab',
        displayName: 'Safali Tab',
        sourceApp: 'web-browser',
        timestamp: 5,
        evidence: { caseId: 'case_02', recordId: 'tab_l2_01', clueRefId: 'CLUE-BROW-06', title: 'Cách giấu đồng hồ', snippet: 'fake 300k' },
      },
      {
        suspectId: 'tag_video',
        displayName: 'Video văn phòng',
        sourceApp: 'photos',
        timestamp: 6,
        evidence: { caseId: 'case_02', recordId: 'video_office_ot', clueRefId: 'CLUE-PHOT-VIDEO-OFFICE', title: 'Video 18:12', snippet: '18:12' },
      },
      {
        suspectId: 'tag_grap_notif',
        displayName: 'Chuyến Grap',
        sourceApp: 'ride-hailing',
        timestamp: 7,
        evidence: { caseId: 'case_02', recordId: 'notif-trip_l2_01', clueRefId: 'CLUE-GRAP-04', title: 'GrapCar', snippet: 'Indochina Plaza' },
      },
      {
        suspectId: 'tag_zola_wife',
        displayName: 'Vợ',
        sourceApp: 'internet-messaging',
        timestamp: 8,
        conversationId: 'thread_l2_wife',
        messages: [{ recordId: 'msg_l2_wife_video', text: 'Anh đang ngồi OT đêm tới 11h đây này' }],
        evidence: { caseId: 'case_02', recordId: 'msg_l2_wife_video', conversationId: 'thread_l2_wife', clueRefId: 'CLUE-ZOLA-13', title: 'Vợ', snippet: 'OT đêm' },
      },
      {
        suspectId: 'tag_tim',
        displayName: 'Tim #server-ops',
        sourceApp: 'team-collaboration',
        timestamp: 9,
        evidence: { caseId: 'case_02', recordId: 'tim_msg_01', clueRefId: 'CLUE-TIM-01', title: '#server-ops', snippet: 'Hôm nay không cần OT đêm' },
      },
    ];

    const nodes = deriveNodesFromTaggedEvidence(kg, tags);
    const { placedNodes } = restoreCorkboardState(null, nodes);
    expect(placedNodes.map((n) => n.nodeId)).toEqual(
      expect.arrayContaining([
        'node_l2_phone_unknown',
        'node_l2_email_contract',
        'node_l2_vault_secret',
        'node_l2_photo_watch',
        'node_l2_browser_watch',
        'node_l2_photo_video',
        'node_l2_grap_trip',
        'node_l2_zola_wife_video',
        'node_l2_tim_server',
      ]),
    );

    const link = (a: string, b: string) =>
      createEdgeBetweenNodes(kg, [], a, b, placedNodes).newEdge!;

    // Supporting contradicts_alibi links must stay 0/4 and render yellow, never red
    const supportingEdges = [
      link('node_l2_zola_wife_video', 'node_l2_photo_video'),
      link('node_l2_tim_server', 'node_l2_zola_wife_video'),
      link('node_l2_grap_trip', 'node_l2_zola_wife_video'),
    ];
    expect(supportingEdges.map((e) => e.edgeId)).toEqual([
      'edge_l2_video_time',
      'edge_l2_tim_alibi',
      'edge_l2_grap_zola',
    ]);
    expect(getKeyConnectionProgress(supportingEdges, kg)).toEqual({ verifiedCount: 0, requiredCount: 4 });

    const supportingHtml = renderToStaticMarkup(
      createElement(CorkboardCanvas, {
        placedNodes,
        edges: supportingEdges,
        verifiedKeyEdgeIds: getVerifiedKeyEdgeIds(supportingEdges, kg),
        viewport: { x: 0, y: 0, zoom: 1 },
        activePairing: { sourceNodeId: null },
        unmaskedSuspectIds: [],
        activeContradictions: [],
        selectedEdgeId: null,
        onSelectNode: () => {},
        onMoveNode: () => {},
        onSelectEdge: () => {},
        onSeverEdge: () => {},
        onNavigateToSource: () => {},
        onCancelPairing: () => {},
      }),
    );
    expect(supportingHtml.match(/stroke="#DC2626"/g)).toBeNull();
    expect(supportingHtml.match(/stroke="#FBBF24"/g)).toHaveLength(3);

    // Connecting the 4 smoking-gun pairs increments 1/4 -> 2/4 -> 3/4 -> 4/4 and renders 4 red strings
    const smokingGunEdges = [
      link('node_l2_phone_unknown', 'node_l2_email_contract'),
      link('node_l2_email_contract', 'node_l2_vault_secret'),
      link('node_l2_photo_watch', 'node_l2_browser_watch'),
      link('node_l2_photo_video', 'node_l2_grap_trip'),
    ];
    expect(smokingGunEdges.map((e) => e.edgeId)).toEqual([
      'edge_l2_sg1_mask',
      'edge_l2_sg2_vault',
      'edge_l2_sg3_gift',
      'edge_l2_sg4_alibi',
    ]);
    for (let i = 1; i <= 4; i++) {
      expect(getKeyConnectionProgress(smokingGunEdges.slice(0, i), kg)).toEqual({
        verifiedCount: i,
        requiredCount: 4,
      });
    }

    const allEdges = [...supportingEdges, ...smokingGunEdges];
    const allHtml = renderToStaticMarkup(
      createElement(CorkboardCanvas, {
        placedNodes,
        edges: allEdges,
        verifiedKeyEdgeIds: getVerifiedKeyEdgeIds(allEdges, kg),
        viewport: { x: 0, y: 0, zoom: 1 },
        activePairing: { sourceNodeId: null },
        unmaskedSuspectIds: [],
        activeContradictions: [],
        selectedEdgeId: null,
        onSelectNode: () => {},
        onMoveNode: () => {},
        onSelectEdge: () => {},
        onSeverEdge: () => {},
        onNavigateToSource: () => {},
        onCancelPairing: () => {},
      }),
    );
    expect(allHtml.match(/stroke="#DC2626"/g)).toHaveLength(4);
    expect(allHtml.match(/stroke="#FBBF24"/g)).toHaveLength(3);
  });
});
