---
type: App Features Specification
app_id: wife_notebook
app_name: Wife's Detective Notebook & Final Decision Hub
vietnamese_name: Sổ Tay Bắt Ghen Của Vợ
status: approved
description: "Comprehensive functional features, zero-spoiler long-press pinning, split-section dossier (suspects & evidence locker), suspect-evidence linkage, and final verdict accusation hub for the Wife's Detective Notebook."
tags: [app-features, wife-notebook, suspect-board, evidence-locker, verdict-hub, schema, functional-spec]
timestamp: "2026-12-15"
---

# Sổ Tay Bắt Ghen Của Vợ - Functional Features Specification

---

## 1. Functional Overview

*Sổ Tay Bắt Ghen Của Vợ* is the player's personal detective dossier and command center. It floats omnipresently on the phone shell, allowing the wife to track suspicious individuals and pin forensic evidence encountered across all parody apps without any UI spoilers. The notebook provides a split-section dossier where wifey links incriminating evidence directly to suspect profiles, culminating in the final confrontation and verdict accusation hub.

---

## 2. In-App Features & User Interactions

### 2.1. Right-Edge-Docked Investigation Tab (`NotebookTab`)
* Compact `46×52px` single-surface tab docked flush to the right edge of the phone shell (vertically draggable along the right edge), featuring the `IoJournalOutline` notebook icon and a dynamic circular top-left counter badge displaying pinned evidence count (case number exposed via `aria-label`). Tapping opens the detective corkboard overlay.
* The "Giác Quan Thứ 6" button sits under the tab and moves with it. It gives 3 hints per level ([US-022](../../../../../requirements/output/epic-02-investigation-suspicion-mechanics/us-022-giac-quan-thu-6-sixth-sense-app-badging-hint-engine.md)). The notebook has no hint button.

### 2.2. Zero-Spoiler Universal Long-Press Pinning & Pinned Marker Sync
* **No UI Visual Cues Before Pinning**: Parody apps contain zero spoiler giveaways on unpinned items (no glowing borders, no clue icons, no warning boxes, no static "+ Ghim" buttons).
* **Long-Press Gesture ($\ge 380\text{ms}$) & Keyboard Fallback**: Pressing and holding for $380\text{ms}$ (or pressing `Enter`/`Space` on keyboard focus) on any interactive story narrative element (`StoryEvidenceTarget`) triggers a subtle haptic pulse (`navigator.vibrate(50)`), highlights the selected item over a blurred scrim, and opens the dark contextual `UniversalEvidenceModal` with a single Vietnamese action row (`"Ghim vào Sổ tay"`).
* **Player-Pinned Red Bookmark Marker**: Once an item (message, call log, transaction, order, photo, note, etc.) is pinned by the player, `StoryEvidenceTarget` renders a non-interactive red circular bookmark badge (`IoBookmark`) synchronized with `PlaySession.taggedSuspects`. Removing the item in the notebook removes the badge automatically.
* **Quick Unpin at Source**: Long-pressing an already-pinned item opens the same contextual menu that says the item is pinned and offers `"Bỏ ghim"` and `"Đóng"`. Unpinning also removes the strings tied to that card.
* **Universal Pinning & Decoys**: Any narrative element (true clue or innocent decoy) can be pinned into the Notebook's unplaced clue drawer. The system never warns or rejects decoys during investigation to preserve mystery.

### 2.3. Detective Corkboard Node Canvas (`BangNoiDay`) 
* **2D Tap-to-Connect Corkboard (`US-015`)**:
  - Players place pinned cards from the bottom drawer (`Khay Manh Mối Thu Thập`) onto the 2D corkboard and tap Node A then Node B to connect yarn strings. Red and thicker strings mark undeniable evidence, and all other strings are yellow (rules in US-015, section 5).
  - Each card includes a `[Loc]` (`IoNavigateOutline`) deep-link button to jump back to the source app and highlight the original record while minimizing the notebook into a top `[Quay lại Sổ tay]` pill.
  - Displays the proven question counter (`X/3`).
* **Full-Context Evidence Reader (`EvidenceContextModal`)**:
  - Tapping `... Xem thêm` on clamped long entries or inline media thumbnails opens `EvidenceContextModal` to read complete untruncated timeline details and inspect/play attached photos or videos without leaving the board.
  - Renders details directly on the plain aged-paper background without yellow entry highlights and omits footer action buttons (`Đi tới nguồn` / `Đóng`) with compact mobile padding to maximize readable space; closes via the header `×` button, backdrop tap, or `Escape`.
### 2.4. Beat-by-Beat Interrogation & Dynamic Excuse Engine (`[ Đối chất ]` - `US-016`, `US-017`, `US-033`)
* **Preflight & Automatic Graph Evaluation**: Tapping `[Đối chất]` opens the two-step Darkroom Dossier (`ConfrontationConfirmModal`) to pick a pinned suspect and review the proven links, then launches `ConfrontationModal` (`z-80`) without manual card slotting.
* **Scripted Beat-by-Beat Interrogation (`caseConfig.confrontationScript`)**:
  1. **Beat 1 (`opening`)**: Presents exactly 1 opening question in the vertical numbered choice list. The husband returns a `confident` denial and the game advances to Beat 2.
  2. **Beats 2..N (`beat`)**: Types out the husband's reply (`13px` muted subtitle with tap/key-to-skip) before revealing and enabling up to 4 numbered vertical choices (`1`-`4` keys, touch, or `ArrowUp`/`ArrowDown`). `isBeatChoiceSatisfied` checks whether the selected option is the lead of a won beat (undeniable evidence or a combined pair, and the accused suspect matches `groundTruth.culpritSuspectId`). Rules are in US-016, criterion 4:
     - **Relevant questions only**: `getVisibleBeatChoices` keeps the questions that match evidence on the board. The rules are in US-016, criterion 4.
     - **False Branch (`failed` / `smug`)**: Missing evidence, red herring choices, or wrong-suspect accusations trigger the husband's `smug` rebuttal (a `deniedReplies` entry can replace the default), lock `canAccuse = false` (hiding all accusation/verdict actions), show only `[Quay lại điều tra]`, and cost **1 life at once**, so a reload cannot refund it. When no life is left, the game over screen opens after the player leaves the result.
     - **True Branch (`nervous` -> `broken`)**: Advances progress along the `- • -` rail, shifts mood through `nervous` on intermediate beats to `broken` on the final key evidence beat, and unlocks `ending` (`canAccuse = true`).
  3. **Step `End` (`ending` -> `resolved`)**: Unlocks the single closing card of `script.ending` (divorce or forgive) after the breakdown reply finishes typing. The closing run is the same for every level with an `ending`. After the confession finishes, a short pause leads to a second cut-in of the wife pointing, with a dark guilty sting (`verdict`). A tap skips it. Then the background music gives way to a looping drumroll (`drumroll`) and the single closing card shows. A tap on the card stops the drumroll with a hit. The husband replies and the verdict panel opens. Both wife cut-ins stay animated under reduced motion. The card picture follows the `outcome` of the choice. Then it stamps the case verdict matching `groundTruth.verdict`, awards stars (3 stars with no life lost in the level run, 2 with one lost, 1 with two or more lost (wrong PINs count too; Level 0 is always 3)), Wife Title, comedic roast summary, `[Tạo thẻ Roast khoe MXH]`, and level progression CTA.

---

## 3. Declarative State Contract

```typescript
export type ConfrontationMood = 'confident' | 'smug' | 'nervous' | 'broken';
export type ConfrontationSlot = 'up' | 'right' | 'down' | 'left';
export type ConfrontationStepPhase = 'opening' | 'beat' | 'failed' | 'ending' | 'resolved';

export interface ScriptedConfrontationState {
  phase: ConfrontationStepPhase;
  husbandName: string;
  husbandMood: ConfrontationMood;
  husbandLine: string | null;
  lastWifeLine: string | null;
  topic: string | null; // null outside beats, and when the lead has no card on the board
  beatIndex: number;
  totalBeats: number;
  currentStepIndex: number;
  totalSteps: number;
  verifiedBeatCount: number;
  hitSeq: number;
  choices: Array<{ choiceId: string; slot: ConfrontationSlot; wifeLine: string }>;
  canAccuse: boolean;
  selectedEndingChoiceId: string | null;
  verdict: 'innocent' | 'cheating' | 'sugar_relationship';
  stars: 0 | 1 | 2 | 3;
  wifeTitle?: string;
  narrativeRoast?: string;
  currentStrikes: number;
  newStrikesRemaining: number;
  isMaxStrikesReached: boolean;
  isWrongSuspect: boolean;
}
```
