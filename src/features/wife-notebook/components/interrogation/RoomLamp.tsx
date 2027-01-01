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
          {/* The beam starts at the rim of the shade. A percent padding follows the room width, as the lamp does. */}
          <div className="absolute inset-0 pt-[calc(4px+6.5%)]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="confrontation-beam-cone" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" className="interrogation-beam-top" />
                <stop offset="46%" className="interrogation-beam-mid" />
                <stop offset="100%" className="interrogation-beam-end" />
              </linearGradient>
            </defs>
            <polygon points="35.3,0 64.7,0 96,100 4,100" fill="url(#confrontation-beam-cone)" />
          </svg>
          </div>
        </div>
      }
      source={
        // As wide as the top of the beam (30% of the room).
        <div className="relative w-[30%]">
          <svg viewBox="0 0 88 22" fill="none" className="block w-full">
            <ellipse cx="44" cy="19" rx="40" ry="2.5" className="fill-game-paper" />
          </svg>
          <div className="interrogation-bulb absolute bottom-0.5 left-1/2 h-[3px] w-4/5 -translate-x-1/2 rounded-full bg-game-paper/85" />
        </div>
      }
    />

    <div aria-hidden="true" className="pointer-events-none relative z-[18] flex shrink-0 justify-center py-1">
      <svg viewBox="0 0 88 22" fill="none" className="w-[30%]">
        <line x1="44" y1="0" x2="44" y2="6" className="stroke-game-ink-secondary" strokeWidth="2" />
        <path d="M1 19 L22 5 L66 5 L87 19 Z" className="fill-game-elevated stroke-game-text-muted" strokeWidth="1" />
      </svg>
    </div>
  </>
);
