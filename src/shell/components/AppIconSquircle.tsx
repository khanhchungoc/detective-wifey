import React, { useState, useRef, useEffect, type CSSProperties } from 'react';
import { IoLockClosed } from 'react-icons/io5';
import { AppDefinition } from '../../shared/contracts/app-contracts';
import { SixthSenseIcon } from '../../shared/ui/SixthSenseIcon';

interface AppIconSquircleProps {
  app: Pick<AppDefinition, 'icon' | 'displayName' | 'iconAsset' | 'themeGradient'> & Partial<Pick<AppDefinition, 'appId'>>;
  onClick: () => void;
  overrideBadgeCount?: number;
  hideLabel?: boolean;
  isGrayedOut?: boolean;
  isOpen?: boolean;
  /** Marked by the sixth sense: two pulses, then a static ring. */
  isHinted?: boolean;
}

export interface AppIconVisualProps {
  icon: AppDefinition['icon'];
  iconAsset?: string;
  themeGradient?: string;
  imgAlt?: string;
  sizeClassName?: string;
  iconClassName?: string;
  isGrayedOut?: boolean;
  showPressOverlay?: boolean;
}

export const AppIconVisual: React.FC<AppIconVisualProps> = ({
  icon: IconComponent,
  iconAsset,
  themeGradient = 'from-slate-600 to-slate-800',
  imgAlt = '',
  sizeClassName = 'phone-app-icon',
  iconClassName = 'w-8 h-8',
  isGrayedOut = false,
  showPressOverlay = false,
}) => (
  <div
    className={`${sizeClassName} ${iconAsset ? '' : `bg-gradient-to-br ${themeGradient}`} shadow-md group-hover:shadow-lg ${isGrayedOut ? 'grayscale contrast-75 brightness-90' : ''} flex items-center justify-center text-white relative overflow-hidden shrink-0 transition-shadow`}
    style={{
      borderRadius: '22.5%',
      ...(isGrayedOut ? { filter: 'grayscale(100%) brightness(0.85)' } : {}),
    }}
  >
    {iconAsset ? (
      <img
        src={iconAsset}
        alt={imgAlt}
        aria-hidden={imgAlt ? undefined : true}
        draggable={showPressOverlay ? false : undefined}
        className="h-full w-full object-cover"
        style={{
          borderRadius: '22.5%',
          WebkitClipPath: 'inset(0 round 22.5%)',
          clipPath: 'inset(0 round 22.5%)',
        }}
      />
    ) : (
      <IconComponent aria-hidden="true" className={iconClassName} />
    )}

    {showPressOverlay ? (
      <div
        aria-hidden="true"
        className="phone-app-icon-overlay absolute inset-0 bg-black/25 opacity-0 transition-opacity duration-75 pointer-events-none"
      />
    ) : null}
  </div>
);

export const AppIconSquircle: React.FC<AppIconSquircleProps> = ({
  app,
  onClick,
  overrideBadgeCount,
  hideLabel = false,
  isGrayedOut = false,
  isOpen = false,
  isHinted = false,
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const downTimeRef = useRef(0);
  const downPosRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const touchActivatedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const badgeCount = overrideBadgeCount ?? 0;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.isPrimary && (e.pointerType !== 'mouse' || e.button === 0)) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      downTimeRef.current = Date.now();
      downPosRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      touchActivatedRef.current = false;
      setIsPressed(true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const start = downPosRef.current;
    downPosRef.current = null;
    const elapsed = Date.now() - downTimeRef.current;
    const remaining = Math.max(0, 100 - elapsed);
    if (remaining > 0) {
      timerRef.current = window.setTimeout(() => {
        setIsPressed(false);
        timerRef.current = null;
      }, remaining);
    } else {
      setIsPressed(false);
    }
    // Launch directly on clean touch tap so Chrome Android never drops click due to micro-drift.
    if (e.pointerType === 'touch' && start && start.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved <= 16) {
        touchActivatedRef.current = true;
        onClick();
      }
    }
  };

  const handlePointerCancel = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    downPosRef.current = null;
    setIsPressed(false);
  };

  const handleButtonClick = () => {
    if (touchActivatedRef.current) {
      touchActivatedRef.current = false;
      return;
    }
    onClick();
  };

  return (
    <button
      type="button"
      data-launch-app={app.appId ?? 'camera'}
      data-grayed-out={isGrayedOut ? 'true' : undefined}
      data-pressed={isPressed ? 'true' : undefined}
      aria-disabled={isGrayedOut ? 'true' : undefined}
      style={{
        '--launcher-motion-name': `launcher-${app.appId ?? 'camera'}`,
        opacity: isOpen ? 0 : undefined,
      } as CSSProperties}
      onClick={handleButtonClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') handlePointerCancel(); }}
      className={`flex flex-col items-center justify-center p-1 min-h-[48px] min-w-[48px] w-full group touch-manipulation select-none -webkit-tap-highlight-transparent ${isGrayedOut ? 'opacity-75' : ''} transition-transform cursor-pointer focus:outline-none`}
      aria-label={isGrayedOut ? `Ứng dụng ${app.displayName} (Tính năng đang phát triển)` : `Mở ứng dụng ${app.displayName}${isHinted ? ' (linh cảm chỉ vào đây)' : ''}`}
    >
      <div className="relative">
        <AppIconVisual
          icon={app.icon}
          iconAsset={app.iconAsset}
          themeGradient={app.themeGradient}
          isGrayedOut={isGrayedOut}
          showPressOverlay
        />

        {isHinted && !isGrayedOut && (
          <>
            <span data-sixth-sense-mark aria-hidden="true" className="sixth-sense-mark pointer-events-none absolute -inset-1 rounded-[26%] border-2 border-game-amber" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -left-1 z-10 flex h-[20px] w-[20px] items-center justify-center rounded-full bg-game-amber text-game-ink">
              <SixthSenseIcon className="h-3.5 w-3.5" />
            </span>
          </>
        )}

        {isGrayedOut && (
          <span className="absolute -bottom-1 -right-1 z-10 flex h-[20px] w-[20px] items-center justify-center rounded-full bg-slate-900 text-white ring-1 ring-white/40">
            <IoLockClosed aria-hidden="true" className="h-3 w-3" />
          </span>
        )}
        {badgeCount > 0 && !isGrayedOut && (
          <span className="phone-app-badge absolute -top-[6px] -right-[8px] z-10 box-border flex h-[24px] min-w-[24px] items-center justify-center rounded-full bg-[#D70015] px-[6px] text-[16px] font-normal leading-none text-white tabular-nums [font-family:-apple-system,BlinkMacSystemFont,'Helvetica_Neue',sans-serif] pointer-events-none shadow-sm">
            {badgeCount}
          </span>
        )}
      </div>

      {!hideLabel && (
        <span className={`text-ios-caption-1 font-medium ${isGrayedOut ? 'text-white/85' : 'text-white'} mt-1 tracking-tight truncate w-full text-center max-w-[76px] tall:max-w-[84px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]`}>
          {app.displayName}
        </span>
      )}
    </button>
  );
};
