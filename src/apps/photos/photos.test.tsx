import { case01 } from '../../data/cases';
import { createElement } from 'react';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  buildPhotoEvidenceItem,
  formatVideoTime,
  parseVideoDurationSec,
  readPhotosData,
  resolveVideoFrameAtTime,
  resolveVideoSubtitleAtTime,
} from './data';
import { PhotosApp, appDefinition } from './PhotosApp';
import { PhotoLightboxView } from './components/PhotoLightboxView';
import { PhotoInfoDrawer } from './components/PhotoInfoDrawer';
import { VideoPlayerControls } from './components/VideoPlayerControls';
import { DEMO_OFFICE_PHOTOS_DATA, DEMO_OFFICE_VIDEO_RAW } from './demoVideoFixture';
import { deriveNodesFromTaggedEvidence } from '../../features/wife-notebook/WifeNotebookModal';
import { loadCase } from '../../features/case-runtime';
import { CorkboardCanvas } from '../../features/wife-notebook/components/CorkboardCanvas';
import { UniversalEvidenceModal } from '../../features/investigation';
import { husbandFixture } from '../../tests/helpers/husbandFixture';

const LEVEL_01_KNOWLEDGE_GRAPH = case01.knowledgeGraph!;

describe('case-supplied photo library', () => {
  const albums = [
    { id: 'recent', name: 'Gần đây', isLocked: false, photos: [{ id: 'family', title: 'Mâm cơm nhà', description: 'Bữa tối gia đình.', date: '11/10' }] },
    { id: 'private', title: 'Riêng tư', isLocked: true, photos: [{ id: 'private-photo', title: 'Nội dung đã khóa' }] },
  ];
  const render = (payload: unknown) => renderToStaticMarkup(createElement(PhotosApp, {
    caseData: { caseId: 'case', husband: husbandFixture, levelNumber: 1, suspectPool: [], lockChallenges: [], appsData: { photos: payload } },
    onReturnHome: vi.fn(), onTagSuspect: vi.fn(), onRequestUnlock: vi.fn(), unlockedChallenges: new Set<string>(),
  }));

  it('shows supplied ordinary photos while protecting locked album contents and rendering top Album ẩn tab', () => {
    const html = render({ albums });
    expect(html).toContain('Mâm cơm nhà');
    expect(html).toContain('11/10');
    expect(html).not.toContain('Nội dung đã khóa');
    expect(html).toContain('Album ẩn');
    expect(html).toContain('data-photos-tab="hidden"');
    expect(html).toContain('Mục bị ẩn');
    expect(readPhotosData({ albums }).albums[0].title).toBe('Gần đây');
  });

  it('does not invent a hidden lock or placeholder photos for an ordinary library', () => {
    const html = render({ albums: [albums[0]] });
    expect(html).not.toContain('Mục bị ẩn');
    expect(html).not.toContain('data-photos-tab="hidden"');
    expect(html).not.toContain('Ảnh 1');
    expect(render(null)).toContain('Chưa có ảnh.');
  });

  it('exports a valid appDefinition with parody homescreen iconAsset', () => {
    expect(appDefinition.appId).toBe('photos');
    expect(appDefinition.displayName).toBe('Ảnh');
    expect(appDefinition.iconAsset).toBeDefined();
    expect(typeof appDefinition.iconAsset).toBe('string');
    expect(appDefinition.dataKeys).toContain('photos');
  });

  it('ships Level 1 photos as everyday content only, with no dinner clue', () => {
    const photos = readPhotosData(loadCase('case_01').appsData.photos).photos;
    expect(photos).toHaveLength(20); // 6 Level 0, 11 Level 1, 3 from chats
    expect(photos.some(photo => photo.id === 'photo_dinner_claypot')).toBe(false);
    // The six carried Level 0 photos keep their own place and clue data.
    const own = photos.filter(photo => !photo.id.startsWith('photo_l0_'));
    expect(own).toHaveLength(13);
    expect(own.some(photo => photo.clueRefId || photo.locationTag)).toBe(false);
    expect(photos.find(photo => photo.id === 'photo_003')?.title).toBe('Dây sạc bị đứt');
    expect(photos.every(photo => !/15\/10.*(19|2[0-3]):/.test(photo.timestamp ?? ''))).toBe(true);
  });

  it('pins an everyday photo with imageSrc onto the Corkboard', () => {
    const photo = readPhotosData(loadCase('case_01').appsData.photos).photos.find(item => item.id === 'photo_010')!;
    const evidence = buildPhotoEvidenceItem(photo, 'case_01', 'Thịnh', 'exif');
    expect(evidence.source?.recordId).toBe('photo_010');
    expect(evidence.source?.imageSrc).toBeTruthy();

    const nodes = deriveNodesFromTaggedEvidence(LEVEL_01_KNOWLEDGE_GRAPH, [{
      suspectId: 'tag_photo_1',
      displayName: 'Thịnh',
      sourceApp: 'photos',
      timestamp: 1,
      evidence: evidence.source,
    }]);
    expect(nodes).toHaveLength(1);
    expect(nodes[0].imageSrc).toBe(evidence.source?.imageSrc);

    const boardHtml = renderToStaticMarkup(createElement(CorkboardCanvas, {
      viewport: { x: 0, y: 0, zoom: 1 },
      placedNodes: [{ ...nodes[0], x: 545, y: 160 }],
      edges: [],
      activePairing: { sourceNodeId: null },
      unmaskedSuspectIds: [],
      selectedEdgeId: null,
      onSelectNode: vi.fn(),
      onMoveNode: vi.fn(),
      onSelectEdge: vi.fn(),
      onNavigateToSource: vi.fn(),
    }));
    expect(boardHtml).toContain(`data-pinned-photo="${nodes[0].nodeId}"`);
    expect(boardHtml).toContain('<img ');
  });

  it('does not render adjacent prev/next slides in PhotoLightboxView unless horizontally paging', () => {
    const state = readPhotosData({
      photos: [
        { id: 'p1', title: 'Ảnh 1', date: '13/10' },
        { id: 'p2', title: 'Ảnh 2', date: '14/10' },
        { id: 'p3', title: 'Ảnh 3', date: '15/10' },
      ],
    });
    const html = renderToStaticMarkup(createElement(PhotoLightboxView, {
      photo: state.photos[1],
      prevPhoto: state.photos[0],
      nextPhoto: state.photos[2],
      caseId: 'case_01',
      husbandName: 'Thịnh',
      onBack: vi.fn(),
      onToggleInfo: vi.fn(),
      isInfoOpen: false,
      onTriggerEvidence: vi.fn(),
      hasPrev: true,
      hasNext: true,
    }));
    expect(html).toContain('data-photo-lightbox');
    expect(html).not.toContain('data-lightbox-prev-slide');
    expect(html).not.toContain('data-lightbox-next-slide');
  });
});

describe('interactive video player and frame forensics', () => {
  const demoState = readPhotosData(DEMO_OFFICE_PHOTOS_DATA);
  const demoVideo = demoState.photos[0];

  it('normalizes embedded MP4 + keyframe video data, durations, and frame/subtitle lookup', () => {
    expect(demoVideo.isVideo).toBe(true);
    expect(demoVideo.duration).toBe('0:12');
    expect(demoVideo.durationSec).toBe(12);
    expect(demoVideo.videoUrl).toBeTruthy();
    expect(demoVideo.frames).toHaveLength(3);
    expect(demoVideo.subtitles).toHaveLength(2);
    expect(demoVideo.thumbnailUrl).toBeTruthy();

    expect(parseVideoDurationSec('0:12')).toBe(12);
    expect(parseVideoDurationSec('1:05')).toBe(65);
    expect(parseVideoDurationSec('1:01:01')).toBe(3661);
    expect(formatVideoTime(0)).toBe('0:00');
    expect(formatVideoTime(8.8)).toBe('0:08');
    expect(formatVideoTime(12)).toBe('0:12');

    expect(resolveVideoFrameAtTime(demoVideo, 0)?.id).toBe('desk_00');
    expect(resolveVideoFrameAtTime(demoVideo, 7.9)?.id).toBe('desk_00');
    expect(resolveVideoFrameAtTime(demoVideo, 8.0)?.id).toBe('monitor_08');
    expect(resolveVideoFrameAtTime(demoVideo, 8.7)?.id).toBe('monitor_08');
    expect(resolveVideoFrameAtTime(demoVideo, 9.0)?.id).toBe('corridor_09');

    expect(resolveVideoSubtitleAtTime(demoVideo, 0.2)).toBeUndefined();
    expect(resolveVideoSubtitleAtTime(demoVideo, 2.5)?.text).toContain('trực server một mình');
    expect(resolveVideoSubtitleAtTime(demoVideo, 5.7)).toBeUndefined();
    expect(resolveVideoSubtitleAtTime(demoVideo, 8.2)?.text).toContain('trời tối om');
  });

  it('supports keyframes-only mode (no videoUrl) and videoUrl fallback cleanly', () => {
    const withKeyframesAlias = readPhotosData({
      photos: [
        {
          id: 'vid_alias',
          title: 'Clip thử',
          keyframes: [
            { id: 'kf_2', timeSec: 5, assetKey: 'demo_office_08' },
            { id: 'kf_1', timeSec: 0, assetKey: 'demo_office_thumb' },
          ],
        },
        {
          id: 'vid_mp4',
          title: 'Clip MP4',
          videoUrl: '/media/sample.mp4',
          duration: '0:09',
        },
      ],
    });

    const aliasItem = withKeyframesAlias.photos[0];
    expect(aliasItem.isVideo).toBe(true);
    expect(aliasItem.videoUrl).toBeUndefined();
    expect(aliasItem.frames?.map((f) => f.id)).toEqual(['kf_1', 'kf_2']);
    expect(aliasItem.durationSec).toBe(6);

    const keyframeOnlyHtml = renderToStaticMarkup(createElement(PhotoLightboxView, {
      photo: aliasItem,
      caseId: 'case_02_demo',
      husbandName: husbandFixture.shortName,
      onBack: vi.fn(),
      onToggleInfo: vi.fn(),
      isInfoOpen: false,
      onTriggerEvidence: vi.fn(),
    }));
    expect(keyframeOnlyHtml).not.toContain('<video ');
    expect(keyframeOnlyHtml).toContain('data-video-player-controls');

    const mp4Item = withKeyframesAlias.photos[1];
    expect(mp4Item.isVideo).toBe(true);
    expect(mp4Item.videoUrl).toBe('/media/sample.mp4');
    expect(mp4Item.durationSec).toBe(9);
  });

  it('keeps the embedded office MP4 faststart-trimmed under 1 MB alongside WebP stills', () => {
    const assetDir = path.resolve(__dirname, 'assets/demo-office-video');
    const mp4Path = path.join(assetDir, 'office-server-clip.mp4');
    const thumbPath = path.join(assetDir, 'office-thumb.webp');
    const frame08Path = path.join(assetDir, 'office-frame-08.webp');

    expect(existsSync(mp4Path)).toBe(true);
    expect(existsSync(thumbPath)).toBe(true);
    expect(existsSync(frame08Path)).toBe(true);
    expect(statSync(mp4Path).size).toBeLessThan(1_000_000);
  });

  it('renders embedded MP4 <video> with poster and VideoPlayerControls paused at 0:00 in Lightbox', () => {
    const html = renderToStaticMarkup(createElement(PhotoLightboxView, {
      photo: demoVideo,
      caseId: 'case_02_demo',
      husbandName: husbandFixture.shortName,
      onBack: vi.fn(),
      onToggleInfo: vi.fn(),
      isInfoOpen: false,
      onTriggerEvidence: vi.fn(),
    }));

    expect(html).toContain('<video ');
    expect(html).toContain('playsInline');
    expect(html).toContain('poster=');
    expect(html).toContain('data-lightbox-bottom-slot');
    expect(html).toContain('data-video-player-controls');
    expect(html).toContain('aria-label="Phát video"');
    expect(html).toContain('data-video-scrubber');
    expect(html).toContain('max="12"');
    expect(html).toContain('0:00');
    expect(html).toContain('0:12');
    expect(html).toContain('min-w-[44px] min-h-[44px]');
    expect(html).toContain('tabular-nums');
    expect(html).not.toContain('font-mono');
    expect(html).not.toContain('18:12');
    expect(html).not.toMatch(/<button[^>]*>[^<]*Ghim/i);
  });

  it('renders native <video> element when videoUrl is provided without frames', () => {
    const mp4State = readPhotosData({
      photos: [{
        id: 'vid_native',
        title: 'Video thực tế',
        date: '28/10/2026',
        isVideo: true,
        duration: '0:09',
        videoUrl: '/demo/office.mp4',
      }],
    });

    const html = renderToStaticMarkup(createElement(PhotoLightboxView, {
      photo: mp4State.photos[0],
      caseId: 'case_02_demo',
      husbandName: husbandFixture.shortName,
      onBack: vi.fn(),
      onToggleInfo: vi.fn(),
      isInfoOpen: false,
      onTriggerEvidence: vi.fn(),
    }));

    expect(html).toContain('<video ');
    expect(html).toContain('src="/demo/office.mp4"');
    expect(html).toContain('playsInline');
    expect(html).toContain('0:09');
  });

  it('renders synchronized subtitle and timestamp inside VideoPlayerControls at 0:08', () => {
    const sub = resolveVideoSubtitleAtTime(demoVideo, 8.2);
    const html = renderToStaticMarkup(createElement(VideoPlayerControls, {
      currentTimeSec: 8.2,
      durationSec: 12,
      isPlaying: false,
      subtitle: sub,
      onTogglePlay: vi.fn(),
      onScrubStart: vi.fn(),
      onSeek: vi.fn(),
    }));

    expect(html).toContain('data-video-subtitle');
    expect(html).toContain('Ngoài trời tối om rồi mà chưa xong');
    expect(html).toContain('0:08');
    expect(html).toContain('0:12');
  });

  it('renders re-exported 21:24 timestamp in PhotoInfoDrawer for the demo clip', () => {
    const html = renderToStaticMarkup(createElement(PhotoInfoDrawer, {
      photo: demoVideo,
      caseId: 'case_02_demo',
      husbandName: husbandFixture.shortName,
      isOpen: true,
      onClose: vi.fn(),
      onTriggerEvidence: vi.fn(),
    }));

    expect(html).toContain('Lúc 21:24 Thứ Tư, ngày 28 tháng 10, 2026');
    expect(html).toContain('IMG_9812.MOV');
    expect(html).toContain('MOV');
    expect(html).toContain('Văn phòng Technosoft - 28 Duy Tân');
  });

  it('supports whole-video pinning from gallery and frame-aware evidence preview at 0:08', () => {
    const gridEvidence = buildPhotoEvidenceItem(demoVideo, 'case_02_demo', husbandFixture.shortName, 'grid');
    expect(gridEvidence.source?.recordId).toBe(DEMO_OFFICE_VIDEO_RAW.id);
    expect(gridEvidence.source?.clueRefId).toBe('CLUE-PHOT-VIDEO-OFFICE');
    expect(gridEvidence.source?.imageSrc).toBe(demoVideo.thumbnailUrl);

    const frame08 = resolveVideoFrameAtTime(demoVideo, 8);
    const frameEvidence = buildPhotoEvidenceItem(
      demoVideo,
      'case_02_demo',
      husbandFixture.shortName,
      'lightbox',
      undefined,
      { frame: frame08, timeSec: 8 },
    );

    expect(frameEvidence.source?.recordId).toBe(DEMO_OFFICE_VIDEO_RAW.id);
    expect(frameEvidence.source?.clueRefId).toBe('CLUE-PHOT-VIDEO-08');
    expect(frameEvidence.source?.imageSrc).toBe(frame08?.highResUrl);
    expect(frameEvidence.title).toContain('IMG_9812.MOV (0:08)');
    expect(frameEvidence.snippet).toContain('18:12');

    const modalHtml = renderToStaticMarkup(createElement(UniversalEvidenceModal, {
      isOpen: true,
      item: frameEvidence,
      onPinEvidence: vi.fn(),
      onClose: vi.fn(),
    }));
    expect(modalHtml).toContain('IMG_9812.MOV (0:08)');
    expect(modalHtml).toContain('18:12');
    expect(modalHtml).toContain('<img ');
  });
});
