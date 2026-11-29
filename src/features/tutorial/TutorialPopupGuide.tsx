import React, { useCallback, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  IoAlertCircleOutline,
  IoArrowForwardOutline,
  IoCallOutline,
  IoChatbubbleEllipsesOutline,
  IoCheckmarkCircleOutline,
  IoCompassOutline,
  IoFlashOutline,
  IoGitNetworkOutline,
  IoImagesOutline,
  IoInformationCircleOutline,
  IoJournalOutline,
  IoPeopleOutline,
  IoPersonOutline,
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

interface StepHeaderMeta {
  eyebrow: string;
  title: string;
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

const STEP_HEADER_META: Record<Exclude<TutorialStepId, 'complete'>, StepHeaderMeta> = {
  goal: {
    eyebrow: 'Bước 1 / 19',
    title: 'Chào mừng thám tử',
  },
  open_messages: {
    eyebrow: 'Bước 2 / 19',
    title: 'Mở Tin nhắn',
  },
  open_tung_thread: {
    eyebrow: 'Bước 3 / 19',
    title: 'Mở cuộc trò chuyện',
  },
  pin_message: {
    eyebrow: 'Bước 4 / 19',
    title: 'Ghim manh mối đầu tiên',
  },
  open_phone: {
    eyebrow: 'Bước 5 / 19',
    title: 'Mở ứng dụng Điện thoại',
  },
  open_contacts_tab: {
    eyebrow: 'Bước 6 / 19',
    title: 'Chuyển sang Danh bạ',
  },
  open_contact_detail: {
    eyebrow: 'Bước 7 / 19',
    title: 'Xem chi tiết liên hệ',
  },
  pin_contact_note: {
    eyebrow: 'Bước 8 / 19',
    title: 'Ghim ghi chú bí mật',
  },
  open_notebook: {
    eyebrow: 'Bước 9 / 19',
    title: 'Mở Sổ tay điều tra',
  },
  connect_alias: {
    eyebrow: 'Bước 10 / 19',
    title: 'Nối dây vạch mặt',
  },
  open_wife_messages: {
    eyebrow: 'Bước 11 / 19',
    title: 'Kiểm tra tin nhắn với Vợ',
  },
  pin_alibi_message: {
    eyebrow: 'Bước 12 / 19',
    title: 'Ghim lời khai ngoại phạm',
  },
  open_photos: {
    eyebrow: 'Bước 13 / 19',
    title: 'Mở ứng dụng Ảnh',
  },
  open_cafe_photo: {
    eyebrow: 'Bước 14 / 19',
    title: 'Xem ảnh quán cà phê',
  },
  open_photo_info: {
    eyebrow: 'Bước 15 / 19',
    title: 'Xem thông tin ảnh',
  },
  pin_photo_location: {
    eyebrow: 'Bước 16 / 19',
    title: 'Ghim địa điểm quán cà phê',
  },
  connect_alibi_pair: {
    eyebrow: 'Bước 17 / 19',
    title: 'Nối bằng chứng ngoại phạm',
  },
  start_confrontation: {
    eyebrow: 'Bước 18 / 19',
    title: 'Bắt đầu Đối chất',
  },
  confrontation_rules: {
    eyebrow: 'Bước 19 / 19',
    title: 'Chuẩn bị Đối chất',
  },
};

const EASE_IOS_SPRING = [0.16, 1, 0.3, 1] as const;
const EASE_EXIT = [0.4, 0, 1, 1] as const;

function isCenteredStep(step: TutorialStepId): boolean {
  return step === 'goal' || step === 'confrontation_rules' || step === 'complete';
}

function getPrimaryActionLabel(step: Exclude<TutorialStepId, 'complete'>): string {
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
    case 'open_tung_thread':
    case 'open_wife_messages':
      return <IoChatbubbleEllipsesOutline aria-hidden="true" className={iconClass} />;
    case 'pin_message':
    case 'pin_contact_note':
    case 'pin_alibi_message':
    case 'pin_photo_location':
      return <IoPinOutline aria-hidden="true" className={iconClass} />;
    case 'open_phone':
      return <IoCallOutline aria-hidden="true" className={iconClass} />;
    case 'open_contacts_tab':
      return <IoPeopleOutline aria-hidden="true" className={iconClass} />;
    case 'open_contact_detail':
      return <IoPersonOutline aria-hidden="true" className={iconClass} />;
    case 'open_notebook':
      return <IoJournalOutline aria-hidden="true" className={iconClass} />;
    case 'connect_alias':
    case 'connect_alibi_pair':
      return <IoGitNetworkOutline aria-hidden="true" className={iconClass} />;
    case 'open_photos':
    case 'open_cafe_photo':
      return <IoImagesOutline aria-hidden="true" className={iconClass} />;
    case 'open_photo_info':
      return <IoInformationCircleOutline aria-hidden="true" className={iconClass} />;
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

  const centered = step ? isCenteredStep(step) : false;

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
        : { opacity: 0, y: 28, scale: 0.98 },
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
          y: centered ? 8 : 20,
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
          className={`fixed inset-0 z-[85] flex justify-center px-4 font-sans ${
            centered ? 'items-center bg-black/35' : 'items-end bg-black/15 pb-8'
          }`}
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
                    Hỏi tội khi chưa đủ chứng cứ sẽ bị trừ điểm tin tưởng. Nhớ nối đủ các cặp bằng chứng chốt để gom trọn 3 sao nhé.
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
  step: Exclude<TutorialStepId, 'complete'>;
  titleId: string;
}

const StepHeader: React.FC<StepHeaderProps> = ({ step, titleId }) => {
  const meta = STEP_HEADER_META[step];

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-elevated">
        {renderStepIcon(step)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-ios-caption-1 font-medium tabular-nums text-game-text-muted">
          {meta.eyebrow}
        </p>
        <h2 id={titleId} className="text-ios-headline font-semibold text-game-text">
          {meta.title}
        </h2>
      </div>
    </div>
  );
};

const StepBody: React.FC<{ step: Exclude<TutorialStepId, 'complete'> }> = ({ step }) => {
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
          Vừa có tin nhắn từ <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> nghe hơi sai sai. Chạm mở ứng dụng <span className="font-semibold text-game-text">Tin nhắn</span> trên màn hình chính.
        </p>
      );
    case 'open_tung_thread':
      return (
        <p>
          Chạm vào cuộc trò chuyện của <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> để đọc nội dung tin nhắn.
        </p>
      );
    case 'pin_message':
      return (
        <p>
          Tìm tin nhắn đáng nghi nhất rồi <span className="font-semibold text-game-text">nhấn giữ</span> vào tin nhắn đó để lưu vào Sổ tay.
        </p>
      );
    case 'open_phone':
      return (
        <p>
          Chuẩn rồi! Giờ quay ra màn hình chính rồi mở ứng dụng <span className="font-semibold text-game-text">Điện thoại</span>.
        </p>
      );
    case 'open_contacts_tab':
      return (
        <p>
          Chạm vào mục <span className="font-semibold text-game-text">Danh bạ</span> ở thanh dưới cùng để tra người này.
        </p>
      );
    case 'open_contact_detail':
      return (
        <p>
          Chạm vào <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> để mở chi tiết liên hệ và xem ghi chú.
        </p>
      );
    case 'pin_contact_note':
      return (
        <p>
          Thấy ghi chú bí mật rồi chứ? <span className="font-semibold text-game-text">Nhấn giữ</span> vào phần <span className="font-semibold text-game-text">Ghi chú</span> (hoặc số điện thoại) để ghim danh tính thật.
        </p>
      );
    case 'open_notebook':
      return (
        <p>
          Bạn đã có 2 manh mối. Chạm nút <span className="font-semibold text-game-text">Sổ tay</span> ở góc dưới để ghép chứng cứ lại với nhau.
        </p>
      );
    case 'connect_alias':
      return (
        <p>
          Hai thẻ này đang khớp thông tin với nhau. Chạm lần lượt từng thẻ để nối dây và lật mặt danh tính thật của <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span>.
        </p>
      );
    case 'open_wife_messages':
      return (
        <p>
          Hay quá, <span className="font-semibold text-game-text">&quot;Tùng Gara&quot;</span> hóa ra là <span className="font-semibold text-game-text">Lê Ngọc Vy</span>. Giờ đóng Sổ tay và mở cuộc trò chuyện với <span className="font-semibold text-game-text">&quot;Vợ&quot;</span> trong Tin nhắn.
        </p>
      );
    case 'pin_alibi_message':
      return (
        <p>
          Tìm tin nhắn chồng nói <span className="font-semibold text-game-text">&quot;đang ngồi công ty fix lỗi gấp&quot;</span>, <span className="font-semibold text-game-text">nhấn giữ</span> để ghim lời khai vào Sổ tay.
        </p>
      );
    case 'open_photos':
      return (
        <p>
          Đã có lời khai! Giờ quay ra màn hình chính rồi mở ứng dụng <span className="font-semibold text-game-text">Ảnh</span>.
        </p>
      );
    case 'open_cafe_photo':
      return (
        <p>
          Chạm vào ảnh bàn nước quán cà phê để phóng to xem chi tiết.
        </p>
      );
    case 'open_photo_info':
      return (
        <p>
          Chạm biểu tượng <span className="font-semibold text-game-text">(i)</span> ở góc trên bên phải để kiểm tra thời gian và địa điểm chụp.
        </p>
      );
    case 'pin_photo_location':
      return (
        <p>
          <span className="font-semibold text-game-text">Nhấn giữ</span> vào thông tin địa điểm hoặc thời gian để ghim bằng chứng quán cà phê.
        </p>
      );
    case 'connect_alibi_pair':
      return (
        <p>
          Đủ bằng chứng rồi! Mở <span className="font-semibold text-game-text">Sổ tay</span> và nối tin nhắn của Vợ với ảnh quán cà phê.
        </p>
      );
    case 'start_confrontation':
      return (
        <p>
          Nối xong cả 2 cặp rồi! Bấm nút <span className="font-semibold text-game-text">Đối chất</span> ở góc dưới để hỏi tội chồng nhé.
        </p>
      );
    case 'confrontation_rules':
      return (
        <div>
          <p className="text-ios-subheadline text-game-text">
            Chọn câu hỏi khớp với dây bằng chứng bạn vừa nối để chồng hết đường chối cãi nhé.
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
