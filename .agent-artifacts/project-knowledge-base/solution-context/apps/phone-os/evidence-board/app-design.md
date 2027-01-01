---
type: App Design Specification
app_id: evidence_board
app_name: Detective Evidence Board & Confrontation Hub
vietnamese_name: Bảng Bằng Chứng (formerly Sổ Tay Bắt Ghen)
status: approved
description: "UI/UX layouts for the Cold War darkroom Detective Evidence Board (corkboard), universal evidence pinning menu, and Confrontation Room, inheriting tokens from Game App Design System."
tags: [app-design, evidence-board, wife-notebook, suspect-board, evidence-locker, verdict-hub, ui-ux, design-system, branding]
timestamp: "2026-12-15"
---

# Bảng Bằng Chứng (Detective Evidence Board) - App Design & UI/UX Specification

> **Design System Reuse & Inheritance**:
> Bảng Bằng Chứng consumes its Cold War Darkroom color palette (`--game-*`), aged paper/Polaroid/sticky-note materials, overhead fluorescent spotlight lighting, and `SNAP`/`POP` motion vocabulary directly from the canonical [Game App Design System](../../../design-system/game-design-system.md), while inheriting container dimensions, `.glass-elevated` modal backdrops, and `>= 44x44px` touch target standards from [Phone OS Master Design](../app-design.md). This document defines the corkboard, evidence pinning menu, and confrontation layouts.

---

## 1. Brand Identity & Parody Theme

| Attribute | Specification |
|---|---|
| **Feature Name** | **Sổ Tay Bắt Ghen** (*Wife's Detective Notebook & Final Decision Hub*) |
| **Slogan / Tagline** | *"Lưới trời lồng lộng - Tay vợ khó thoát"* |
| **Real-World Parody** | Detective Case Dossier / Marital Journal |
| **Visual Persona** | Cold War Darkroom Evidence Board (inspired by *COD: Black Ops Cold War*). Styled like a plain dark slate board under overhead fluorescent light, cream paper evidence cards pinned with crimson pins, and red/yellow yarn connections. |
| **Architectural Role** | Omnipresent right-edge case-file tab on the virtual phone shell (`NotebookTab`: dark `46x52px` tab that matches the dark board, `IoJournalOutline`, evidence counter badge). The player drags it vertically (or uses `ArrowUp`/`ArrowDown`), and the position persists in `localStorage`. Also accessible from the phone shell Notification Dropdown (`US-038`). The Sixth Sense button sits under the tab, 16px apart, and moves with it (`US-022`). |

---

## 2. Visual Design System & Color Tokens

```
┌────────────────────────────────────────────────────────┐
│       COLD WAR DARKROOM EVIDENCE COLOR PALETTE         │
├────────────────────────────────────────────────────────┤
│ Backdrop / Shell:     Deep Midnight    #080B0F         │
│ Board Canvas:         Darkroom Slate   #0F151D         │
│ Evidence Paper Card:  Aged Light Paper #F5F1E8         │
│ Polaroid Paper:       Cool Polaroid    #EEF2F6         │
│ Film Photo Frame:     Photo Matte White #FBFAF7        │
│ Sticky Note Title:    Matte Post-It    #F6E271         │
│ Paper Border:         Aged Paper Edge  #C9BFAE         │
│ Masking Tape Accent:  Cold War Tape    #D4B44C         │
│ Casefile Sheet:       Darkroom Folder  #141A22         │
│ Card Primary Text:    Deep Slate       #0F172A         │
│ Card Metadata Text:   Slate Secondary  #475569         │
│ Contradiction / CTA:  Crimson Alert    #E11D48 / #DC2626│
│ Innocent / Verified:  Emerald Signal   #22C55E         │
│ Neutral String:       Evidence Yellow  #FBBF24         │
├────────────────────────────────────────────────────────┤
│       INTERROGATION DARKROOM TOKENS (notebook.css)     │
├────────────────────────────────────────────────────────┤
│ Option Card Surface:  Darkroom Choice  rgba(15,22,34,.85)
│ Choice Primary Ink:   Cool Off-White   #F1F5F9         │
│ Husband Subtitle Ink: Slate Dialogue   #94A3B8         │
│ Wife Recall / Meta:   Muted Slate      #78889C         │
│ Wife Speaker Tag:     Muted Steel Blue #7D9BB8         │
│ Husband Speaker Tag:  Muted Dusty Rose #B57684         │
│ Soft Deck Divider:    Hairline Veil    rgba(255,255,255,.08)
└────────────────────────────────────────────────────────┘
```

* **Canvas Material**: Plain deep darkroom slate (`#0F151D`) with no chalk words or doodles and no independent light sources, framed by the wooden rails and a vignette that sits under the cards, so card text is never dimmed.
* **Single Overhead Fluorescent Lamp Motion (`FluorescentLampHighlight` via `motion/react`)**:
  * **Startup Ignition & Ambient Flicker**: On notebook open, the overhead fluorescent tube runs a brief ignition flicker (`0.85s`) followed by a subtle periodic ambient double-dip (`0.42s`, `[1, 0.45, 0.94, 0.62, 1]`) every `8.5s` (`repeatDelay: 8.5`) so the board remains steady ~95% of the time for comfortable reading.
  * **Unified Full-Board Lighting & Dimming**: A `z-0` full-board radial light wash (`inset-0`) emanating from the overhead tube (`50% 0%`) animates 1:1 with the tube, while an inversely synced `z-[25]` full-board dimming veil (`roomDimmerEl`, inside an `isolate` canvas container so it never dims the bottom dock or `z-40` banners) darkens the entire board, yarn strings, and pinned evidence cards in lockstep whenever the lamp dips.
  * **Performance & Accessibility**: Animates `opacity` only (`will-change-[opacity]`, never `box-shadow`) and falls back to static lighting when `useReducedMotion()` (`prefers-reduced-motion`) is active.
* **Physical Paper Cards**: One template for every source app (`EvidenceCard`, `.corkboard-paper-card`), one pin at top centre, no sticky note, tape, timeline rail or per-entry delete button. Card text is `font-sans` only. Inside `UnorganizedDrawer`, unplaced slips retain compact `#E6EBF0` / `#B8C4D0` list styling.
  * **Header**: 32px contact picture with the source app badge on its bottom-right corner (the app icon fills the slot when no person is known), name to the right, `text-card-title` (14px). A group chat card is titled by the group; each message shows its sender above the text, in the style of the time line.
  * **Body**: at most 7 content lines (a time line counts 1, the media row 2). Matching keys (phone and account numbers) come first, then the newest entries, drawn oldest to newest (`planCardContent`). Time is `dd/mm · hh:mm` with `↗` sent or `↙` received (screen-reader text only for the words).
  * **Overflow**: `+N chi tiết` (44px hit area) opens the full evidence view. Every selected card also has the `Phóng to` tab, and the full view holds the per-message delete.
  * **Media**: one 48x36 thumbnail with a `+N` badge and the sender's caption. A photo with no chat shows a large 4:3 picture under the header. A tap on a picture opens the full view, except while a string waits for its second card.
  * **Match**: one tilted red `Khớp` stamp.
* **Confrontation Dossier**: Sealed darkroom casefile (`#141A22`, uniform `#2A3544` border without left crimson spine or protruding file tab), cool-gray physical Polaroid frames (`#EEF2F6` / `#E6EBF0`), and compact swipeable dark-mode evidence linkage cards (`.dossier-evidence-card`, `#0B1119`).

* **Typography (handwriting + system sans)**: All text on board cards, and names on the dossier and the verdict, use Pangolin (`font-handwriting`). All other text uses `font-sans`. `.soft-type` in `src/index.css` renders all of it at weight 400. The red rubber stamp (`font-dossier`) keeps its own font and weight.
  * Notebook Header: `text-ios-footnote` / `font-sans` uppercase (`#F1F5F9` on darkroom header `#090C10` - `#111722`).
  * Card name: `text-ios-subheadline` `font-handwriting`; body: `text-ios-footnote` `font-handwriting` (`#0F172A`); time line: `text-ios-caption-3` (10px); `+N chi tiết`: `text-ios-caption-1`.
  * Suspect Polaroid / Dossier Title: `text-ios-callout` ($16\text{px}$ Regular, `#0F172A`).
  * Node Snippet & Metadata: `text-ios-footnote` ($13\text{px}$ Regular, `#475569`, contrast $\ge 4.5:1$).
  * Confrontation CTA: `text-ios-headline` ($17\text{px}$ Regular).
* **Ergonomics & Touch Targets**:
  * Right-edge case-file tab (`NotebookTab`): 28px visible, `46x52px` touch area, vertical drag.
  * All header buttons (`[Đóng]`, `[Đối chất]`) and node `[Loc]` deep-link buttons enforce $\ge 44 \times 44\text{px}$ touch targets (`.touch-target-min`).

---

## 3. UI Wireframes & Layout Architecture

### 3.1. Contextual Long-Press Pinning Menu (`UniversalEvidenceModal` - US-011)

> **Trigger**: Long-press ($\ge 380\text{ms}$) or keyboard `Enter`/`Space` on any interactive story narrative element (`StoryEvidenceTarget`) in any parody app.  
> **Backdrop & Placement**: Blurred dimmed scrim (`bg-black/60 backdrop-blur-md`) with the selected narrative target visually highlighted above the scrim (`ring-2 ring-white/75`) and a compact `.glass-elevated` dark context menu (`--sys-surface-elevated` / `rgba(15, 23, 42, 0.90)`, `rounded-[16px]`, `role="dialog"`, `aria-modal="true"` with focus trap) anchored beneath (or above/centered when near edges). Dismisses on backdrop tap or `Escape`.
> **Pinned Marker State**: After pinning, `StoryEvidenceTarget` displays a non-interactive red circular bookmark badge (`#EF4444` with white Ionicons `IoBookmark`) synced across all apps; re-triggering on a pinned item switches the action row to `"Bỏ ghim khỏi Sổ tay"`.

```
┌────────────────────────────────────────────────────────┐
│ (Blurred dimmed backdrop over underlying app screen)   │
│                                                        │
│ ╔════════════════════════════════════════════════════╗ │
│ ║ "Tối nay 20h48 anh qua kiểm tra đường điện nhé!"   ║ │ <- Highlighted target
│ ╚════════════════════════════════════════════════════╝ │
│ ┌────────────────────────────────────────┐             │
│ │ Tối nay 20h48 anh qua kiểm tra đường...│             │ <- text-ios-subheadline (#FFF)
│ │ Zola · 15/10 · 20:48                   │             │ <- text-ios-footnote (#94A3B8)
│ ├────────────────────────────────────────┤             │
│ │ Ghim vào Sổ tay            [IoBookmark]│             │ <- Single ≥44px action row
│ └────────────────────────────────────────┘             │    (or "Bỏ ghim khỏi Sổ tay")
└────────────────────────────────────────────────────────┘
```

---

### 3.2. Detective Corkboard Node Canvas (`WifeNotebookModal` - US-015, US-022, US-033)

> **Layout**: Fullscreen overlay (`z-50`) with a full-bleed 2D red-string chalkboard (`CorkboardCanvas`). A small tools bar sits at the top right, opposite the tutorial hint button. It shows icons and the proven question tally only (`1/3` recentres the board, a grid icon arranges the cards), with full names for screen readers. For a few seconds after a delete, a cut or an arrange, an undo arrow joins the same bar. There is no separate undo strip. The main `[Đối chất]` button is centred at the bottom (it shows a check icon when all questions are proven). A separate square close button sits at the bottom right. All of them use the `rounded-xl` corners of the common game buttons. While a card or a string is selected, the tools bar shows `Chạm thẻ thứ hai` / `[Huỷ]` or `[Bỏ chọn]` / `[Cắt dây]`. `[Đối chất]` and close never disappear.
> **Opening view**: With at least one clue and no saved view, the wall shows for `700ms`, then the camera flies to the clue cluster (zoom `0.9` to `1.0`). A pointer on the board cancels the flight. Reduced motion opens in focus view. A saved view always wins.

```
┌────────────────────────────────────────────────────────┐
│ [Close] Đóng            SỔ TAY             [MiniMap]   │
│                                        [Đối chất]      │
├────────────────────────────────────────────────────────┤
│   ┌────────────────────┐        ┌────────────────────┐ │
│   │ [Mask] VỎ BỌC [Loc]│        │ [Phone] SĐT  [Loc] │ │
│   │ "Anh Tuấn Thợ Điện"│══(Vàng)═╡ 0988886677         │ │
│   │ [Zola] 23:44       │        │ [Phone] [Shopoo]   │ │
│   └────────────────────┘        └─────────┬──────────┘ │
│                                           │ (Vàng)     │
│                                 ┌─────────▼──────────┐ │
│                                 │ [Target] THỦ PHẠM  │ │
│                                 │ Nguyễn Thu Hương   │ │
│                                 └────────────────────┘ │
├────────────────────────────────────────────────────────┤
│ TIẾN ĐỘ ĐIỀU TRA: [||||||||||||||] 2/3 Câu đã đủ chứng cứ│
│ [Zoom: -] [100%] [Zoom: +]  [Auto-Arrange]  [Center]   │
├────────────────────────────────────────────────────────┤
│ [Drawer: ^] KHAY MANH MỐI MỚI (2 thẻ chưa đưa lên bảng)│
│ ┌────────────────────────────────────────────────────┐ │
│ │ [Card: SMS 1900] [Đưa lên bảng] [ [Loc] Tới nguồn ]│ │
│ └────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

* **Yarn String Visual Types (`CorkboardCanvas`)**:
  * **Undeniable evidence**: Red solid (`#DC2626`) and thicker. The group of the string proves undeniable evidence, or the evidence of the string is part of a completed combined pair (US-015, section 5).
  * **All other strings**: Yellow solid (`#FBBF24`). A cut string makes the game compute the colours again.
  * **No extra marks**: A contradiction string has no mark of its own. There is no group dimming and no group label.
  * **Material**: Thin twine (`2.25px`, selected `3.25px`), 75% opacity, soft shadow, and a knot at each pin. Strings run under the cards, with a faint copy on top so the player can follow them.
  * **Path (`calculateYarnStringCurve`)**: The string runs straight from pin to pin with only a slight gravity sag. It never bends around a card. `[Xếp gọn]` prefers layouts where strings do not cross card text. It keeps up to 8 cards in two columns, so a phone shows both columns. Bigger sets use the wide board.
  * **Selected State**: Preserves the edge's type color while increasing stroke weight (`2.75`) and opacity (`0.85`).
* **Evidence Cards**: See the card template in section 2. The actions of the selected card hang below it as paper tabs. New cards fill two columns. The lamp hangs above the board, so shadows on and under the cards are subtle and fall straight down (no sideways offset). Automatic camera moves keep text at 11px or more (`READABLE_MIN_ZOOM`) and keep the top bar and bottom dock clear (`FRAME_INSET`); a taller board starts under the top bar and is panned.
* **Press and Drag**: A tap does not lift a card. A card lifts and comes to the front only when the finger moves it. Tying a string does not select the second card.
* **Pairing & Match Feedback**: The first pin turns amber and the top bar asks for the second card. Each link gets a short answer above `[Đối chất]` for `2.6s`, also announced to screen readers: `Khớp. Chứng cứ này anh ta không chối được.`, `Hai manh mối này ghép lại thì hết đường chối.`, `Có liên quan, nhưng anh ta vẫn chối được.`, `Hai manh mối này chưa khớp.`, or `Hai thẻ này đã nối rồi.` (US-015, criterion 3.6).
* **Crisp Canvas Zoom Architecture (`CorkboardCanvas`)**:
  * **One Transform for Pan & Zoom**: Cards keep one fixed layout size. Pan and zoom use one GPU transform (`translate3d(...) scale(...)`) on the card plane and on the board surface. Never use CSS `zoom` here: it lays out every card again, so the zoom pauses and text lines wrap differently. During movement the plane holds `will-change: transform`. At rest the hint is removed, so the browser redraws the text sharply at the new size.
* **Source Deep-Link (`[Loc]` / `IoNavigateOutline`)**: Tapping `[Loc]` on any node or drawer card jumps directly to the source app and message/record while minimizing the notebook into a top floating banner (`[Pill: QuayLaiSoTay] Quay lại Sổ tay Điều tra`, `z-70`, `#E11D48`).
* **Full-Context Evidence Reader Modal (`EvidenceContextModal`)**:
  * Opens when tapping `+N chi tiết`, a card picture or the `Phóng to` tab.
  * Uses `.corkboard-paper-card` with the top crimson marker pin, header (contact film-frame avatar / source app icon, `.corkboard-sticky-note` title, `Nguồn: <app>`, and top-right `×` close button with `aria-label="Đóng"`).
  * **No footer action bar**: Omits the bottom `"Đi tới nguồn"` and `"Đóng"` buttons; players dismiss via the header `×` button, backdrop tap, or `Escape` key (source deep-linking stays on corkboard `[Loc]` and drawer cards).
  * **Plain paper content details (`ClueTimelineRail` in `relaxed` mode)**: Renders full untruncated timeline entries and uncropped/playable `EvidenceMediaFrame` directly on the aged-paper surface with **no yellow highlight background** on entries (auto-scrolling to the tapped entry via `highlightedEntryId` without a background tint).
  * **Compact mobile-first spacing**: Uses tighter padding and vertical density (`p-2.5 sm:p-4` overlay, `max-h-[86vh] sm:max-h-[82vh]`, `px-3 pb-2.5 pt-4 sm:px-4 sm:pb-3 sm:pt-5` header, `px-3 py-2.5 sm:px-4 sm:py-3` scrollable body, and `space-y-3` relaxed timeline spacing) to maximize visible evidence details on mobile screens.

---

### 3.3. Pre-Confrontation Dossier (`ConfrontationConfirmModal`), Interrogation Room & Shareable Roast Card (`ConfrontationModal` - US-016, US-017)

> **Preflight Dossier (`ConfrontationConfirmModal`, `z-75`)**: Before launching confrontation, tapping `[Đối chất]` opens the suspect picker, then a short confirm box:
>   1. **Step 1 ("Chọn nghi phạm")**: Suspect cards, with a stamp on each suspect who is already unmasked. Name and picture come from the person card of that suspect on the board (the last one pinned if several). Linking an identity adds the stamp and hint only. Evidence-only cards never name a suspect. The real photo and name of the culprit show only on the winning screen.
>   2. **Step 2 (confirm box)**: The shared `ConfirmDialog` asks "Đối chất {suspect}?". It always shows one warning line about the cost of a failed run, whatever the board holds, so it never hints at the result. If the board has no string yet, a second line says so. The box shows no evidence. The buttons are "Điều tra thêm" and "Vào việc!". "Vào việc!" plays a two-second cut-in of the wife pointing, with the drum sting of the sixth sense (shared `src/shared/ui/CutIn.tsx`). A tap skips it. The cut-in stays animated under reduced motion. The interrogation room, its music and its voice start only after the cut-in.
>
> **Interrogation Room (`ConfrontationModal`, `z-80`)**: Fullscreen darkroom room (`max-w-[480px] h-[100dvh]`) driven by `caseConfig.confrontationScript`. Parts live in `components/interrogation/`.
>   1. **Stage**: Overhead lamp cone on the unframed husband photo (`husband-01-mood-{confident,smug,nervous,broken}.webp`, transparent, one shared frame and desk edge). All four moods show the person and shirt of the canonical mugshot (`src/shared/assets/husband-01-dossier-portrait.webp`). Header: one row with one height and one surface. Left: close. Right: sound. Center, under the lamp: one tally mark per remaining turn (lost turns fade). A tap opens a tooltip that explains the count. The husband name stays only as the screen-reader title.
>   2. **Paper transcript**: The husband's reply is the largest text. The wife's line is above it and is never truncated. Long lines scroll. Lines type out in sync with the recorded audio, and a tap skips.
>   3. **Question cards**: Flat paper cards with red numbers. Level 0 cards print the exact spoken line. Levels 1-3 beat and ending choices print the short neutral `cardLabel`, and the full `wifeLine` is spoken after the pick. Beats show only questions about evidence on the board (rules in US-016, criterion 4). Beat choices are shuffled once per opened room, so position and length never give away the answer. The free way out is a dialogue card of the same style, always last in every beat. It prints the wife line from `src/shared/content/gatherMore.json`. A tap plays her line and the husband reply, then closes the room, with no lost life and no leave dialog. Number keys and the arrow keys follow the displayed order.
>   4. **Endings and verdict**: A divorce-papers picture on a divorce card, then a large red verdict stamp on a case sheet with the culprit's real photo and name, stars, Wife Title and roast. Only a win shows that photo. No phone notification shows in the room. The epilogue message waits until the player leaves the verdict, then shows for 7 seconds under the header of the next screen (`EpilogueNotice`). The roast share button stays hidden until US-017 ships.

```
┌────────────────────────────────────────────────────────┐
│ [X]              ĐỐI CHẤT · THỊNH          [Eye 0/5]   │
│                    -  •  -  -                          │
│                   (Overhead Lamp)                      │
│               Unframed Comic Thịnh                     │
│            (confident -> nervous -> broken)            │
│   Vợ : "Thịnh, anh có gì lừa dối tôi không?"           │
│   Thịnh : "Lừa dối gì? Anh họp tới tối mịt mới về..."  │
│                                                        │
├────────────────────────────────────────────────────────┤
│ ANH TUẤN THỢ ĐIỆN LÀ AI?                               │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [1] Thợ điện nào dùng chung số 0988886677...       │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [2] Thảo PT California nhắn riêng cho anh...       │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [3] Lan Anh Kế Toán đòi anh chuyển tiền...         │ │
│ └────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

* **Confrontation Motion Vocabulary (`confrontationMotion.ts` & `HusbandCharacterImage.tsx`)**:
  * **Narrative vs Responsive**: System-driven dialogue, mood cross-fades, and spotlight shifts use `NARRATIVE_IN` (`240ms` ease-out) and faster `NARRATIVE_OUT` (`160ms`, ~0.7x entrance). Husband replies type out at `TYPEWRITER_CHAR_MS = 22ms` (`1600ms` max cap via `getTypewriterStepMs`) before unlocking the interactive deck. Direct button touches use `.confrontation-choice` `active:scale-[0.985]` (`85ms`) and `useSwipeBack`.
  * **Two-Spring Discipline**: `SNAP` (`stiffness: 400, damping: 40, mass: 1`, 0% overshoot) drives vertical choice list transitions with `40ms` stagger across up to 4 buttons once `isDeckReady` becomes true; `POP` (`stiffness: 400, damping: 26, mass: 1`, ~6.8% overshoot <= 8%) is reserved strictly for critical evidence hit recoil on Thịnh (`hitTrigger`) and stamping the final `End` verdict badge.
  * **Compositor & Accessibility Guardrails**: Animates exclusively `transform` and `opacity` (idle breathing, hit recoil, `broken` micro-tremble, spotlight pulse) and collapses all spatial motion and typewriter ticks to `150ms` opacity cross-fade + instant text reveal under `useReducedMotion()`.
* **Scripted Branching Outcomes**:
  * **Scripted False Branch (`phase: 'failed'`, `husbandMood: 'smug'`)**: Selecting a red herring, accusing the wrong suspect, or missing the evidence of the beat (US-016, criterion 4) triggers Thịnh's `smug` rebuttal (a `deniedReplies` entry can replace the default), locks `canAccuse = false` (zero accusation/verdict buttons rendered), displays only `[Quay lại điều tra]`, and deducts **+1 strike** upon exiting the room (except Level 0 `isSafePractice`).
  * **Scripted True Chain -> `End` (`confident -> nervous -> broken -> ending -> resolved`)**: Clearing every beat unlocks the single `script.ending` card of the level (divorce or forgive), then stamps the case verdict (`BẮT QUẢ TANG NGOẠI TÌNH` / `VẠCH TRẦN SUGAR MOMMY` / `MINH OAN CHỒNG VÔ TỘI`), 3 stars, Wife Title, comedic roast, `[Tạo thẻ Roast khoe MXH]`, and level progression CTA. The closing run is the same for every level with an `ending`. After the confession finishes, a short pause leads to a second cut-in of the wife pointing, with a dark guilty sting (`verdict`). A tap skips it. Then the background music gives way to a looping drumroll (`drumroll`) and the single closing card shows. A tap on the card stops the drumroll with a hit. The husband replies and the verdict panel opens. Both wife cut-ins stay animated under reduced motion. The card picture follows the `outcome` of the choice.
