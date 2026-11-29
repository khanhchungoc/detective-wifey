---
type: Requirement Story
epic: "Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)"
status: draft
description: "Functioning local Safali browser (iOS 27 Liquid Glass Safari parody) using Phone OS design tokens and transparency, Start Page homescreen, live history typeahead suggestions, open tabs switcher, Safari-parody SVG icon, and source-preserving evidence pinning."
tags: [requirement, user-story, web-browser, safali, safari-parody, forensic-clues]
timestamp: "2026-11-29T03:55:00+07:00"
---

# US-007 - Safali Mobile Web Browser App Module (MVP)

### Epic: [Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)](./epic.md)

As a **Player**, I want Safali to open to an iOS 27-style Start Page using Phone OS Liquid Glass tokens, suggest matching history pages as I type in the URL bar, open visited pages and active tabs, and long-press pin page records into my Detective Notebook.

---

### Canonical Wireframe Reference

- **ASCII Wireframe (Screen SSOT)**: [Safali Mobile Browser ASCII Wireframe](./wireframes/wireframe-netsurf-browser.md)
- **Functional Specification**: [Safali Features](../../../project-knowledge-base/solution-context/apps/web-browser/features.md)
- **Visual Design Specification**: [Safali App Design](../../../project-knowledge-base/solution-context/apps/web-browser/app-design.md)
- **Phone OS Design Tokens**: [Design Tokens](../../../project-knowledge-base/solution-context/design-system/tokens.md)

---

### Acceptance Criteria

#### AC01: App Branding, SVG Icon & Phone OS Liquid Glass Design System
1. The browser app (`web-browser`) is branded as **Safali**, renders its Safari-parody SVG icon (`web-browser-icon.svg`) on the launcher, and mounts inside the shared phone shell without duplicating the status bar or Dynamic Island.
2. Safali consumes Phone OS design system tokens and Liquid Glass surfaces (`.glass-subtle`, `.glass-elevated`, `.glass-toast-light`, `.glass-scrim`, `--ios-label-*`, `text-ios-*`, `font-sans`, `.touch-target-min`), preserving automatic reduced-transparency fallbacks.
3. The floating bottom navigation bar includes a left circular `<` Back button (`.glass-toast-light`), a center dark translucent URL/search pill (`.glass-elevated` with document icon, editable input, and `↻` reload button), and a right circular `...` button (`.glass-toast-light`).

#### AC02: iOS 27 Start Page Homescreen (Default View)
1. Opening Safali when no tab is opened displays the iOS 27-style **Start Page (`start`)**, never the history list by default, with an empty URL input showing the placeholder `"Tìm kiếm hoặc nhập địa chỉ web"`.
2. The Start Page renders the Safali header (`Safali` / `Trang bắt đầu`), **Truy cập nhanh** translucent glass tiles (`Lịch sử` with page count and `Thẻ đang mở` with tab count), active **Thẻ đang mở** preview cards (if any), and a **Báo cáo quyền riêng tư** flavor card.
3. Tapping `Lịch sử` opens the `history` view; tapping `Thẻ đang mở` opens the `tabs` switcher; tapping an open tab card opens that page in `page` view.

#### AC03: Live History Typeahead & Address Bar Search
1. Typing into the bottom URL/search box displays a `.glass-toast-light` **`GỢI Ý TỪ LỊCH SỬ`** typeahead popover directly above the address bar listing matching pages from `history` (accent-insensitive, prioritizing title and URL over content, capped at 5 results).
2. Tapping a typeahead suggestion (or selecting with ArrowUp/ArrowDown + Enter) immediately opens that page in `page` view and closes the suggestion list; pressing Escape dismisses the suggestion list.
3. Submitting the URL input without picking a suggestion (IME-safe Enter) searches `history` + `tabs` (deduplicated by URL): an exact URL or single match opens `page` directly; 2+ matches open `results`; 0 matches open `results` showing `"Không tìm thấy trang"`.
4. Tapping `↻` resets unsubmitted input text to the current route's display URL without mutating level data.

#### AC04: Local Page Reader, Navigation Stack & `...` Menu
1. Tapping a history row, tab card, search result, or typeahead suggestion opens the `page` reader view showing the URL strip, title, optional timestamp, and blank-line-split `content` paragraphs.
2. Swiping right (`SlideStackView` / `useSwipeBack`) or tapping `<` steps back through the in-app stack (`start` / `history` / `tabs` / `results` / `page`).
3. Tapping `...` opens a `.glass-toast-light` floating menu dismissible via outside click, `...`, or `Escape` (restoring focus to `...`), containing read-only Safari-parody controls (`Chia sẻ`, `Thêm dấu trang`, `Tiến tới`, `Thẻ mới`, `Thẻ ẩn danh` disabled in Release 1) and a 3-column footer for **`Trang đầu`**, **`Lịch sử`**, and **`Thẻ (N)`**.

#### AC05: Zero-Spoiler Long-Press Pinning & `source` Integrity
1. History rows, tab cards (on Start Page and Tabs view), search result cards, and the opened page body are wrapped in `StoryEvidenceTarget` (`380ms` hold or `Enter`/`Space`) and pass `source: { caseId, recordId, clueRefId }` (`hist_026` carries `CLUE-BROW-05`).
2. Visible `"Nhấn giữ"` hint labels and static pin buttons are absent across all Safali views.

#### AC06: Declarative Data Reader & Read-Only Boundary
1. `readAppData` parses `history` and optional `tabs` (defaulting missing `tabs` to `[]`), preserving `id`, `title`, `url`, `content`, `time`, `timestamp`, and `clueRefId` without reading or fabricating `suspectName`.
2. Safali never embeds external iframes, makes network calls, edits/deletes history, or creates/closes tabs.

---

### Out of Scope

- Live internet browsing, external iframes, or real URL navigation.
- Incognito tab mode, date-grouped history headers (`Hôm nay`, `Hôm qua`), rich HTML/image page rendering, and `CLUE-BROW-01..04` (deferred to `US-039` in Epic 05).
- Creating/closing tabs, deleting browsing history, or persisting bookmarks.

---

### Dependencies

- [US-001 - Declarative Case & Content Schema Engine](./us-001-declarative-case-content-schema-engine.md)
- [US-002 - Virtual Phone Shell Container & Level-Based App Grid](./us-002-virtual-phone-shell-container-8-app-home-grid.md)
- [US-011 - Zero-Spoiler Universal Long-Press Clue & Suspect Pinning](../epic-02-investigation-suspicion-mechanics/us-011-zero-spoiler-universal-long-press-clue-suspect-pinning.md)

---

### Citations

- [Signed-off Safali Elicitation](../elicitation/2026-11-29-us-007-netsurf-browser.md)
- [Signed-off Safali ASCII Wireframe](./wireframes/wireframe-netsurf-browser.md)
- [Safali Features](../../../project-knowledge-base/solution-context/apps/web-browser/features.md)
- [Safali App Design](../../../project-knowledge-base/solution-context/apps/web-browser/app-design.md)
- [Phone OS Design Tokens](../../../project-knowledge-base/solution-context/design-system/tokens.md)
