import React from 'react';
import { IoPause, IoPlay } from 'react-icons/io5';
import { formatVideoTime } from '../data';
import type { PhotoVideoSubtitle } from '../types';

interface VideoPlayerControlsProps {
  currentTimeSec: number;
  durationSec: number;
  isPlaying: boolean;
  subtitle?: PhotoVideoSubtitle;
  onTogglePlay: () => void;
  onScrubStart: () => void;
  onSeek: (nextTimeSec: number) => void;
}

export const VideoPlayerControls: React.FC<VideoPlayerControlsProps> = ({
  currentTimeSec,
  durationSec,
  isPlaying,
  subtitle,
  onTogglePlay,
  onScrubStart,
  onSeek,
}) => {
  const safeDuration = Math.max(1, durationSec);
  const clampedTime = Math.max(0, Math.min(safeDuration, currentTimeSec));
  const progressPercent = Math.max(0, Math.min(100, (clampedTime / safeDuration) * 100));
  const currentFormatted = formatVideoTime(clampedTime);
  const durationFormatted = formatVideoTime(safeDuration);

  return (
    <div data-video-player-controls className="relative w-full flex flex-col">
      {subtitle && (
        <div className="absolute inset-x-0 bottom-full px-4 pb-2.5 flex justify-center pointer-events-none">
          <p
            data-video-subtitle
            aria-live="polite"
            className="max-w-[360px] rounded-xl bg-black/80 backdrop-blur-md border border-white/15 px-3.5 py-2 text-center text-ios-footnote text-white shadow-lg"
          >
            {subtitle.text}
          </p>
        </div>
      )}

      <div className="w-full bg-black/90 backdrop-blur-md border-t border-white/10 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center gap-2.5">
        <button
          type="button"
          data-video-play-toggle
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
          className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center shrink-0 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2979FF]"
        >
          {isPlaying ? (
            <IoPause className="w-5 h-5" aria-hidden="true" />
          ) : (
            <IoPlay className="w-5 h-5 translate-x-[1px]" aria-hidden="true" />
          )}
        </button>

        <span
          data-video-current-time
          className="min-w-[38px] text-right text-ios-caption-1 font-sans tabular-nums text-white/95 shrink-0"
        >
          {currentFormatted}
        </span>

        <div className="relative flex-1 min-h-[44px] flex items-center px-1.5">
          <div
            aria-hidden="true"
            className="relative w-full h-1.5 rounded-full bg-white/25"
          >
            <div
              className="h-full w-full rounded-full bg-[#2979FF] origin-left"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white shadow-md ring-1 ring-black/25"
              style={{ left: `${progressPercent}%` }}
            />
          </div>

          <input
            type="range"
            data-video-scrubber
            min={0}
            max={safeDuration}
            step={0.1}
            value={clampedTime}
            aria-label="Thanh tua video"
            aria-valuetext={`${currentFormatted} / ${durationFormatted}`}
            onPointerDown={onScrubStart}
            onMouseDown={onScrubStart}
            onTouchStart={onScrubStart}
            onChange={(e) => onSeek(Number(e.target.value))}
            onInput={(e) => onSeek(Number((e.target as HTMLInputElement).value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-none"
          />
        </div>

        <span
          data-video-duration
          className="min-w-[38px] text-ios-caption-1 font-sans tabular-nums text-white/75 shrink-0"
        >
          {durationFormatted}
        </span>
      </div>
    </div>
  );
};

export default VideoPlayerControls;
