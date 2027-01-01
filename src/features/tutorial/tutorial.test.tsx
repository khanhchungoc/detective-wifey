import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  TUTORIAL_STORAGE_KEY,
  TutorialHintButton,
  TutorialPopupGuide,
  createInitialTutorialState,
  deriveLevel0Pins,
  skipGoalWhenProgressed,
  replayTutorialHint,
  dismissCurrentPopup,
  readLevel0Status,
  skipTutorialGuide,
  triggerTutorialStep,
  writeLevel0Status,
  type Level0TutorialContext,
  type TutorialStepId,
  resolveNextTutorialStep,
  TUTORIAL_STEP_DELAY_MS,
} from './index';

function baseTutorialContext(overrides: Partial<Level0TutorialContext> = {}): Level0TutorialContext {
  return {
    activeAppId: 'home',
    notebookOpen: false,
    messagesThreadId: null,
    phoneContactId: null,
    hasMessagesPin: false,
    hasPhonePin: false,
    hasUnrelatedPin: false,
    aliasVerified: false,
    alibiVerified: false,
    confrontationActive: false,
    levelCompleted: false,
    goalDismissed: true,
    controlCenterLearned: true,
    sixthSenseTried: true,
    ...overrides,
  };
}

describe('Level 0 Tutorial state helpers', () => {
  it('initializes at the opening goal step with goal already in seenSteps', () => {
    const state = createInitialTutorialState();
    expect(state).toEqual({
      activeStep: 'goal',
      dismissedCurrentPopup: false,
      guideSkipped: false,
      seenSteps: ['goal'],
      completed: false,
    });
  });

  it('dismisses the current popup without losing activeStep or seenSteps', () => {
    const initial = createInitialTutorialState();
    const dismissed = dismissCurrentPopup(initial);
    expect(dismissed.activeStep).toBe('goal');
    expect(dismissed.dismissedCurrentPopup).toBe(true);
    expect(dismissed.seenSteps).toEqual(['goal']);
    expect(dismissCurrentPopup(dismissed)).toBe(dismissed);
  });

  it('triggers each unseen coaching step once and ignores duplicate triggers', () => {
    let state = createInitialTutorialState();
    state = dismissCurrentPopup(state);

    state = triggerTutorialStep(state, 'open_messages');
    expect(state.activeStep).toBe('open_messages');
    expect(state.dismissedCurrentPopup).toBe(false);
    expect(state.seenSteps).toEqual(['goal', 'open_messages']);

    const dismissedMessages = dismissCurrentPopup(state);
    const repeated = triggerTutorialStep(dismissedMessages, 'open_messages');
    expect(repeated).toBe(dismissedMessages);
    expect(repeated.dismissedCurrentPopup).toBe(true);

    const openedNotebook = triggerTutorialStep(dismissedMessages, 'open_notebook');
    expect(openedNotebook.activeStep).toBe('open_notebook');
    expect(openedNotebook.seenSteps).toEqual(['goal', 'open_messages', 'open_notebook']);
  });

  it('suppresses subsequent coaching popups after skipTutorialGuide but still displays complete', () => {
    let state = createInitialTutorialState();
    state = skipTutorialGuide(state);
    expect(state.guideSkipped).toBe(true);
    expect(state.dismissedCurrentPopup).toBe(true);

    const suppressed = triggerTutorialStep(state, 'pin_message');
    expect(suppressed).toBe(state);
    expect(suppressed.seenSteps).not.toContain('pin_message');

    const completed = triggerTutorialStep(suppressed, 'complete');
    expect(completed.activeStep).toBe('complete');
    expect(completed.dismissedCurrentPopup).toBe(false);
    expect(completed.completed).toBe(true);
    expect(completed.seenSteps).toContain('complete');
  });

  it('resolves the linear steps in order and sets delay within 1-2 seconds', () => {
    expect(TUTORIAL_STEP_DELAY_MS).toBeGreaterThanOrEqual(1000);
    expect(TUTORIAL_STEP_DELAY_MS).toBeLessThanOrEqual(2000);
    const next = (overrides: Partial<Level0TutorialContext> = {}) =>
      resolveNextTutorialStep(baseTutorialContext(overrides));
    const pins = { hasMessagesPin: true, hasPhonePin: true };

    expect(next({ goalDismissed: false })).toBeNull();
    expect(next()).toBe('open_messages');
    expect(next({ activeAppId: 'messages' })).toBe('open_messages');
    expect(next({ activeAppId: 'messages', messagesThreadId: 'thread_l0_001' })).toBe('pin_message');
    expect(next({ hasMessagesPin: true })).toBe('find_contact');
    expect(next({ hasMessagesPin: true, activeAppId: 'phone' })).toBe('find_contact');
    expect(next({ hasMessagesPin: true, activeAppId: 'phone', phoneContactId: 'contact_l0_001' })).toBe(
      'pin_contact_note',
    );
    expect(next(pins)).toBe('open_notebook');
    expect(next({ ...pins, notebookOpen: true })).toBe('connect_alias');
    expect(next({ ...pins, aliasVerified: true })).toBe('find_contradiction');
    expect(next({ ...pins, aliasVerified: true, alibiVerified: true })).toBe('start_confrontation');
    expect(next({ levelCompleted: true, confrontationActive: true })).toBe('complete');
  });

  it('shows the menu tip once at the start, and never holds back step 2', () => {
    const fresh = baseTutorialContext({ controlCenterLearned: false });
    expect(resolveNextTutorialStep(fresh)).toBe('open_control_center');
    expect(resolveNextTutorialStep({ ...fresh, goalDismissed: false })).toBeNull();
    expect(resolveNextTutorialStep(fresh, ['goal', 'open_control_center'])).toBe('open_messages');
    // The player opened the menu before, left the home screen, or already has a pin.
    expect(resolveNextTutorialStep({ ...fresh, controlCenterLearned: true })).toBe('open_messages');
    expect(resolveNextTutorialStep({ ...fresh, activeAppId: 'messages' })).toBe('open_messages');
    expect(resolveNextTutorialStep({ ...fresh, hasMessagesPin: true })).toBe('find_contact');
  });

  it('resumes the normal steps after an early confrontation closes without victory', () => {
    const early = { hasMessagesPin: true };
    expect(resolveNextTutorialStep(baseTutorialContext({ ...early, confrontationActive: true }))).toBe(
      'confrontation_rules',
    );
    expect(resolveNextTutorialStep(baseTutorialContext(early))).toBe('find_contact');
  });

  it('shows wrong_clue once and does not advance on wrong pins', () => {
    const ctx = baseTutorialContext({ hasUnrelatedPin: true });
    expect(resolveNextTutorialStep(ctx)).toBe('wrong_clue');
    expect(resolveNextTutorialStep(ctx, ['wrong_clue'])).toBe('open_messages');
    expect(
      resolveNextTutorialStep(
        baseTutorialContext({ hasUnrelatedPin: true, hasMessagesPin: true, hasPhonePin: true }),
      ),
    ).toBe('open_notebook');
  });

  it('counts only the right records as progress', () => {
    const none = { hasMessagesPin: false, hasPhonePin: false, hasUnrelatedPin: false };
    expect(deriveLevel0Pins([])).toEqual(none);
    expect(
      deriveLevel0Pins([
        { sourceApp: 'messages', evidence: { recordId: 'msg_l0_003_01', conversationId: 'thread_l0_003' } },
        { sourceApp: 'phone', evidence: { recordId: 'contact_l0_002' } },
      ]),
    ).toEqual({ ...none, hasUnrelatedPin: true });
    expect(
      deriveLevel0Pins([
        { sourceApp: 'messages', conversationId: 'thread_l0_001', messages: [{ recordId: 'msg_l0_001_02' }] },
        { sourceApp: 'phone', evidence: { recordId: 'call_l0_001' } },
      ]),
    ).toEqual({ ...none, hasMessagesPin: true, hasPhonePin: true });
    expect(
      deriveLevel0Pins([
        { sourceApp: 'messages', evidence: { recordId: 'msg_l0_002_05' } },
        { sourceApp: 'photos', evidence: { recordId: 'photo_l0_001' } },
      ]),
    ).toEqual(none);
  });

  it("counts the wife's other messages as a wrong pin, but not when the alibi message is with them", () => {
    const wife = (...recordIds: string[]) => [{
      sourceApp: 'messages',
      conversationId: 'thread_016',
      messages: recordIds.map(recordId => ({ recordId })),
    }];
    expect(deriveLevel0Pins(wife('msg_l0_002_03')).hasUnrelatedPin).toBe(true);
    expect(deriveLevel0Pins(wife('msg_l0_002_03', 'msg_l0_002_05')).hasUnrelatedPin).toBe(false);
  });

  it('skips the goal card when saved pins show the player is past it', () => {
    const initial = createInitialTutorialState();
    expect(skipGoalWhenProgressed(initial, deriveLevel0Pins([]))).toBe(initial);
    const resumed = skipGoalWhenProgressed(
      initial,
      deriveLevel0Pins([{ sourceApp: 'phone', evidence: { recordId: 'contact_l0_001' } }]),
    );
    expect(resumed.dismissedCurrentPopup).toBe(true);
  });

  it('replays a hint after it was seen or the guide was skipped', () => {
    const seen = triggerTutorialStep(createInitialTutorialState(), 'open_messages');
    const replayed = replayTutorialHint(skipTutorialGuide(seen), 'open_messages');
    expect(replayed).toMatchObject({
      activeStep: 'open_messages',
      dismissedCurrentPopup: false,
      guideSkipped: false,
    });
    expect(replayed.seenSteps).toEqual(['goal', 'open_messages']);
  });
});

describe('Level 0 Tutorial localStorage persistence', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to not_started in SSR environments without window', () => {
    expect(readLevel0Status()).toBe('not_started');
    expect(() => writeLevel0Status('completed')).not.toThrow();
  });

  it('reads and writes valid Level0Status values safely', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
    });

    expect(readLevel0Status()).toBe('not_started');

    writeLevel0Status('skipped');
    expect(store.get(TUTORIAL_STORAGE_KEY)).toBe('skipped');
    expect(readLevel0Status()).toBe('skipped');

    writeLevel0Status('completed');
    expect(readLevel0Status()).toBe('completed');

    store.set(TUTORIAL_STORAGE_KEY, 'corrupted_value');
    expect(readLevel0Status()).toBe('not_started');
  });

  it('handles storage exceptions gracefully', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    });

    expect(readLevel0Status()).toBe('not_started');
    expect(() => writeLevel0Status('completed')).not.toThrow();
  });
});

describe('TutorialPopupGuide component', () => {
  const baseProps = {
    onDismiss: vi.fn(),
    onSkipGuide: vi.fn(),
    onEnterLevel1: vi.fn(),
    onReplayLevel0: vi.fn(),
  };

  const allSteps: readonly TutorialStepId[] = [
    'goal',
    'open_control_center',
    'open_messages',
    'pin_message',
    'find_contact',
    'pin_contact_note',
    'open_notebook',
    'connect_alias',
    'find_contradiction',
    'start_confrontation',
    'wrong_clue',
    'confrontation_rules',
    'complete',
  ];

  it('renders nothing when hidden or when step is null', () => {
    expect(renderToStaticMarkup(<TutorialPopupGuide {...baseProps} step="goal" visible={false} />)).toBe('');
    expect(renderToStaticMarkup(<TutorialPopupGuide {...baseProps} step={null} visible={true} />)).toBe('');
  });

  it('keeps every guide card short, because players do not like to read', () => {
    for (const step of allSteps.filter(id => id !== 'complete')) {
      const html = renderToStaticMarkup(<TutorialPopupGuide {...baseProps} step={step} visible={true} />);
      const body = html.match(/<p>(.*?)<\/p>/)![1].replace(/<[^>]+>/g, '');
      expect(body.split(/\s+/).length, `${step}: ${body}`).toBeLessThanOrEqual(25);
    }
  });

  it('never uses backdrop-blur, border-l-4, 0,4 giây, Zola, font-mono, or em dashes across all steps', () => {
    for (const step of allSteps) {
      const html = renderToStaticMarkup(
        <TutorialPopupGuide {...baseProps} step={step} visible={true} />,
      );
      expect(html).not.toContain('backdrop-blur');
      expect(html).not.toContain('border-l-4');
      expect(html).not.toContain('border-t-4');
      expect(html).not.toContain('bg-game-backdrop');
      expect(html).not.toContain('0,4');
      expect(html).not.toContain('Zola');
      expect(html).not.toContain('font-mono');
      expect(html).not.toContain('—');
    }
  });

  it('renders Step 1 (goal) with centered light scrim, no step counter or list, Bắt đầu thôi, and compact borderless Bỏ qua', () => {
    const html = renderToStaticMarkup(
      <TutorialPopupGuide {...baseProps} step="goal" visible={true} />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('bg-black/35');
    expect(html).toContain('Có gì đó sai sai');
    expect(html).not.toContain('Bước');
    expect(html).not.toContain('<li');
    expect(html).toContain('Bắt đầu thôi');
    expect(html).toContain('border-0 bg-transparent px-2 min-h-[44px]');
    expect(html).toContain('>Bỏ qua</button>');
    expect(html).not.toContain('Bỏ qua hướng dẫn');
    expect(html).toContain('<svg');
  });

  it('renders coach cards with placement, side labels, guidance and Đã hiểu action', () => {
    const cases: Array<[TutorialStepId, 'top' | 'bottom', string, string, string]> = [
      ['open_control_center', 'bottom', 'Mẹo', 'Menu game ở đâu?', 'vuốt từ trên xuống'],
      ['sixth_sense', 'top', '', 'Giác quan thứ 6', 'con mắt'],
      ['open_messages', 'top', '', 'Ai nhắn giờ này?', 'Tùng Sửa Xe'],
      ['pin_message', 'top', '', 'Giọng này lạ quá', 'Nhấn giữ'],
      ['find_contact', 'top', '', ' là ai?', 'Danh bạ'],
      ['pin_contact_note', 'top', '', 'Ghi chú này là sao?', 'Ghi chú'],
      ['open_notebook', 'top', '', 'Ghép lại xem', 'mép phải'],
      ['connect_alias', 'bottom', '', 'Một người hai tên?', 'Phóng to bảng'],
      ['find_contradiction', 'bottom', '', 'Anh có ở công ty thật?', 'tấm ảnh anh gửi'],
      ['start_confrontation', 'top', '', 'Hết đường chối', 'Đối chất'],
      ['wrong_clue', 'top', 'Gợi ý', 'Chưa phải cái này', 'Tùng Sửa Xe'],
    ];

    for (const [step, placement, eyebrow, title, snippet] of cases) {
      const html = renderToStaticMarkup(<TutorialPopupGuide {...baseProps} step={step} visible={true} />);
      expect(html).toContain(`data-tutorial-placement="${placement}"`);
      expect(html).toContain(placement === 'top' ? 'translateY(-28px)' : 'translateY(28px)');
      // Coach cards do not block: no scrim, and only the card takes touches.
      expect(html).toContain('pointer-events-none');
      expect(html).toContain('pointer-events-auto');
      expect(html).not.toContain('aria-modal');
      expect(html).not.toContain('bg-black');
      expect(html).toContain(eyebrow);
      expect(html).not.toContain('Bước');
      expect(html).toContain(title);
      expect(html).toContain(snippet);
      expect(html).toContain('Đã hiểu');
      expect(html).toContain('>Bỏ qua</button>');
    }
  });

  it('renders confrontation_rules centered, with one short rule and no star promise', () => {
    const html = renderToStaticMarkup(
      <TutorialPopupGuide {...baseProps} step="confrontation_rules" visible={true} />,
    );

    expect(html).toContain('bg-black/35');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Luật đối chất');
    expect(html).toContain('Chọn câu mình có bằng chứng. Màn 0 không tính thua.');
    expect(html).not.toMatch(/\d sao/);
    expect(html).toContain('Vào hỏi tội thôi');
  });

  it('outlines the target of a step, but never the clue the player must find', () => {
    const render = (step: TutorialStepId) =>
      renderToStaticMarkup(<TutorialPopupGuide {...baseProps} step={step} visible={true} />);
    expect(render('open_messages')).toContain('[data-launch-app="messages"]');
    expect(render('connect_alias')).toContain('node_alias_tung');
    expect(render('pin_message')).not.toContain('data-tutorial-outline');
  });

  it('asks to close the notebook first on the steps that happen on the phone', () => {
    const render = (step: TutorialStepId, notebookOpen: boolean) =>
      renderToStaticMarkup(
        <TutorialPopupGuide {...baseProps} step={step} visible={true} notebookOpen={notebookOpen} />,
      );
    expect(render('open_messages', true)).toContain('Đóng Sổ tay');
    expect(render('open_messages', false)).not.toContain('Đóng Sổ tay');
    expect(render('connect_alias', true)).not.toContain('Đóng Sổ tay');
  });

  it('offers a hint button that moves to the top in the notebook', () => {
    const render = (visible: boolean, notebookOpen: boolean) =>
      renderToStaticMarkup(
        <TutorialHintButton visible={visible} notebookOpen={notebookOpen} onPress={vi.fn()} />,
      );
    expect(render(false, false)).toBe('');
    expect(render(true, false)).toContain('Xem lại gợi ý');
    expect(render(true, false)).toContain('h-11 w-11');
    expect(render(true, false)).toContain('bottom:');
    expect(render(true, true)).toContain('top:');
  });

  it('renders complete step with centered scrim, normal-level reminder, and Level 1 / Replay actions', () => {
    const html = renderToStaticMarkup(
      <TutorialPopupGuide {...baseProps} step="complete" visible={true} />,
    );

    expect(html).toContain('bg-black/35');
    expect(html).toContain('Xuất sắc, xong Màn 0');
    expect(html).toContain('Tìm, Ghim, Nối, Đối chất.');
    expect(html).toContain('Từ Màn 1');
    expect(html).toContain('đều mất 1 lượt.');
    expect(html).not.toContain('sao');
    expect(html).toContain('Vào Màn 1 ngay');
    expect(html).toContain('Chơi lại Màn 0');
    expect(html).toContain('min-h-[48px]');
    expect(html).not.toContain('>Bỏ qua</button>');
  });

  it('starts every tutorial step scrim and card from Motion initial states for open/close animation', () => {
    for (const step of allSteps) {
      const html = renderToStaticMarkup(
        <TutorialPopupGuide {...baseProps} step={step} visible={true} />,
      );
      expect(html).toContain('opacity:0');
      expect(html).toContain('transform:translateY(');
    }
  });
});
