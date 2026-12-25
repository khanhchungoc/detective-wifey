import React, { useCallback, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  IoAlertCircleOutline,
  IoArrowForwardOutline,
  IoChatbubbleEllipsesOutline,
  IoCheckmarkCircleOutline,
  IoCompassOutline,
  IoFlashOutline,
  IoGitNetworkOutline,
  IoJournalOutline,
  IoSearchOutline,
  IoPinOutline,
  IoRefreshOutline,
  IoStar,
  IoTrophyOutline,
} from 'react-icons/io5';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';
import type { TutorialPopupGuideProps, TutorialStepId } from './types';

interface StarRuleRow {
  stars: 1 | 2 | 3;
  label: string;
  description: string;
}

const GOAL_STEPS: readonly string[] = [
  'Lướt các ứng dụng trên máy để tìm chi tiết lạ',
  'Nhấn giữ vào thông tin nghi ngờ để ghim lại',
  'Vào Sổ tay nối các manh mối khớp nhau',
  'Bấm Đối chất để hỏi thẳng mặt anh ấy',
];

const STAR_RULES: readonly StarRuleRow[] = [
  {
    stars: 1,
    label: '1 sao',
    description: 'Mới nối 1 cặp bằng chứng, chưa đủ ép nhận hết',
  },
  {
    stars: 2,
    label: '2 sao',
    description: 'Đủ chứng cứ thuyết phục',
  },
  {
    stars: 3,
    label: '3 sao',
    description: 'Nối đủ toàn bộ bằng chứng chốt, bắt gọn tại trận',
  },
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

/** Cards sit at the top so they do not hide dock, notes or notebook tab. The board steps stay at the bottom. */
function getPlacement(step: TutorialStepId): Placement {
  if (step === 'goal' || step === 'confrontation_rules' || step === 'complete') return 'center';
  return step === 'connect_alias' || step === 'find_contradiction' ? 'bottom' : 'top';
}

const PLACEMENT_CLASS: Record<Placement, string> = {
  center: 'items-center bg-black/35',
  top: 'items-start bg-black/15',
  bottom: 'items-end bg-black/15 pb-8',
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
      return <IoCheckmarkCircleOutline aria-hidden="true" className="h-8 w-8 text-game-emerald" />;
  }
}

function renderStarIcons(count: 1 | 2 | 3): React.ReactElement {
  return (
    <span className="inline-flex w-14 shrink-0 items-center gap-0.5 text-game-amber" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <IoStar key={index} className="h-3.5 w-3.5 shrink-0" />
      ))}
    </span>
  );
}

export const TutorialPopupGuide: React.FC<TutorialPopupGuideProps> = ({
  step,
  visible,
  onDismiss,
  onSkipGuide,
  onEnterLevel1,
  onReplayLevel0,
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
          transition: { duration: 0.12 },
        }
      : {
          opacity: 0,
          y: centered ? 8 : 20 * slide,
          scale: centered ? 0.96 : 0.98,
          transition: { duration: centered ? 0.16 : 0.17, ease: EASE_EXIT },
        },
  };

  return (
    <AnimatePresence mode="wait">
      {isOpen && step ? (
        <motion.div
          key={step}
          ref={attachDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onKeyDown={handleKeyDown}
          data-tutorial-step={step}
          variants={scrimVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          data-tutorial-placement={placement}
          className={`fixed inset-0 z-[85] flex justify-center px-4 font-sans ${PLACEMENT_CLASS[placement]}`}
          style={placement === 'top' ? { paddingTop: 'calc(var(--phone-system-top, 59px) + 8px)' } : undefined}
        >
          <motion.div
            variants={cardVariants}
            className="w-full max-w-[342px] rounded-2xl border border-white/10 bg-game-dossier p-5 text-game-text shadow-2xl"
          >
            {step === 'complete' ? (
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-game-elevated">
                  {renderStepIcon('complete')}
                </div>
                <h2 id={titleId} className="text-ios-title-3 font-semibold text-game-text">
                  Xuất sắc, xong Màn 0
                </h2>
                <p className="mt-2 text-ios-subheadline text-game-text-secondary">
                  Bạn đã nắm trọn 4 bước điều tra: Xem - Ghim - Nối dây - Đối chất.
                </p>

                <div className="mt-4 w-full rounded-xl border border-white/10 bg-game-elevated p-3.5 text-left">
                  <div className="mb-1 flex items-center gap-2 text-game-text">
                    <IoAlertCircleOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-game-amber" />
                    <span className="text-ios-footnote font-semibold">Nhắc nhỏ trước khi vào Màn 1</span>
                  </div>
                  <p className="text-ios-footnote text-game-text-secondary">
                    Hỏi tội khi chưa đủ chứng cứ sẽ bị trừ lượt nghi ngờ. Nhớ nối đủ các cặp bằng chứng chốt để gom trọn 3 sao nhé.
                  </p>
                </div>

                <div className="mt-5 flex w-full flex-col gap-2">
                  <button
                    type="button"
                    onClick={onEnterLevel1}
                    className="touch-target-min min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-game-crimson px-4 py-3 text-ios-headline text-game-text active:scale-[0.98] active:opacity-85 transition-[transform,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
                  >
                    <span>Vào Màn 1 ngay</span>
                    <IoArrowForwardOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={onReplayLevel0}
                    className="touch-target-min min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-4 py-2 text-ios-subheadline font-medium text-game-text-secondary hover:text-game-text active:opacity-75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                  >
                    <IoRefreshOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    <span>Chơi lại Màn 0</span>
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <StepHeader step={step} titleId={titleId} />
                <div className="mt-3 text-ios-subheadline leading-relaxed text-game-text-secondary">
                  <StepBody step={step} />
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={onSkipGuide}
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
          <div className="mt-3 rounded-xl border border-white/10 bg-game-elevated p-3">
            <p className="text-ios-footnote font-semibold text-game-text">
              Cách tính sao (từ Màn 1 trở đi)
            </p>
            <ul className="mt-2 space-y-2 text-ios-footnote text-game-text-secondary">
              {STAR_RULES.map((rule) => (
                <li key={rule.stars} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">{renderStarIcons(rule.stars)}</span>
                  <span>
                    <span className="font-semibold text-game-text">{rule.label}:</span> {rule.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-ios-footnote text-game-text-muted">
            Yên tâm, Màn 0 là màn tập nên bạn cứ thử thoải mái, không lo bị thua đâu nhé.
          </p>
        </div>
      );
  }
};
