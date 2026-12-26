import React from 'react';
import { OverheadLampHighlight } from '../OverheadLampHighlight';
import type { HusbandMood } from '../HusbandCharacterImage';

/** Overhead lamp wash, beam, bulb and fixture. Mood only changes the wash colour. */
export const RoomLamp: React.FC<{ mood: HusbandMood }> = ({ mood }) => (
  <>
    <OverheadLampHighlight
      repeatDelay={5.5}
      dimmerClassName="inset-0 z-[15]"
      sourceClassName="inset-x-0 top-0 z-[19] flex justify-center pt-1"
      staticWashOpacity={0.9}
      staticSourceOpacity={0.92}
      wash={
        <div className="relative h-full w-full">
          <div className="interrogation-wash absolute inset-0" data-mood={mood} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id="confrontation-beam-cone" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" className="interrogation-beam-top" />
                <stop offset="46%" className="interrogation-beam-mid" />
                <stop offset="100%" className="interrogation-beam-end" />
              </linearGradient>
            </defs>
            <polygon points="44,0 56,0 96,100 4,100" fill="url(#confrontation-beam-cone)" />
          </svg>
        </div>
      }
      source={
        <div className="relative h-[12px] w-[88px]">
          <svg width="88" height="12" viewBox="0 0 88 12" fill="none" className="block">
            <ellipse cx="44" cy="9.5" rx="18" ry="2" className="fill-game-paper" />
          </svg>
          <div className="interrogation-bulb absolute left-1/2 top-[9px] h-[2px] w-9 -translate-x-1/2 rounded-full bg-game-paper/85" />
        </div>
      }
    />

    <div aria-hidden="true" className="pointer-events-none relative z-[18] flex shrink-0 justify-center py-1">
      <svg width="88" height="12" viewBox="0 0 88 12" fill="none">
        <line x1="44" y1="0" x2="44" y2="4" className="stroke-game-ink-secondary" strokeWidth="2" />
        <path d="M22 9 L31 3 L57 3 L66 9 Z" className="fill-game-elevated stroke-game-text-muted" strokeWidth="1" />
      </svg>
    </div>
  </>
);
