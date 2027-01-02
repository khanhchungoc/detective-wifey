---
type: Requirement Story
epic: "Epic 03: Wife's Detective Notebook, Anytime Confrontation & Social Sharing"
status: draft
description: "Anytime confrontation trigger, dynamic excuse ladder evaluation, suspicion penalty on failure, and tiered star conviction."
tags: [requirement, user-story, confrontation, excuse-engine, verdict, epic-03]
timestamp: "2026-10-20"
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# US-016 - Anytime Confrontation Hub & Dynamic Excuse Engine ("Đối chất & Chối bay chối biến")

### Epic: [Epic 03](./epic.md)

As a Player (Wife), I want to initiate confrontation ("Đối chất") with the husband at any time to interrogate him beat-by-beat with my pinned evidence, listen to comedic excuses, and convict him for a 1-3 star victory.

### Canonical Wireframe Reference

- [ASCII Wireframe - Screen SSOT](./wireframes/wireframe-us-016-confrontation-hub.md)
- [Corkboard Canvas Wireframe Reference](./wireframes/wireframe-us-015-corkboard-node-canvas.md)
- Interactive HTML: pending ASCII signoff; not generated.

### Acceptance Criteria

1. Tapping the "Đối chất" action button from the Wife's Detective Notebook split bottom control bar (bottom-left) opens the Anytime Confrontation stage as a full-screen modal overlay (`z-index: 80`).
2. Opening confrontation automatically evaluates the player's active corkboard Knowledge Graph state (proven evidence and unmasked suspects; grading rules in [US-015](./us-015-wife-split-section-investigation-notebook-suspect-evidence-linkage-hub.md), section 5) against `caseConfig.groundTruth` without requiring manual card slotting or drag-and-drop submission.
3. **Suspect Selection & Dynamic Disguise Unmasking (Giai đoạn chọn nghi phạm & Lột trần vỏ bọc)**:
   - When launching confrontation, Step 1 presents the suspect selection tray (`"Chọn nghi phạm"`) displaying Polaroid cards for candidates present on the active corkboard.
   - **Initial Disguise State (Trước khi lột mặt nạ)**: If the player has pinned an alias contact (e.g., "Anh Tuấn Thợ Điện") but has not yet proven an evidence item with `unmasksSuspectId`, the Polaroid card displays the alias name, the disguise avatar (electrician toolbag), and the default stamp `"NGHI PHẠM"`.
   - **Unmasked Disguise State (Đã lột mặt nạ)**: When the player has proven an evidence item with `unmasksSuspectId` (for example, the late-night electrician call and the Shopee silk dress order with the matching phone number `0988886677`), the candidate card dynamically evolves:
     - The name and photo do not change. They are those of the suspect's person card on the board (the last one pinned if several). Evidence-only cards never name a suspect.
     - If that card shows the real name, a subtitle links the cover name: `Vỏ bọc: "Anh Tuấn Thợ Điện"` (paired with `IoGlassesOutline`).
     - The card displays the identity anchor: `Trùng SĐT: 0988886677` (paired with `IoCallOutline`).
     - The real photo and name of the culprit show only on the winning screen.
     - The stamp updates to `"ĐÃ LỘT MẶT NẠ"`.
   - Step 2 is a short confirm box (shared `ConfirmDialog`):
     - The title is "Đối chất {suspect}?".
     - One warning line always shows: the cost of a failed run and the turns left, the last-turn wording, or "Màn hướng dẫn: sai không mất lượt." on Level 0. It never depends on the chance of success.
     - If the board has no string yet, the box says so.
     - The box shows no evidence. The buttons are `Điều tra thêm` and `Vào việc!`.
4. **Beat-by-Beat Scripted Interrogation (`caseConfig.confrontationScript`)**:
   - When a case defines `confrontationScript`, confirming confrontation opens a 3-tier vertical dark interrogation room (`max-w-[480px] h-[100dvh]`, `bg-darkroom-bg` `#080B0F`) with an overhead spotlight illuminating Comic Husband (`HusbandCharacterImage`: `confident`, `smug`, `nervous`, `broken`), a minimalist `- • -` progress rail (`role="progressbar"`), character-anchored `13px` (`text-ios-footnote`) muted dual-speaker subtitles (`Vợ :` recall in `#78889C` and `Hoàng :` reply in `#94A3B8` with typewriter reveal), and a Vertical Numbered Choice List (`1`-`4` keycaps, `min-h-[48px]` touch targets, `ArrowUp`/`ArrowDown` + `1`-`4` desktop shortcuts).
   - **Beat 1 (`opening`)**: Presents exactly 1 opening question (`1`). The husband returns a `confident` denial and the game advances to Beat 2.
   - **Beats 2..N (`beat`)**: Types out the husband's reply (`TYPEWRITER_CHAR_MS = 22ms`, capped at `1600ms`, tap/key-to-skip, instant under `prefers-reduced-motion`) before revealing and enabling the vertical choice options (`isDeckReady`), keeping focus on the dialogue without competing screen highlights. Evaluates the chosen option against the proven evidence of that beat and suspect alignment. Each beat is one question with one claim, and no two questions prove the same claim. The order is who, then relationship or motive, then where. A beat is won when an `undeniable` item of the beat or its `combinedEvidence` pair is proven and the accused suspect is right:
     - **Relevant questions only**: A question shows only when a card about it is on the board (`confrontationRelevance.ts`). A lead (`isLead: true`) matches the cards of the true links of its beat, its `aboutSuspectId`, or its `evidenceRefIds`. A red herring matches its `aboutSuspectId` or its `evidenceRefIds`. If the beat has no match and the accused person is innocent, matching red herrings from the other beats show instead. In every other case with no match, the lead shows as its weak question. The beat heading hides when the lead has no card on the board.
     - **Wife lines**: If undeniable evidence wins the beat, the wife asks `wifeLine`. If only the combined pair wins it, she asks `combinedWifeLine`. If the beat is not won, she asks `unverifiedWifeLine` and the False Branch applies. A line states only facts inside every proof that can trigger it. `unverifiedWifeLine` never reveals an unlinked fact or a real name.
     - **Pinned but not linked**: The lead shows, with the weak question. A card prints `cardLabel` when the level data has one, else the exact line the wife will say in this board state. Level 0, 1 and 2 question cards have no `cardLabel`, so a correct string shows the strong question on the card.
     - **Graded questions** (built, Level 0, 1 and 2 data): A beat is graded when its lead has `unlinkedWifeLine`. It shows at most 3 cards and overrides the card, strike and mood rules of the other bullets here. A wrong accusation keeps the rules above.

       | Board for the beat | Cards shown | Pick the lead |
       |---|---|---|
       | Nothing proven, no undeniable proof pinned | `unverifiedWifeLine` + 2 weak | Not won, 1 strike |
       | One undeniable proof pinned, no related string | `unlinkedWifeLine` + 2 weak | Not won, no strike |
       | Only deniable evidence proven | `unlinkedWifeLine` (`unverifiedWifeLine` if no undeniable proof is pinned) + 1 weak | Not won, no strike |
       | Undeniable evidence or combined pair proven | `wifeLine` | Won |

       If deniable evidence is proven, no undeniable proof is pinned, and its `deniedReplies` entry has a `wifeLine`, the lead card and spoken line are that `wifeLine` instead of `unverifiedWifeLine` (audio ID `${choiceId}_wife_denied_${evidenceId}`).

       `unlinkedWifeLine` names the clues she found but not how they connect. A weak question (`isWeak`) or a red herring always costs 1 strike (none on Level 0). After a lead that is not won with no strike, the husband turns `nervous` and deflects without naming the missing string (`unlinkedReply`, or the matching `deniedReplies` entry), and the panel shows only `"Quay lại điều tra"`. While the lead is not won, at most one red herring shows: it takes a free slot or the place of the shorter weak question, and the longer weak question always stays. A won beat shows the lead and its red herrings, up to 3 cards. A lead asked with no proof gives the failed-panel reason "Chưa đủ bằng chứng. Đi tìm thêm rồi hỏi lại.". A graded beat never shows the `missingProof` text of the beat. Weak questions never show in another beat.
     - **Free way out**: A small text button (`Điều tra thêm`) sits below the cards in every beat, on all levels. A tap plays the wife line and the husband reply of `src/shared/content/gatherMore.json`, then closes the room. It costs no life. Level 0, 1 and 2 question cards have no `cardLabel` and print the spoken line.
     - **False Branch (`failed` / `smug`)**: Selecting a red herring, missing the evidence of the beat, or accusing a wrong suspect switches the husband to `smug` with a mocking rebuttal (`onFalse`), locks `canAccuse = false` (hiding all accusation/verdict buttons), displays only `"Quay lại điều tra"` once the reply finishes typing, and deducts **1 strike** at once, so a reload cannot refund it ("Caught Snooping" opens after the player leaves the result if strikes reach 0). Level 0 deducts no strike.
     - **Changed excuse (`deniedReplies`)**: If the beat is not won but the player has proven one of its deniable items, the first matching `deniedReplies` entry replaces `onFalse` (mood `smug`). The husband admits that part, changes his excuse, and the new excuse hints at the gap. He still escapes and the strike still applies. No reply contradicts what the player has linked. Audio ID: `${choiceId}_husband_denied_${evidenceId}`.
     - **True Branch (`nervous` -> `broken`)**: Advances beat progress, shifts mood through `nervous` on intermediate beats to `broken` on the final key evidence beat, and unlocks Step `End` (`phase: 'ending'`, `canAccuse = true`).
   - **Step `End` (`ending` -> `resolved`)**: Unlocks the single closing card of `script.ending` (divorce or forgive). The closing run is the same for every level with an `ending`. After the confession finishes, a short pause leads to a second cut-in of the wife pointing, with a louder orchestral stinger (`verdict`). A tap skips it. Then the background music gives way to a looping drumroll (`drumroll`) and the single closing card shows. A tap on the card stops the drumroll with a hit. The husband replies and the verdict panel opens. Both wife cut-ins stay animated under reduced motion. The card picture follows the `outcome` of the choice. The game stamps the outcome matching `groundTruth.verdict` (`cheating`, `sugar_relationship`, `innocent`), awards 1-3 stars (AC 8), custom Wife Title, comedic roast narrative, `"Tạo thẻ Roast khoe MXH"` (US-017), and level progression CTA (US-018).
5. **Levels without `confrontationScript`**: All level data uses `confrontationScript` and `knowledgeGraph.evidence`. Level data carries no smoking-gun flags, so links do not give partial stars.
6. Accusing an innocent red-herring suspect triggers specific over-jealous roast punchlines tailored to that suspect's alibi (`smug`) before returning to investigation.
7. All confrontation evaluation, beat state transitions, excuse branching, and star calculation execute 100% client-side without network calls or external server dependencies.
8. **Winning stars** depend on the lives lost in the level run: 3 stars with no life lost, 2 with one lost, 1 with two or more lost. A wrong PIN costs a life and counts too. Level 0 takes no life at confrontation and always gives 3 stars. Every win shows the same content (Wife Title, roast, ending choice, next level), whatever the stars. The best stars of a level never go down.

### Out of Scope

| ID | Description |
|---|---|
| OOS01 | Manual drag-and-drop evidence slots inside the confrontation view |
| OOS02 | Voice acting, audio clips, or animated video cutscenes for husband reactions |
| OOS03 | Microtransactions or paid hints to bypass failed confrontation strikes |
| OOS04 | Cloud backend synchronization or server-side score validation |

### Non-functional Requirements

| Requirement | Description |
|---|---|
| Platform | Follow existing [global NFRs](../vision-scope.md#4-key-constraints--non-functional-requirements-global); no new backend service. |
| UI & Accessibility | WCAG AA contrast ($\ge 4.5:1$), interrogation subtitle font size $13\text{px}$ (`text-ios-footnote`, subdued contrast `#78889C` / `#94A3B8`) paired with $16\text{px}$ (`text-ios-callout`) interactive choice options (her previous line hides while the choice cards show, on every screen height), minimum $44\text{px} \times 44\text{px}$ touch targets, instant typewriter bypass under `prefers-reduced-motion`, canonical Ionicons/vector SVGs (no raw emojis). |
| Performance | Graph evaluation and dialogue resolution complete in under 50ms upon tapping "Đối chất". |
| Data Consistency | Star rating and completion status persist strictly to local storage (`PlaySession.stars`). |

### Open Questions

None for confirmed behavior. ASCII signoff and team sizing remain pending; status stays draft.

### Citations

- [Signed-off target discovery](../elicitation/2026-10-20-us-011-us-016-pinning-confrontation.md)
- [US-015 Detective Corkboard Canvas](../epic-03-wife-notebook-verdict-social-sharing/us-015-wife-split-section-investigation-notebook-suspect-evidence-linkage-hub.md)
- [Level 1 Case Implementation](../epic-04-detective-case-stories-level-content/us-027-husband-01-level-1-case-implementation.md)
- [Wife's Notebook Features](../../../project-knowledge-base/solution-context/apps/phone-os/evidence-board/features.md)
- [Wife's Notebook Design](../../../project-knowledge-base/solution-context/apps/phone-os/evidence-board/app-design.md)
- Implemented runtime contracts: `src/features/wife-notebook/WifeNotebookModal.tsx`, `src/features/wife-notebook/confrontationEngine.ts`, `src/features/wife-notebook/components/ConfrontationModal.tsx`, `src/features/wife-notebook/components/HusbandCharacterImage.tsx`, `src/features/wife-notebook/confrontationMotion.ts`, `src/features/wife-notebook/graphEngine.ts`, `src/features/wife-notebook/level01Fixture.ts`

