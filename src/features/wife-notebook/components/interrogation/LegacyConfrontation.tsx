import React, { useEffect, useRef } from 'react';
import {
  IoCloseOutline,
  IoLockOpenOutline,
  IoSearchOutline,
  IoShareSocialOutline,
  IoStar,
  IoStarOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { PaperSurface, Staple } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_SOFT, PAPER_TEXT_STRONG } from '../../paperText';
import { useSwipeBack } from '../../../../shared/gestures/useSwipeBack';
import type { ConfrontationEvaluationResult } from '../../confrontationEngine';
import { HusbandCharacterImage, type HusbandMood } from '../HusbandCharacterImage';
import { ActionButton } from '../../../../shared/ui/ActionButton';
import { StrikeSlip } from './StrikeSlip';
import { NO_NEXT_LEVEL_NOTE } from './verdictLabels';

const MOOD_LABELS: Record<HusbandMood, string> = {
  confident: 'Khoanh tay, tự tin',
  smug: 'Nhếch mép, thách thức',
  surprised: 'Hơi giật mình, phân bua',
  nervous: 'Gãi đầu, toát mồ hôi',
  broken: 'Cúi đầu, nhận tội',
};

interface LegacyProps {
  evaluation: ConfrontationEvaluationResult;
  maxStrikes: number;
  onContinueInvestigation: () => void;
  onForgiveAndAdvance?: () => void;
  onShareRoastCard?: () => void;
  onBack: () => void;
  hasNextLevel?: boolean;
}

const LegacyVerdict: React.FC<{ evaluation: ConfrontationEvaluationResult }> = ({ evaluation }) => {
  const { stars, wifeTitle, narrativeRoast } = evaluation;
  return (
    <div className="relative w-full rounded-[2px] bg-game-paper px-3.5 py-3 text-center shadow-lg">
      <PaperSurface crease />
      <Staple className="absolute -top-1 left-4 h-3.5 w-10 -rotate-6" />
      <div className="relative space-y-2">
        <p className={`${PAPER_TEXT_SOFT} text-ios-caption-1 uppercase tracking-wider`}>Kết quả phán quyết</p>
        <div className="flex items-center justify-center gap-2 text-game-crimson-deep" role="img" aria-label={`${stars} trên 3 sao`}>
          {Array.from({ length: 3 }).map((_, idx) =>
            idx < stars ? (
              <IoStar key={idx} className="h-6 w-6" aria-hidden="true" />
            ) : (
              <IoStarOutline key={idx} className="h-6 w-6" aria-hidden="true" />
            ),
          )}
        </div>
        {stars === 3 && wifeTitle && (
          <p className={`${PAPER_TEXT_STRONG} flex items-center justify-center gap-1.5 text-ios-callout uppercase`}>
            <IoTrophyOutline className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{wifeTitle}</span>
          </p>
        )}
        {stars === 3 && narrativeRoast && (
          <p className={`${PAPER_TEXT} border-t border-dashed border-game-ink/30 pt-2 text-left text-ios-footnote`}>
            &ldquo;{narrativeRoast}&rdquo;
          </p>
        )}
        {stars < 3 && (
          <span className="inline-block -rotate-3 rounded-sm border-2 border-game-crimson-deep px-2 py-0.5 font-dossier text-ios-caption-1 font-extrabold text-game-crimson-deep">
            ĐÃ VẠCH TRẦN MỘT PHẦN
          </span>
        )}
      </div>
    </div>
  );
};

const LegacyActions: React.FC<LegacyProps> = (props) => {
  const { stars } = props.evaluation;
  if (stars === 0) {
    return (
      <ActionButton icon={IoSearchOutline} onClick={props.onContinueInvestigation}>
        Tiếp tục điều tra
      </ActionButton>
    );
  }
  return (
    <>
      {stars === 3 && props.onShareRoastCard && (
        <ActionButton variant="secondary" icon={IoShareSocialOutline} onClick={props.onShareRoastCard}>
          Tạo thẻ Roast khoe MXH
        </ActionButton>
      )}
      {props.hasNextLevel === false && (
        <p className="text-center font-sans text-ios-footnote text-game-text-secondary">{NO_NEXT_LEVEL_NOTE}</p>
      )}
      <ActionButton icon={IoLockOpenOutline} onClick={props.onForgiveAndAdvance}>
        {props.hasNextLevel === false ? 'Khép hồ sơ' : 'Tha thứ & Qua màn'}
      </ActionButton>
      {stars < 3 && (
        <ActionButton variant="secondary" icon={IoSearchOutline} onClick={props.onContinueInvestigation}>
          Điều tra tiếp để đạt 3 sao
        </ActionButton>
      )}
    </>
  );
};

/** Fallback for levels without a confrontation script. */
export const LegacyConfrontation: React.FC<LegacyProps> = (props) => {
  const { evaluation, maxStrikes } = props;
  const { husbandName, husbandMood, isMaxStrikesReached } = evaluation;
  const dialogRef = useRef<HTMLDivElement>(null);
  const swipeHandlers = useSwipeBack({ onBack: props.onBack, enabled: !isMaxStrikesReached });
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confrontation-title"
      data-ui-click="off"
      className="absolute inset-0 z-[80] flex select-none flex-col overflow-y-auto bg-game-backdrop font-sans text-game-text animate-fadeIn"
      {...swipeHandlers}
    >
      <div ref={dialogRef} tabIndex={-1} className="mx-auto flex min-h-full w-full max-w-[480px] flex-col justify-between p-4 outline-none">
        <header className="relative flex flex-col items-center gap-2 border-b border-game-paper/20 pt-2 pb-3">
          {!isMaxStrikesReached && (
            <button
              type="button"
              onClick={props.onBack}
              aria-label="Đóng đối chất"
              className="touch-target-min absolute left-0 top-2 flex items-center justify-center rounded-xl border border-game-paper/25 text-game-paper cursor-pointer"
            >
              <IoCloseOutline className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <h2 id="confrontation-title" className="px-12 text-center font-sans text-ios-headline uppercase text-game-paper">
            Đối chất chồng {husbandName}
          </h2>
          <p className="font-sans text-ios-caption-1 text-game-text-secondary">
            <span>Tiến độ chứng cứ cốt lõi: </span>
            <span className="tabular-nums text-game-amber">
              {`${evaluation.verifiedSmokingGunCount}/${evaluation.requiredSmokingGunCount}`}
            </span>
          </p>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-5">
          <div className="flex flex-col items-center gap-2">
            <HusbandCharacterImage mood={husbandMood} husbandName={husbandName} size={140} />
            <span className="rounded-[3px] border border-game-paper/20 px-3 py-1 font-sans text-ios-caption-1 text-game-paper">
              ({MOOD_LABELS[husbandMood] || 'Phòng thủ'})
            </span>
          </div>

          <div className="relative w-full px-3.5 py-3">
            <span className="interrogation-torn absolute inset-0 bg-game-paper">
              <PaperSurface worn={false} />
            </span>
            <p className={`${PAPER_TEXT} relative select-text text-ios-body`}>
              <span className="text-game-crimson-deep">{husbandName}: </span>
              &ldquo;{evaluation.husbandDialogue}&rdquo;
            </p>
          </div>

          {evaluation.stars === 0 ? (
            <div className="w-full">
              <StrikeSlip
                message="Mất 1 lượt."
                strikesLeft={evaluation.newStrikesRemaining}
                maxStrikes={maxStrikes}
              />
            </div>
          ) : (
            <LegacyVerdict evaluation={evaluation} />
          )}
        </div>

        <footer className="space-y-2.5 border-t border-game-paper/20 pt-3">
          <LegacyActions {...props} />
        </footer>
      </div>
    </div>
  );
};
