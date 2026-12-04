import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IoInformationCircleOutline,
  IoInformationCircle,
} from 'react-icons/io5';
import type { PhotoItem } from '../types';
import {
  buildPhotoEvidenceItem,
  parseVideoDurationSec,
  resolveVideoFrameAtTime,
  resolveVideoSubtitleAtTime,
} from '../data';
import { PhotoPreview } from './PhotoPreview';
import { VideoPlayerControls } from './VideoPlayerControls';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { FullscreenImageViewer, type ImageOriginDelta } from '../../../shared/ui/FullscreenImageViewer';

export type PhotoOriginDelta = ImageOriginDelta;

interface PhotoLightboxViewProps {
  photo: PhotoItem;
  prevPhoto?: PhotoItem | null;
  nextPhoto?: PhotoItem | null;
  caseId: string;
  husbandName: string;
  onBack: () => void;
  onToggleInfo: () => void;
  isInfoOpen: boolean;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
  onShowToast?: (message: string) => void;
  originDelta?: PhotoOriginDelta | null;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrevPhoto?: () => void;
  onNextPhoto?: () => void;
}

const FRAME_PLAYBACK_STEP_SEC = 0.08;

export const PhotoLightboxView: React.FC<PhotoLightboxViewProps> = ({
  photo,
  prevPhoto = null,
  nextPhoto = null,
  caseId,
  husbandName,
  onBack,
  onToggleInfo,
  isInfoOpen,
  onTriggerEvidence,
  originDelta,
  hasPrev = false,
  hasNext = false,
  onPrevPhoto,
  onNextPhoto,
}) => {
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [nativeDurationSec, setNativeDurationSec] = useState<number | undefined>(undefined);
  const [nativeVideoError, setNativeVideoError] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const playbackTimeRef = useRef(0);

  const isVideo = photo.isVideo;
  const frames = useMemo(() => photo.frames ?? [], [photo.frames]);
  const hasFrames = frames.length > 0;
  const useNativeVideo = isVideo && Boolean(photo.videoUrl) && !nativeVideoError;

  const durationSec = useMemo(() => {
    if (useNativeVideo && nativeDurationSec && Number.isFinite(nativeDurationSec) && nativeDurationSec > 0) {
      return nativeDurationSec;
    }
    return photo.durationSec ?? parseVideoDurationSec(photo.duration) ?? 12;
  }, [useNativeVideo, nativeDurationSec, photo.durationSec, photo.duration]);

  const activeFrame = useMemo(() => {
    if (!isVideo || !hasFrames) return undefined;
    return resolveVideoFrameAtTime(photo, currentTimeSec);
  }, [isVideo, hasFrames, photo, currentTimeSec]);

  const activeSubtitle = useMemo(() => {
    if (!isVideo) return undefined;
    return resolveVideoSubtitleAtTime(photo, currentTimeSec);
  }, [isVideo, photo, currentTimeSec]);

  // Reset player state whenever switching to another media item (always start paused at 0:00).
  useEffect(() => {
    playbackTimeRef.current = 0;
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setNativeDurationSec(undefined);
    setNativeVideoError(false);
  }, [photo.id]);

  // Pause playback when the EXIF info drawer covers the viewer.
  useEffect(() => {
    if (isInfoOpen) {
      setIsPlaying(false);
      videoRef.current?.pause?.();
    }
  }, [isInfoOpen]);

  // Preload unique keyframe images so scrubbing and 1x playback have zero flicker.
  useEffect(() => {
    if (!isVideo || !hasFrames || typeof Image === 'undefined') return;
    const preloaded: HTMLImageElement[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < frames.length; i += 1) {
      const frame = frames[i];
      const src = frame.highResUrl || frame.thumbnailUrl || frame.artwork?.src;
      if (!src || seen.has(src)) continue;
      seen.add(src);
      const img = new Image();
      img.src = src;
      preloaded.push(img);
    }
    return () => {
      preloaded.length = 0;
    };
  }, [isVideo, hasFrames, frames]);

  // Keyframe / simulated 1x playback loop.
  useEffect(() => {
    if (!isVideo || useNativeVideo || !isPlaying) return;
    if (typeof window === 'undefined') return;

    let rafId = 0;
    let lastTickMs = performance.now();
    let lastEmitTime = playbackTimeRef.current;

    const tick = (nowMs: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (nowMs - lastTickMs) / 1000));
      lastTickMs = nowMs;
      const nextTime = Math.min(durationSec, playbackTimeRef.current + dtSec);
      playbackTimeRef.current = nextTime;

      if (nextTime >= durationSec) {
        setCurrentTimeSec(durationSec);
        setIsPlaying(false);
        return;
      }

      if (nextTime - lastEmitTime >= FRAME_PLAYBACK_STEP_SEC) {
        lastEmitTime = nextTime;
        setCurrentTimeSec(nextTime);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isVideo, useNativeVideo, isPlaying, durationSec]);

  // Pause native <video> cleanly when keyframe fallback or external state pauses playback.
  useEffect(() => {
    if (!useNativeVideo) return;
    const el = videoRef.current;
    if (!el) return;
    if (!isPlaying && !el.paused) {
      el.pause?.();
    }
  }, [useNativeVideo, isPlaying]);

  const handleSeek = useCallback((nextSec: number) => {
    const clamped = Number.isFinite(nextSec) ? Math.max(0, Math.min(durationSec, nextSec)) : 0;
    playbackTimeRef.current = clamped;
    setCurrentTimeSec(clamped);
    if (useNativeVideo && videoRef.current) {
      if (Math.abs(videoRef.current.currentTime - clamped) >= 0.04) {
        videoRef.current.currentTime = clamped;
      }
    }
  }, [durationSec, useNativeVideo]);

  const handleScrubStart = useCallback(() => {
    setIsPlaying(false);
    if (useNativeVideo) {
      videoRef.current?.pause?.();
    }
  }, [useNativeVideo]);

  const handleTogglePlay = useCallback(() => {
    if (useNativeVideo && videoRef.current) {
      const el = videoRef.current;
      if (isPlaying) {
        el.pause?.();
        setIsPlaying(false);
        return;
      }
      if (playbackTimeRef.current >= durationSec - 0.05) {
        playbackTimeRef.current = 0;
        setCurrentTimeSec(0);
        el.currentTime = 0;
      }
      setIsPlaying(true);
      // Invoke play() synchronously inside the user tap handler for iOS Safari audio compatibility.
      const playPromise = el.play?.();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (!el.muted) {
            el.muted = true;
            const retry = el.play?.();
            if (retry && typeof retry.catch === 'function') {
              retry.catch(() => setIsPlaying(false));
            }
          } else {
            setIsPlaying(false);
          }
        });
      }
      return;
    }

    setIsPlaying((prev) => {
      if (!prev && playbackTimeRef.current >= durationSec - 0.05) {
        playbackTimeRef.current = 0;
        setCurrentTimeSec(0);
      }
      return !prev;
    });
  }, [durationSec, isPlaying, useNativeVideo]);

  const evidenceItem = useMemo(
    () => buildPhotoEvidenceItem(
      photo,
      caseId,
      husbandName,
      'lightbox',
      undefined,
      isVideo ? { frame: activeFrame, timeSec: currentTimeSec } : undefined,
    ),
    [photo, caseId, husbandName, isVideo, activeFrame, currentTimeSec],
  );

  const infoButton = (
    <button
      type="button"
      onClick={onToggleInfo}
      onPointerDown={(e) => e.stopPropagation()}
      className={`relative -mr-2 min-w-[52px] min-h-[52px] px-3 flex items-center justify-center rounded-full cursor-pointer touch-manipulation transition-colors active:scale-95 after:absolute after:-inset-2 after:content-[''] ${
        isInfoOpen ? 'text-[#2979FF] bg-white/10' : 'text-white/85 hover:text-white'
      }`}
      aria-label="Thông tin ảnh"
    >
      {isInfoOpen ? (
        <IoInformationCircle className="w-[26px] h-[26px]" />
      ) : (
        <IoInformationCircleOutline className="w-[26px] h-[26px]" />
      )}
    </button>
  );

  const bottomVideoControls = isVideo ? (
    <VideoPlayerControls
      currentTimeSec={currentTimeSec}
      durationSec={durationSec}
      isPlaying={isPlaying}
      subtitle={activeSubtitle}
      onTogglePlay={handleTogglePlay}
      onScrubStart={handleScrubStart}
      onSeek={handleSeek}
    />
  ) : undefined;

  return (
    <FullscreenImageViewer
      contentKey={photo.id}
      title={photo.date || (isVideo ? 'Video' : 'Ảnh')}
      backLabel="Thư viện"
      backAriaLabel="Quay lại Thư viện"
      onBack={onBack}
      originDelta={originDelta}
      rightHeaderSlot={infoButton}
      bottomOverlaySlot={bottomVideoControls}
      suspended={isInfoOpen}
      zIndexClassName="z-30"
      hasPrev={hasPrev}
      hasNext={hasNext}
      onPrevSlide={onPrevPhoto}
      onNextSlide={onNextPhoto}
      onSwipeUp={onToggleInfo}
      prevSlideContent={
        prevPhoto ? (
          <PhotoPreview
            photo={prevPhoto}
            fit="contain"
            className="w-full h-full"
            zoomLevel={1}
          />
        ) : undefined
      }
      nextSlideContent={
        nextPhoto ? (
          <PhotoPreview
            photo={nextPhoto}
            fit="contain"
            className="w-full h-full"
            zoomLevel={1}
          />
        ) : undefined
      }
      wrapStageContent={(content, { manipulating }) => (
        <StoryEvidenceTarget
          item={evidenceItem}
          disabled={manipulating}
          onTriggerEvidence={onTriggerEvidence}
          className="w-full h-full flex items-center justify-center"
        >
          {content}
        </StoryEvidenceTarget>
      )}
    >
      {useNativeVideo ? (
        <div className="relative flex items-center justify-center w-full h-full overflow-hidden bg-transparent">
          <video
            ref={videoRef}
            src={photo.videoUrl}
            poster={photo.highResUrl || photo.thumbnailUrl}
            playsInline
            preload="auto"
            aria-label={photo.title}
            className="w-full h-full max-w-full max-h-full object-contain select-none pointer-events-none"
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setNativeDurationSec(d);
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              playbackTimeRef.current = t;
              setCurrentTimeSec(t);
            }}
            onEnded={() => {
              playbackTimeRef.current = durationSec;
              setCurrentTimeSec(durationSec);
              setIsPlaying(false);
            }}
            onError={() => {
              setNativeVideoError(true);
              setIsPlaying(false);
            }}
          />
        </div>
      ) : (
        <PhotoPreview
          photo={photo}
          frameOverride={activeFrame}
          fit="contain"
          className="w-full h-full"
          zoomLevel={1}
        />
      )}
    </FullscreenImageViewer>
  );
};

export default PhotoLightboxView;
