import { IoCloseOutline } from 'react-icons/io5';

/** One box per life; lost lives are crossed out. Decorative: show the count as text beside it. */
export const StrikeBoxes: React.FC<{ strikesLeft: number; maxStrikes: number; surface?: 'paper' | 'dark' }> = ({
  strikesLeft,
  maxStrikes,
  surface = 'paper',
}) => (
  <div className="flex items-center gap-1.5" aria-hidden="true">
    {Array.from({ length: maxStrikes }, (_, idx) => (
      <span
        key={idx}
        className={`flex h-6 w-6 items-center justify-center border-2 ${surface === 'paper' ? 'border-game-ink/60' : 'border-white/40'}`}
      >
        {idx < maxStrikes - strikesLeft && (
          <IoCloseOutline
            data-strike-lost
            className={`h-6 w-6 ${surface === 'paper' ? 'text-game-crimson-deep' : 'text-rose-500'}`}
          />
        )}
      </span>
    ))}
  </div>
);
