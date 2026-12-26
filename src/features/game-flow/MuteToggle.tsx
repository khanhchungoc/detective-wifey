import React from 'react';
import { IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';

/** Sound on/off button shared by the case-file and intro headers. */
export const MuteToggle: React.FC<{ isMuted: boolean; onToggle: () => void }> = ({ isMuted, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
    aria-pressed={isMuted}
    className="touch-target-min inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-dossier text-game-text-secondary transition-[transform,color,background-color] hover:bg-game-elevated hover:text-game-text active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
  >
    {isMuted ? (
      <IoVolumeMuteOutline aria-hidden="true" className="h-5 w-5" />
    ) : (
      <IoVolumeHighOutline aria-hidden="true" className="h-5 w-5 text-game-text" />
    )}
  </button>
);
