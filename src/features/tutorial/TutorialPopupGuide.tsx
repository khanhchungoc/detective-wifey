import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  IoArrowForwardOutline,
  IoChatbubbleEllipsesOutline,
  IoCheckmarkCircleOutline,
  IoCompassOutline,
  IoFlashOutline,
  IoGitNetworkOutline,
  IoJournalOutline,
  IoSearchOutline,
  IoPinOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';
import { STRIKE_SHARED_NOTE } from '../../shared/strikes';
import { CompleteCard } from './CompleteCard';
import { targetOutlineCss } from './stepTargets';
import type { TutorialPopupGuideProps, TutorialStepId } from './types';

const GOAL_STEPS: readonly string[] = [
  'Lướt các ứng dụng trên máy để tìm chi tiết lạ',
  'Nhấn giữ vào thông tin nghi ngờ để ghim lại',
  'Vào Sổ tay nối các manh mối khớp nhau',
  'Bấm Đối chất để hỏi thẳng mặt anh ấy',
];

type CoachStepId = Exclude<TutorialStepId, 'complete'>;

/** The numbered path. Side cards (wrong_clue, confrontation_rules) are not counted. */
const LINEAR_STEPS: readonly CoachStepId[] = [
  'goal',
  'open_messages',
  'pin_message',
  'find_contact',
  'pin_contact_note',
  'open_notebook',
  'connect_alias',
  'find_contradiction',
  'start_confrontation',
];

const STEP_TITLES: Record<CoachStepId, string> = {
  goal: 'Chào mừng thám tử',
  open_messages: 'Mở Tin nhắn',
  pin_message: 'Ghim manh mối đầu tiên',
  find_contact: 'Tra danh bạ',
  pin_contact_note: 'Ghim ghi chú bí mật',
  open_notebook: 'Mở Sổ tay điều tra',
  connect_alias: 'Nối dây vạch mặt',
  find_contradiction: 'Tự tìm lời nói dối',
  start_confrontation: 'Bắt đầu Đối chất',
  wrong_clue: 'Chưa khớp lắm',
  confrontation_rules: 'Chuẩn bị Đối chất',
};

function getEyebrow(step: CoachStepId): string {
  if (step === 'wrong_clue') return 'Gợi ý';
  if (step === 'confrontation_rules') return 'Luật đối chất';
  return `Bước ${LINEAR_STEPS.indexOf(step) + 1} / ${LINEAR_STEPS.length}`;
}

const EASE_IOS_SPRING = [0.16, 1, 0.3, 1] as const;
const EASE_EXIT = [0.4, 0, 1, 1] as const;

type Placement = 'center' | 'top' | 'bottom';

/** Cards sit at the top so they do not hide dock, notes or notebook tab. The board steps sit under the board cards. */
function getPlacement(step: TutorialStepId): Placement {
  if (step === 'goal' || step === 'confrontation_rules' || step === 'complete') return 'center';
  return step === 'connect_alias' || step === 'find_contradiction' ? 'bottom' : 'top';
}

const PLACEMENT_CLASS: Record<Placement, string> = {
  center: 'items-center bg-black/35',
  top: 'items-start',
  bottom: 'items-end pb-2',
};

function getPrimaryActionLabel(step: CoachStepId): string {
  if (step === 'goal') {
    return 'Bắt đầu thôi';
  }
  if (step === 'confrontation_rules') {
    return 'Vào hỏi tội thôi';
  }
  return 'Đã hiểu';
}

function renderStepIcon(step: TutorialStepId): React.ReactElement {
  const iconClass = 'h-[18px] w-[18px] shrink-0 text-game-text';
  switch (step) {
    case 'goal':
      return <IoCompassOutline aria-hidden="true" className={iconClass} />;
    case 'open_messages':
      return <IoChatbubbleEllipsesOutline aria-hidden="true" className={iconClass} />;
    case 'pin_message':
    case 'pin_contact_note':
      return <IoPinOutline aria-hidden="true" className={iconClass} />;
    case 'find_contact':
    case 'find_contradiction':
    case 'wrong_clue':
      return <IoSearchOutline aria-hidden="true" className={iconClass} />;
    case 'open_notebook':
      return <IoJournalOutline aria-hidden="true" className={iconClass} />;
    case 'connect_alias':
      return <IoGitNetworkOutline aria-hidden="true" className={iconClass} />;
    case 'start_confrontation':
      return <IoFlashOutline aria-hidden="true" className={iconClass} />;
    case 'confrontation_rules':
      return <IoTrophyOutline aria-hidden="true" className={iconClass} />;
    case 'complete':
      return <IoCheckmarkCircleOutline aria-hidden="true" className={iconClass} />;
  }
}

/** Steps where the player must be on the phone, so an open notebook has to close first. */
const PHONE_STEPS: ReadonlySet<TutorialStepId> = new Set([
  'open_messages',
  'pin_message',
  'find_contact',
  'pin_contact_note',
  'find_contradiction',
]);

/**
 * A coach card does not block the screen. The first touch outside it closes it and still
 * reaches the control, so the card never stays over a pin dialog or an outdated screen.
 */
function useCloseOnOutsideTouch(active: boolean, cardRef: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!active) return undefined;
    const handle = (event: Event) => {
      if (!cardRef.current?.contains(event.target as Node)) closeRef.current();
    };
    document.addEventListener('pointerdown', handle, true);
    return () => document.removeEventListener('pointerdown', handle, true);
  }, [active, cardRef]);
}

export const TutorialPopupGuide: React.FC<TutorialPopupGuideProps> = ({
  step,
  visible,
  onDismiss,
  onSkipGuide,
  onEnterLevel1,
  onReplayLevel0,
  notebookOpen = false,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const isOpen = visible && step !== null;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const handleKeyDown = useDialogFocus(isOpen, dialogRef, onDismiss);

  const attachDialogRef = useCallback((node: HTMLDivElement | null) => {
    dialogRef.current = node;
    if (node && isOpenRef.current && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        node.querySelector<HTMLElement>('button:not(:disabled), [tabindex="0"]')?.focus({ preventScroll: true });
      });
    }
  }, []);

  const placement = step ? getPlacement(step) : 'center';
  const centered = placement === 'center';
  const slide = placement === 'top' ? -1 : 1;
  const cardRef = useRef<HTMLDivElement>(null);
  useCloseOnOutsideTouch(isOpen && !centered, cardRef, onDismiss);

  // The outline outlives the card: it stays until the guide moves to another step or is skipped.
  const [markedStep, setMarkedStep] = useState<TutorialStepId | null>(null);
  if (isOpen && markedStep !== step) setMarkedStep(step);
  const outlineCss = step && markedStep === step ? targetOutlineCss(step) : null;
  const skipGuide = () => {
    setMarkedStep(null);
    onSkipGuide();
  };

  const scrimVariants: Variants = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: {
        duration: shouldReduceMotion ? 0.14 : 0.22,
        ease: EASE_IOS_SPRING,
      },
    },
    exit: {
      opacity: 0,
      pointerEvents: 'none',
      transition: {
        duration: shouldReduceMotion ? 0.12 : centered ? 0.16 : 0.17,
        ease: EASE_EXIT,
      },
    },
  };

  const cardVariants: Variants = {
    initial: shouldReduceMotion
      ? { opacity: 0 }
      : centered
        ? { opacity: 0, y: 12, scale: 0.94 }
        : { opacity: 0, y: 28 * slide, scale: 0.98 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: shouldReduceMotion
        ? { duration: 0.14 }
        : { duration: centered ? 0.24 : 0.26, ease: EASE_IOS_SPRING },
    },
    exit: shouldReduceMotion
      ? {
          opacity: 0,
          pointerEvents: 'none',
          transition: { duration: 0.12 },
        }
      : {
          opacity: 0,
          pointerEvents: 'none',
          y: centered ? 8 : 20 * slide,
          scale: centered ? 0.96 : 0.98,
          transition: { duration: centered ? 0.16 : 0.17, ease: EASE_EXIT },
        },
  };

  return (
    <>
    {outlineCss ? <style data-tutorial-outline>{outlineCss}</style> : null}
    <AnimatePresence mode="wait">
      {isOpen && step ? (
        <motion.div
          key={step}
          ref={attachDialogRef}
          role="dialog"
          aria-modal={centered ? 'true' : undefined}
          aria-labelledby={titleId}
          // A non-blocking card must not trap Tab, so it only takes Escape.
          onKeyDown={event => {
            if (centered || event.key === 'Escape') handleKeyDown(event);
          }}
          data-tutorial-step={step}
          variants={scrimVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          data-tutorial-placement={placement}
          className={`fixed inset-0 z-[85] flex justify-center px-4 font-sans ${centered ? '' : 'pointer-events-none '}${PLACEMENT_CLASS[placement]}`}
          style={placement === 'top' ? { paddingTop: 'calc(var(--phone-system-top, 59px) + 8px)' } : undefined}
        >
          <motion.div
            ref={cardRef}
            variants={cardVariants}
            className={`w-full max-w-[342px] rounded-2xl border border-white/10 bg-game-dossier text-game-text shadow-2xl ${centered ? 'p-5' : 'pointer-events-auto px-4 py-3'}`}
          >
            {step === 'complete' ? (
              <CompleteCard titleId={titleId} onEnterLevel1={onEnterLevel1} onReplayLevel0={onReplayLevel0} />
            ) : (
              <div>
                <StepHeader step={step} titleId={titleId} />
                <div className={`text-ios-subheadline text-game-text-secondary ${centered ? 'mt-3 leading-relaxed' : 'mt-2'}`}>
                  {notebookOpen && PHONE_STEPS.has(step) ? (
                    <p className="mb-1 font-semibold text-game-text">Đóng Sổ tay (nút X) trước đã.</p>
                  ) : null}
                  <StepBody step={step} />
                </div>
                <div className={`flex items-center justify-between gap-3 ${centered ? 'mt-5' : 'mt-2'}`}>
                  <button
                    type="button"
                    onClick={skipGuide}
                    className="touch-target-min border-0 bg-transparent px-2 min-h-[44px] text-ios-subheadline font-medium text-game-text-secondary hover:text-game-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-lg"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    onClick={onDismiss}
                    className="touch-target-min min-h-[44px] min-w-[112px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-game-crimson px-4 py-2.5 text-ios-subheadline font-semibold text-game-text active:scale-[0.98] active:opacity-85 transition-[transform,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
                  >
                    <span>{getPrimaryActionLabel(step)}</span>
                    {step === 'goal' || step === 'confrontation_rules' ? (
                      <IoArrowForwardOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    ) : null}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
    </>
  );
};

interface StepHeaderProps {
  step: CoachStepId;
  titleId: string;
}

const StepHeader: React.FC<StepHeaderProps> = ({ step, titleId }) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-elevated">
        {renderStepIcon(step)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-ios-caption-1 font-medium tabular-nums text-game-text-muted">
          {getEyebrow(step)}
        </p>
        <h2 id={titleId} className="text-ios-headline font-semibold text-game-text">
          {STEP_TITLES[step]}
        </h2>
      </div>
    </div>
  );
};

const StepBody: React.FC<{ step: CoachStepId }> = ({ step }) => {
  switch (step) {
    case 'goal':
      return (
        <div>
          <p className="text-ios-subheadline text-game-text">
            Chồng bạn có vẻ đang giấu chuyện gì đó trong điện thoại. Mình cùng kiểm tra nhẹ 4 bước nhé:
          </p>
          <ol className="mt-3 space-y-2 rounded-xl border border-white/10 bg-game-elevated p-3 text-ios-footnote text-game-text-secondary">
            {GOAL_STEPS.map((line, index) => (
              <li key={line} className="flex items-start gap-2.5">
                <span className="w-4 shrink-0 font-semibold tabular-nums text-game-text">
                  {index + 1}.
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'open_messages':
      return (
        <p>
          Mở <span className="font-semibold text-game-text">Tin nhắn</span> và đọc cuộc trò chuyện với <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span>. Cái tên này nghe hơi sai sai đấy.
        </p>
      );
    case 'pin_message':
      return (
        <p>
          Tìm tin nhắn đáng nghi nhất, <span className="font-semibold text-game-text">nhấn giữ</span> vào nó rồi chạm <span className="font-semibold text-game-text">Ghim</span> để lưu vào Sổ tay.
        </p>
      );
    case 'find_contact':
      return (
        <p>
          Chuẩn rồi! Vuốt lên để về màn hình chính, mở <span className="font-semibold text-game-text">Điện thoại</span>, vào <span className="font-semibold text-game-text">Danh bạ</span> rồi chọn <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span>.
        </p>
      );
    case 'pin_contact_note':
      return (
        <p>
          <span className="font-semibold text-game-text">Nhấn giữ</span> vào dòng <span className="font-semibold text-game-text">Ghi chú</span> trong thẻ liên hệ này, rồi chạm <span className="font-semibold text-game-text">Ghim</span>.
        </p>
      );
    case 'open_notebook':
      return (
        <p>
          Bạn đã có 2 manh mối. Chạm biểu tượng <span className="font-semibold text-game-text">cuốn sổ nhỏ</span> ở <span className="font-semibold text-game-text">mép phải màn hình</span> để mở Sổ tay.
        </p>
      );
    case 'connect_alias':
      return (
        <p>
          Chạm vào bảng để phóng to. Sau đó chạm thẻ thứ nhất, rồi chạm thẻ thứ hai để nối dây. Hai thẻ khớp nhau vì đều là <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span>.
        </p>
      );
    case 'find_contradiction':
      return (
        <p>
          <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> chính là <span className="font-semibold text-game-text">Lê Ngọc Vy</span>! Giờ tự so lời chồng nhắn cho <span className="font-semibold text-game-text">&quot;Vợ&quot;</span> tối đó (Tin nhắn) với ảnh chụp cùng tối (app <span className="font-semibold text-game-text">Ảnh</span>), ghim cả hai rồi nối lại.
        </p>
      );
    case 'start_confrontation':
      return (
        <p>
          Đủ bằng chứng rồi! Chạm nút <span className="font-semibold text-game-text">Đối chất</span> trong Sổ tay để hỏi thẳng anh ấy.
        </p>
      );
    case 'wrong_clue':
      return (
        <p>
          Người hoặc chi tiết này có vẻ chưa liên quan, bạn cứ giữ lại nếu muốn. Xem lại <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> nhé.
        </p>
      );
    case 'confrontation_rules':
      return (
        <div>
          <p className="text-ios-subheadline text-game-text">
            Hãy hỏi những câu có dây bằng chứng đã nối làm chỗ dựa. Nếu còn thiếu chứng cứ, quay lại điều tra thêm nhé.
          </p>
          <p className="mt-3 rounded-xl border border-white/10 bg-game-elevated p-3 text-ios-footnote text-game-text-secondary">
            Từ Màn 1 trở đi: {STRIKE_SHARED_NOTE}
          </p>
          <p className="mt-3 text-ios-footnote text-game-text-muted">
            Yên tâm, Màn 0 là màn tập nên bạn cứ thử thoải mái, không lo bị thua đâu nhé.
          </p>
        </div>
      );
  }
};
