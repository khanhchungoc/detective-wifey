import { IoPerson } from 'react-icons/io5';

/** Stands in for a face the level has not shown yet. */
export const HiddenFace = () => (
  <div data-hidden-face role="img" aria-label="Chưa biết mặt" className="relative flex h-full w-full items-center justify-center overflow-hidden bg-game-backdrop">
    <IoPerson aria-hidden="true" className="h-[90%] w-[90%] translate-y-[10%] text-black" style={{ filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.25))' }} />
    <span aria-hidden="true" className="absolute text-ios-title-1 font-bold text-game-text">?</span>
  </div>
);
