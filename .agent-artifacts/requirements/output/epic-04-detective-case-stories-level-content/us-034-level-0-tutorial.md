---
type: Requirement Story
epic: "Epic 04: Level 0 Tutorial & Husband Thịnh Level 1 Case Content (Release 1)"
status: draft
description: "Streamlined Level 0 tutorial case for Husband Thịnh using 3 existing apps (Phone, Zola, Photos) and a step-by-step popup guide."
tags: [requirement, user-story, tutorial, level-0, popup-guide]
timestamp: "2026-11-28"
---

# US-034 - Level 0 Tutorial: Bữa cà phê tăng ca (Popup Guide)

### Epic: [Level 0 Tutorial & Level 1 Case Content](./epic.md)

As a Player, I want a short, easy introductory tutorial level with step-by-step popup guidance using only existing phone apps.

---

### Canonical Wireframe Reference

- **ASCII Wireframe (Screen SSOT)**: [wireframe-level-0-tutorial-popup-guide.md](./wireframes/wireframe-level-0-tutorial-popup-guide.md) (Phase 1 - awaiting user signoff)
- **Level Design Story SSOT**: [husband-profile.md](../../stories/husband-01/husband-profile.md), [level-00-storyboard.md](../../stories/husband-01/level-00-storyboard.md), [level-00.md](../../stories/husband-01/level-00.md), [level-00-phone-data.md](../../stories/husband-01/level-00-phone-data.md)

---

### Acceptance Criteria

1. **Entry, Skip & Replay**: On first play, the Level Selector Hub ([US-036](../epic-01-virtual-phone-app-ecosystem/us-036-husband-carousel-level-selector-hub.md)) displays Level 0 ("Màn 0: Bữa cà phê tăng ca") with a `"Đề xuất"` badge alongside unlocked Level 1. Players can start Level 0, skip directly to Level 1 without marking Level 0 complete, or replay Level 0 anytime as a fresh run without affecting normal-case progress.
2. **Mid-Case Replay Guard**: Starting a Level 0 replay while another case is active prompts `"Tập lại từ đầu?"` with `"Tiến độ màn chính được giữ."`, offering `"Chơi lại"` (starts fresh Level 0) and `"Ở lại"` (keeps current case).
3. **Existing Apps Only & Zero Locks**: Level 0 runs as a declarative case dataset (`src/data/cases/husband_01/level_00/`) with zero puzzle locks (`lockChallenges: []`). Only 3 existing implemented apps are active: `internet-messaging` (Zola), `phone` (Điện thoại), and `photos` (Thư viện ảnh). The remaining 9 apps are listed in `grayedOutAppIds` and cannot be opened.
4. **Opening Goal Popup & Notification Hook**: Immediately upon entering Level 0 (`22:15`, `54%`, `5G`), an opening popup explains the game's core objective (inspect the husband's phone, pin evidence, connect clues in the notebook, and confront him to expose the truth). After dismissing it (`"Bắt đầu"`), two seconds later a single zero-spoiler notification toast (`toast_001`) appears from `internet-messaging`: `"Tùng Sửa Xe: Áo khoác anh để quên em cất rồi, mai rảnh em gửi lại nhé."`
5. **Step-by-Step Popup Guide (9 numbered steps)**: A compact popup card with short Vietnamese instructions, a primary `"Đã hiểu"` (`"Bắt đầu thôi"` on Step 1) button, and a secondary `"Bỏ qua"` button (all controls >= 44x44px, Ionicons SVGs, zero emojis). The counter `"Bước n / 9"` covers only these steps:
   1. `goal`: game objective.
   2. `open_messages`: open **Tin nhắn** and read `"Tùng Sửa Xe"`.
   3. `pin_message`: long-press the most suspicious message, then tap **Ghim**.
   4. `find_contact`: open **Điện thoại**, **Danh bạ**, `"Tùng Sửa Xe"`.
   5. `pin_contact_note`: long-press the **Ghi chú** content.
   6. `open_notebook`: tap the small notebook icon at the right edge of the screen.
   7. `connect_alias`: tap the board to zoom, then tap both cards to connect them (both are Tùng Sửa Xe).
   8. `find_contradiction`: gives one hint (read the husband's night message to **Vợ** again, look closely at the photo he sent, pin both, connect). It does not state the answer.
   9. `start_confrontation`: tap **Đối chất** in the notebook.
   - Card text follows the Minimal Text rule in [game-design-system.md](../../../project-knowledge-base/solution-context/design-system/game-design-system.md).
   - Unnumbered card `sixth_sense` (after `open_control_center`, before `open_messages`): asks for one press of the eye button, which costs no use ([US-022](../epic-02-investigation-suspicion-mechanics/us-022-giac-quan-thu-6-sixth-sense-app-badging-hint-engine.md)). It closes when the press gives a hint.
   - Unnumbered cards: `open_control_center` (eyebrow `"Mẹo"`, on the home screen after `goal`, marks the arrow of the pull-down menu, shown once, skipped if the player opened that menu before), `wrong_clue` (eyebrow `"Gợi ý"`, shown once when an unrelated pin exists and an alias pin is still missing) and `confrontation_rules` (eyebrow `"Luật đối chất"`, says to choose lines that have evidence, and that Level 0 cannot be lost).
   - Cards sit at the top, except `open_control_center`, `connect_alias` and `find_contradiction` (bottom) and `goal`, `confrontation_rules`, completion (center).
6. **Real Action Progression, Skip & Replay Hint**: The next popup triggers only after the real action succeeds (never auto-pin or auto-connect). Wrong pins do not advance. An early confrontation that closes without victory resumes the normal steps. `"Bỏ qua"` hides coaching popups for the current run. A `"Xem lại gợi ý"` button (>= 44px high) reopens the current hint at any time, also after skip.
7. **Safe Tutorial Confrontation**: Confrontation uses the existing scripted beat-by-beat evaluation (`confrontation.json`) with 2 required edges (`edge_l0_alias_identity`, `edge_l0_alibi_laptop`). The cafe photo (`edge_l0_alibi_photo`) is deniable. Premature confrontation or accusing the innocent red herring (`"Chị Hằng In Ấn"`) displays contextual feedback (`"Chứng cứ chưa đủ."` or the roast line) and returns the player to investigate without causing case loss or deleting pinned cards/connections.
8. **Completion Popup**: Completing the confrontation with both required edges marks Level 0 complete locally and opens the completion popup `"XONG MÀN 0!"`, stating the life rule of normal levels (it promises no star grades) with two actions: `"Vào Màn 1"` and `"Chơi lại Màn 0"`.
9. **Error Handling**: If Level 0 case data fails to load, display `"Chưa mở được."` with `"Thử lại"` and `"Vào Màn 1"`, preserving all normal-case progress and completion flags.

---

### Out of Scope

| OOS ID | Description |
|--------|-------------|
| OOS01 | Sixth Sense rules (defined in `US-022`). |
| OOS02 | Puzzle locks (`lockChallenges`), banking/ecommerce/SMS apps, and mid-tutorial session resume. |
| OOS03 | Generating new photo artwork (`photo_l0_001`) before story approval (handled in level-designer Step 7). |

---

### Non-functional Requirements

| Requirement | Description |
|-------------|-------------|
| Touch & Accessibility | Popup guide buttons meet >= 44x44px touch targets, use Ionicons SVGs (Zero-Emoji Policy), support keyboard/screen-reader focus, and respect `prefers-reduced-motion`. |
| Progress Isolation | Level 0 practice cards, connections, and completion status are stored separately from normal-case dossiers and never overwrite Level 1 progress. |
| Zero Hardcoded App Logic | Level 0 case data uses existing app views (`internet-messaging`, `phone`, `photos`) purely via declarative case JSON. |

---

### Open Questions

| Question ID | Question | Impact |
|-------------|----------|--------|
| Q01 | Approve the Level 0 story (`level-00-storyboard.md`, `level-00.md`, `level-00-phone-data.md`) and Phase 1 ASCII wireframe (`wireframe-level-0-tutorial-popup-guide.md`) before generating `photo_l0_001` artwork and implementing `level_00/` JSON? | Approved on 2026-11-28; cleared for implementation. |
