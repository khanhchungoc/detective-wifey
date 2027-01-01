---
type: Requirement Story
epic: "Epic 02: Clue Inspection, Puzzle Unlocks, Hints & Suspicion Engine"
status: implemented
description: "A button under the notebook tab gives three hints per level, each as a wife's own musing, and marks the app to open."
tags: [requirement, user-story, hint, sixth-sense]
timestamp: "2027-01-01"
---

# US-022 - Giác Quan Thứ 6 (Sixth Sense) Hint

### Epic: [Investigation & Suspicion Mechanics](./epic.md)

As a Player, I want to ask for a hint at any place in the phone when I am stuck.

### Canonical Wireframe Reference

- [As-built ASCII wireframe, revision 3](./wireframes/wireframe-sixth-sense.md).

### Acceptance Criteria

1. The button sits directly under the notebook tab at the right edge. The two move as one block when dragged and keep separate taps. It is visible on the launcher and inside apps. A floating button is allowed (this replaces the 2026-10-21 decision).
2. The button shows an eye with light rays, the uses left (`3/3`) and a circular ring that fills during the cooldown. It has no countdown digits.
3. A new hint targets the first clue in the level's authored order (`sixthSense` in `meta.json`) that is not pinned and whose question has no complete undeniable proof. `meta.json` is the only source of the hint lines.
4. A new hint costs one of 3 uses per level and starts a 30-second real-time cooldown. The guided press of the Level 0 tutorial costs no use.
5. A new hint plays a two-second animated cut-in of the wife's eyes with a drum sting (a still picture under reduced motion) over a dimmed, blurred screen. Then the eyes stay still and the line shows below them in large bright text. A tap during the animation skips to the line. The next tap or Escape closes the layer. It never closes by itself. The app name is part of the sentence.
6. While the last hinted clue is not pinned, a press shows the same layer again for free, with still eyes and no sound, also during the cooldown or with no use left.
7. The target app icon pulses at most two times, then keeps a static ring with a small eye badge. Pinning the clue removes the mark. The correct content inside the app is not marked.
8. When no clue is left, the layer says `Đủ manh mối rồi. Chỉ cần kết nối được với nhau nữa thôi.` at no cost. If the level has no valid hint data, it says `Chưa có gợi ý.` at no cost.
9. Uses, cooldown and the open target persist through reload. Replay or a level change resets them. A confrontation verdict closes the button for that case.

### Out of Scope

Answer-revealing hints, paid hints, automatic evidence collection, and changes to confrontation scoring.

### Non-functional Requirements

| Requirement | Description |
|---|---|
| Accessible feedback | The button label says the uses left and the seconds to wait. The hint line is a status message. Reduced motion shows the cut-in and the mark without animation and moves the ring without a transition. |
| State isolation | Hint state belongs to the active case session. No server, account or analytics is introduced. |

### Dependencies

[Case schema](../epic-01-virtual-phone-app-ecosystem/us-001-declarative-case-content-schema-engine.md), [launcher](../epic-01-virtual-phone-app-ecosystem/us-002-virtual-phone-shell-container-8-app-home-grid.md), and [notebook](../epic-03-wife-notebook-verdict-social-sharing/us-015-wife-split-section-investigation-notebook-suspect-evidence-linkage-hub.md).

### Open Questions

None.

### Citations

[Discovery of 2026-10-21](../elicitation/2026-10-21-level-0-tutorial-sixth-sense.md), partly replaced by the user feedback on the build preview.
