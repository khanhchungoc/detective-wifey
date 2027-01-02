import React, { useState, useEffect, useRef } from 'react';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import { playSfx } from '../../../shared/audio/gameAudio';
import { PIN_ERROR_MESSAGE } from '../../../shared/strikes';
import { PasscodeScreen } from '../../../shared/ui/PasscodeScreen';

interface SharedPinLockpadProps {
  appName: string;
  /** App that holds the clue to this code. */
  clueAppName?: string;
  targetChallengeId: string;
  expectedPin: string;
  currentStrikes: number;
  maxStrikes: number;
  onSuccess: (challengeId: string) => void;
  onFailStrike: () => void;
  onCancel: () => void;
}

export const SharedPinLockpad: React.FC<SharedPinLockpadProps> = ({
  appName,
  clueAppName,
  targetChallengeId,
  expectedPin,
  currentStrikes,
  maxStrikes,
  onSuccess,
  onFailStrike,
  onCancel,
}) => {
  const [digits, setDigits] = useState<string[]>([]);
  const [isShaking, setIsShaking] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const schedule = (callback: () => void, delay: number) => {
    timers.current.push(setTimeout(callback, delay));
  };

  const handleDigitPress = (digit: string) => {
    if (isShaking || digits.length >= 4) return;
    playSfx('keypad');

    const next = [...digits, digit];
    setDigits(next);
    setAlertMessage(null);

    if (next.length === 4) {
      const entered = next.join('');
      if (entered === expectedPin) {
        schedule(() => {
          onSuccess(targetChallengeId);
        }, 150);
      } else {
        // Incorrect PIN: Trigger 400ms shake, decrement strike, show alert (AC 7)
        schedule(() => {
          setIsShaking(true);
          onFailStrike();
          setAlertMessage(PIN_ERROR_MESSAGE);

          schedule(() => {
            setIsShaking(false);
            setDigits([]);
          }, 400);
        }, 120);
      }
    }
  };

  const handleDelete = () => {
    if (digits.length > 0 && !isShaking) {
      setDigits(digits.slice(0, -1));
    }
  };

  const swipeHandlers = useSwipeBack({ onBack: onCancel });

  return (
    <PasscodeScreen
      {...swipeHandlers}
      data-ui-click
      aria-label={`Khóa bảo mật ${appName}`}
      className="ios-lock-screen absolute inset-0 z-50"
      hint={clueAppName ? `Tìm manh mối về mã này trong ${clueAppName}` : 'Nhập mã PIN bí mật của chồng để mở khóa'}
      enteredLength={digits.length}
      errorMessage={alertMessage}
      isShaking={isShaking}
      triesLeft={currentStrikes}
      maxTries={maxStrikes}
      onDigit={handleDigitPress}
      onDelete={handleDelete}
      onCancel={onCancel}
    />
  );
};
