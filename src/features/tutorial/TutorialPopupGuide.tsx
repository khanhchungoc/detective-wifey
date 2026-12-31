import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  IoArrowForwardOutline,
  IoChatbubbleEllipsesOutline,
  IoCheckmarkCircleOutline,
  IoChevronDownOutline,
  IoCompassOutline,
  IoFlashOutline,
  IoGitNetworkOutline,
  IoJournalOutline,
  IoSearchOutline,
  IoPinOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';
import { CompleteCard } from './CompleteCard';
import { targetOutlineCss } from './stepTargets';
import type { TutorialPopupGuideProps, TutorialStepId } from './types';

const GOAL_STEPS: readonly string[] = ['Tìm', 'Ghim', 'Nối', 'Đối chất'];

type CoachStepId = Exclude<TutorialStepId, 'complete'>;

/** The numbered path. Side cards (open_control_center, wrong_clue, confrontation_rules) are not counted. */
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
  goal: 'Có gì đó sai sai',
  open_control_center: 'Menu game ở đâu?',
  open_messages: 'Ai nhắn giờ này?',
  pin_message: 'Giọng này lạ quá',
  find_contact: '"Tùng Gara" là ai?',
  pin_contact_note: 'Ghi chú này là sao?',
  open_notebook: 'Ghép lại xem',
  connect_alias: 'Một người hai tên?',
  find_contradiction: 'Anh có ở công ty thật?',
  start_confrontation: 'Hết đường chối',
  wrong_clue: 'Chưa phải cái này',
  confrontation_rules: 'Hỏi sao cho chắc',
};

function getEyebrow(step: CoachStepId): string {
  if (step === 'open_control_center') return 'Mẹo';
  if (step === 'wrong_clue') return 'Gợi ý';
  if (step === 'confrontation_rules') return 'Luật đối chất';
  return `Bước ${LINEAR_STEPS.indexOf(step) + 1} / ${LINEAR_STEPS.length}`;
}

const EASE_IOS_SPRING = [0.16, 1, 0.3, 1] as const;
const EASE_EXIT = [0.4, 0, 1, 1] as const;

type Placement = 'center' | 'top' | 'bottom';

/** Cards sit at the top so they do not hide dock, notes or notebook tab. The board steps sit under the board cards, and the menu tip sits away from its arrow. */
function getPlacement(step: TutorialStepId): Placement {
  if (step === 'goal' || step === 'confrontation_rules' || step === 'complete') return 'center';
  return step === 'open_control_center' || step === 'connect_alias' || step === 'find_contradiction' ? 'bottom' : 'top';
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
    case 'open_control_center':
      return <IoChevronDownOutline aria-hidden="true" className={iconClass} />;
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
                    <p className="mb-1 font-semibold text-game-text">Đóng Sổ tay trước.</p>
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

/** Each card leads the player's thought: what they see, then what to try. `*` marks the words in bold. */
const STEP_TEXT: Record<CoachStepId, string> = {
  goal: 'Chồng vừa đặt máy xuống đã có tin lạ. Mình thử soi xem sao.',
  open_control_center: 'Cần menu game thì vuốt từ trên xuống.',
  open_messages: 'Tin từ *"Tùng Gara"* à? Mở *Tin nhắn* đọc hết xem họ nói gì.',
  pin_message: 'Thợ sửa xe mà giữ bàn, cất áo? *Nhấn giữ* tin đáng nghi, chọn *Ghim* để giữ làm bằng chứng.',
  find_contact: 'Có tin nhắn như này thì mình thử xem bên app *Điện thoại* xem sao. Tìm tên đó trong Danh bạ.',
  pin_contact_note: 'Thợ sửa xe mà ghi chú tên con gái và địa chỉ? *Nhấn giữ* Ghi chú, chọn *Ghim*.',
  open_notebook: 'Hai manh mối này có liên quan không? Mở *cuốn sổ* ở mép phải để đặt cạnh nhau.',
  connect_alias: 'Nếu *"Tùng Gara"* chính là cô gái kia thì nối lại. Phóng to bảng, chọn 2 thẻ đang sáng.',
  find_contradiction: 'Đọc lại tin anh nhắn *"Vợ"*, rồi xem *Ảnh* tối đó có khớp không. Ghim cả hai và nối.',
  start_confrontation: 'Đủ bằng chứng rồi. Chọn *Đối chất*.',
  wrong_clue: 'Cái này chưa nói lên *"Tùng Gara"* là ai. Thử xem lại tin nhắn và danh bạ.',
  confrontation_rules: 'Hỏi khơi khơi là anh chối ngay. Chọn câu mình có bằng chứng. Màn 0 không tính thua.',
};

const StepBody: React.FC<{ step: CoachStepId }> = ({ step }) => (
  <>
    <p>
      {STEP_TEXT[step].split('*').map((part, index) => (
        index % 2 ? <span key={index} className="font-semibold text-game-text">{part}</span> : part
      ))}
    </p>
    {step === 'goal' ? (
      <ol className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-game-elevated p-3">
        {GOAL_STEPS.map((line, index) => (
          <li key={line} className="font-semibold text-game-text">
            <span className="mr-2 tabular-nums text-game-text-muted">{index + 1}.</span>
            {line}
          </li>
        ))}
      </ol>
    ) : null}
  </>
);
