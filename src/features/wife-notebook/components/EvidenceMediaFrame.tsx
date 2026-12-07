import React, { useEffect, useId, useState } from 'react';
import { IoPlay } from 'react-icons/io5';
import type { EvidenceMediaFields } from '../../../shared/contracts/evidence';

export interface PhotoMetaInfo {
  dateTimeText: string;
  locationText: string;
}

/** Extracts display date/time and location strings from a media node's subtitle and temporal fields. */
export function extractPhotoMeta(node: {
  imageSrc?: string;
  subtitle?: string;
  eventDate?: string;
  eventTime?: string;
  rawTimestamp?: string | number;
}): PhotoMetaInfo | null {
  if (!node.imageSrc) return null;
  const rawSub = (node.subtitle || '').trim();
  const parts = rawSub ? rawSub.split(/\s*•\s*/).filter(Boolean) : [];
  const fallbackDateTime = [node.eventDate, node.eventTime].filter(Boolean).join(' · ')
    || (node.rawTimestamp ? String(node.rawTimestamp) : '');
  const dateTimeText = parts.length >= 2
    ? parts[0]
    : (fallbackDateTime || parts[0] || '');
  const locationText = parts.length >= 2 ? parts.slice(1).join(' • ') : '';
  if (!dateTimeText && !locationText) return null;
  return { dateTimeText, locationText };
}

export interface EvidenceMediaFrameProps extends EvidenceMediaFields {
  label: string;
  clipIdPrefix?: string;
  fit?: 'cover' | 'contain';
  interactiveVideo?: boolean;
  compactBadge?: boolean;
  className?: string;
}

/**
 * Shared media renderer for evidence cards, inline chat attachments, and inspection modals.
 * Supports standalone images, 2x2 sprite crops, and video poster/playback badges.
 */
export const EvidenceMediaFrame: React.FC<EvidenceMediaFrameProps> = ({
  imageSrc,
  imagePosition,
  imageAspect,
  isVideo,
  videoDuration,
  videoUrl,
  label,
  clipIdPrefix = 'evidence-media',
  fit = 'cover',
  interactiveVideo = false,
  compactBadge = false,
  className = '',
}) => {
  const uniqueId = useId();
  const clipId = `${clipIdPrefix}-clip-${uniqueId}`;
  const showVideoBadge = Boolean(isVideo || videoDuration || videoUrl);
  const isContain = fit === 'contain';
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  useEffect(() => {
    setIsPlayingVideo(false);
  }, [videoUrl, imageSrc]);

  if (isContain && interactiveVideo && videoUrl && (isPlayingVideo || !imageSrc)) {
    return (
      <div className={`relative flex w-full items-center justify-center overflow-hidden bg-black ${className}`}>
        <video
          src={videoUrl}
          poster={imageSrc}
          controls
          autoPlay={isPlayingVideo}
          playsInline
          preload="metadata"
          aria-label={label}
          className="block max-h-[42vh] w-full object-contain select-none"
        />
      </div>
    );
  }

  if (!imageSrc) return null;

  const canLaunchVideo = isContain && interactiveVideo && Boolean(videoUrl);

  const renderVisual = () => {
    if (imagePosition) {
      const tileW = imageAspect === '4:3' ? 400 : 300;
      const tileH = imageAspect === '4:3' ? 300 : 400;
      return (
        <svg
          viewBox={`0 0 ${tileW} ${tileH}`}
          preserveAspectRatio={isContain ? 'xMidYMid meet' : 'xMidYMid slice'}
          style={isContain ? { aspectRatio: `${tileW} / ${tileH}` } : undefined}
          className={isContain ? 'block max-h-[42vh] w-full pointer-events-none' : 'block h-full w-full pointer-events-none'}
          aria-label={label}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={tileW} height={tileH} />
            </clipPath>
          </defs>
          <image
            href={imageSrc}
            xlinkHref={imageSrc}
            x={imagePosition.startsWith('100%') ? -tileW : 0}
            y={imagePosition.endsWith('100%') ? -tileH : 0}
            width={tileW * 2}
            height={tileH * 2}
            preserveAspectRatio="none"
            clipPath={`url(#${clipId})`}
          />
        </svg>
      );
    }

    return (
      <img
        src={imageSrc}
        alt={label}
        draggable={false}
        className={isContain ? 'block max-h-[42vh] w-full object-contain select-none' : 'block h-full w-full object-cover object-center select-none'}
      />
    );
  };

  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-[#1C1C1E] ${isContain ? 'w-full' : 'h-full w-full'} ${className}`}>
      {renderVisual()}

      {!isContain && showVideoBadge && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15"
          >
            <span
              className={`flex items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/80 shadow-md ${
                compactBadge ? 'h-5 w-5' : 'h-7 w-7'
              }`}
            >
              <IoPlay className={compactBadge ? 'ml-0.5 h-2.5 w-2.5' : 'ml-0.5 h-3.5 w-3.5'} />
            </span>
          </span>
          {!compactBadge && videoDuration && (
            <span
              data-video-duration-badge
              className="pointer-events-none absolute bottom-1 right-1 rounded-[3px] bg-black/75 px-1.5 py-[2px] font-sans text-[10px] font-semibold leading-none tabular-nums text-white shadow-xs"
            >
              {videoDuration}
            </span>
          )}
        </>
      )}

      {isContain && showVideoBadge && (
        <>
          {canLaunchVideo && (
            <button
              type="button"
              aria-label={`Phát video: ${label}`}
              onClick={() => setIsPlayingVideo(true)}
              className="group absolute inset-0 z-10 flex items-center justify-center bg-black/15 transition-colors hover:bg-black/25 cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-white ring-2 ring-white/85 shadow-lg transition-transform group-hover:scale-105 group-active:scale-95">
                <IoPlay className="ml-0.5 h-5 w-5" aria-hidden="true" />
              </span>
            </button>
          )}
          <span
            data-video-duration-badge
            className="pointer-events-none absolute left-2 top-2 z-20 inline-flex items-center gap-1 rounded-[4px] bg-black/75 px-2 py-1 font-sans text-[11px] font-semibold leading-none tabular-nums text-white ring-1 ring-white/20"
          >
            <IoPlay className="h-2.5 w-2.5" aria-hidden="true" />
            <span>{videoDuration ? `Video · ${videoDuration}` : 'Video'}</span>
          </span>
        </>
      )}
    </div>
  );
};
