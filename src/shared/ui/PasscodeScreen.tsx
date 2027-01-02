import { useRef, type ComponentPropsWithoutRef, type MouseEvent, type PointerEvent } from 'react';
import { IoLockClosed } from 'react-icons/io5';
import { STRIKE_LABEL, STRIKE_SHARED_NOTE, strikesLeftText } from '../strikes';

const KEYS = [
  ['1', ''], ['2', 'ABC'], ['3', 'DEF'],
  ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
  ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'],
  ['0', ''],
] as const;

/** Keys shrink with the screen, so four rows fit on a short phone and stay above 44px. */
const KEY_SIZE = '[--key:clamp(3rem,min(10.5dvh,20vw),5rem)]';
const FOCUS_RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70';

interface PasscodeScreenProps extends ComponentPropsWithoutRef<'div'> {
  hint?: string;
  enteredLength: number;
  errorMessage: string | null;
  isShaking: boolean;
  triesLeft: number;
  maxTries: number;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onCancel: () => void;
}

/** iOS passcode screen with four digits, shared by the phone lock screen and in-app locks. */
export function PasscodeScreen({
  hint, enteredLength, errorMessage, isShaking, triesLeft, maxTries,
  onDigit, onDelete, onCancel, className = '', ...rest
}: PasscodeScreenProps) {
  // Digits react when the finger lands: a quick first tap can arrive without a click event.
  // Keyboard and screen-reader presses send only the click.
  const pressedByPointer = useRef(false);
  const digitHandlers = (digit: string) => ({
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      pressedByPointer.current = true;
      onDigit(digit);
    },
    onClick: (event: MouseEvent) => {
      if (pressedByPointer.current && event.detail !== 0) pressedByPointer.current = false;
      else onDigit(digit);
    },
  });
  const deleting = enteredLength > 0;

  return (
    <div
      {...rest}
      className={`flex flex-col items-center justify-between gap-3 overflow-y-auto bg-black/60 backdrop-blur-xl px-6 pt-4 pb-7 tall:pt-12 tall:pb-8 select-none font-sans text-white ${KEY_SIZE} ${className}`}
    >
      <div className="flex w-full max-w-xs flex-col items-center text-center">
        <IoLockClosed aria-hidden="true" className="h-7 w-7 tall:h-9 tall:w-9" />
        <h2 className="mt-2 tall:mt-8 text-ios-title-3 font-normal">Nhập mật mã</h2>
        {hint && <p className="mt-1 text-ios-footnote text-white/75">{hint}</p>}
        <div
          aria-label={`Đã nhập ${enteredLength} trên 4 chữ số`}
          data-pin-shaking={isShaking ? 'true' : 'false'}
          className={`mt-4 flex gap-6 ${isShaking ? 'animate-shake motion-reduce:animate-none' : ''}`}
        >
          {[0, 1, 2, 3].map((index) => {
            const filled = index < enteredLength;
            return (
              <span
                key={index}
                data-pin-dot={filled ? 'filled' : 'empty'}
                className={`h-3.5 w-3.5 rounded-full border-[1.5px] ${
                  isShaking ? 'border-red-400 bg-red-400' : filled ? 'border-white bg-white' : 'border-white'
                }`}
              />
            );
          })}
        </div>
        <p role="alert" className="mt-2 min-h-5 text-ios-footnote font-medium text-rose-300">{errorMessage}</p>
      </div>

      <div data-ui-click="off" className="grid grid-cols-[repeat(3,var(--key))] gap-x-6 gap-y-2.5 tall:gap-y-3.5">
        {KEYS.map(([digit, letters]) => (
          <button
            key={digit}
            type="button"
            aria-label={digit}
            data-pin-digit={digit}
            {...digitHandlers(digit)}
            className={`flex h-[var(--key)] w-[var(--key)] flex-col items-center justify-center rounded-full bg-white/15 transition-[background-color,transform] duration-100 active:scale-[0.94] active:bg-white/40 motion-reduce:transition-none ${FOCUS_RING} ${digit === '0' ? 'col-start-2' : ''}`}
          >
            <span className="text-ios-lockpad-digit tabular-nums">{digit}</span>
            {/* 1 keeps an empty line, so its digit lines up with its row. */}
            {digit !== '0' && <span className="min-h-3 text-ios-lockpad-subtext">{letters}</span>}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-xs flex-col items-center text-center">
        <button
          type="button"
          {...(deleting ? { 'data-pin-delete': 'true' } : { 'data-pin-cancel': 'true' })}
          onClick={deleting ? onDelete : onCancel}
          className={`min-h-[44px] min-w-[44px] self-end rounded-full px-4 text-ios-body active:opacity-60 ${FOCUS_RING}`}
        >
          {deleting ? 'Xóa' : 'Hủy'}
        </button>
        <p data-passcode-strikes="true" className="text-ios-caption-1 tabular-nums text-rose-200">
          {STRIKE_LABEL}: {strikesLeftText(triesLeft, maxTries)}
        </p>
        <p className="text-ios-caption-1 text-white/70">{STRIKE_SHARED_NOTE}</p>
      </div>
    </div>
  );
}
