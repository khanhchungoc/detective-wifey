---
type: Requirement Story
epic: "Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)"
status: draft
description: "Functioning local NetSurf browser (iOS Liquid Glass Safari parody) with page reader, accent-insensitive address bar search, open tabs switcher, Safari-parody SVG icon, and source-preserving evidence pinning."
tags: [requirement, user-story, web-browser, netsurf, safari-parody, forensic-clues]
timestamp: "2026-11-29T02:16:00+07:00"
---

# US-007 - NetSurf Mobile Web Browser App Module (MVP)

### Epic: [Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)](./epic.md)

As a **Player**, I want to open visited history pages and active tabs, search local level pages from the floating Safari-parody address bar, and long-press pin page records into my Detective Notebook.

---

### Canonical Wireframe Reference

- **ASCII Wireframe (Screen SSOT)**: [NetSurf Mobile Browser ASCII Wireframe](./wireframes/wireframe-netsurf-browser.md)
- **Functional Specification**: [NetSurf Features](../../../project-knowledge-base/solution-context/apps/web-browser/features.md)
- **Visual Design Specification**: [NetSurf App Design](../../../project-knowledge-base/solution-context/apps/web-browser/app-design.md)
- **Implementation Plan Reference**: [NETSURF_BROWSER_PLAN.md](../../plans/NETSURF_BROWSER_PLAN.md)

---

### Acceptance Criteria

#### AC01: App Entry, Brand Icon & Liquid Glass Safari Shell
1. Tapping NetSurf in the active app grid renders its custom Safari-parody SVG app icon (`web-browser-icon.svg`) on the launcher and opens the NetSurf module inside the shared virtual phone shell without duplicating the status bar or Dynamic Island.
2. The module renders a floating Liquid Glass bottom navigation bar matching the signed-off layout: a left circular `<` Back button, a center dark frosted-glass address/search pill (`[document icon]`, editable input, `[reload]` button), and a right circular `...` menu button.
3. All circular buttons, address pill controls, and popup menu items satisfy the minimum 44x44px touch target requirement and use Ionicons (`react-icons/io5`) with zero raw Unicode emojis.

#### AC02: Browsing History & Local Page Reader
1. NetSurf opens on the `history` view listing all `history` entries from `caseData.appsData['web-browser']` (title, URL, and `time`). If `history` is empty, it displays `"Không có lịch sử tìm kiếm."`.
2. Tapping any history row opens the `page` reader view showing the page title, optional timestamp, full paragraph-split `content` (split on blank lines), and the page's URL in the floating bottom address pill.
3. Swiping right (via `SlideStackView`) or tapping `<` (Back) steps back through the in-app navigation stack (`history` / `page` / `results` / `tabs`) and restores the previous screen.

#### AC03: Working Address Bar Search & URL Lookup
1. Typing in the floating address pill and submitting with Enter (IME-safe so Vietnamese Telex/VNI composition keys do not trigger premature submission) searches all local level pages (`history` + `tabs`, deduplicated by URL) across `title`, `url`, and `content`, ignoring case and Vietnamese diacritics.
2. Typing an exact known URL (with or without `http://`/`https://` prefix) or matching exactly one page opens that page directly in `page` view.
3. Matching two or more pages opens the `results` view displaying clickable result cards; matching zero pages opens the `results` view displaying `"Không tìm thấy trang"`.
4. Tapping the reload (`↻`) button inside the address pill resets any unsubmitted draft text back to the current route's URL/display state without mutating level data.

#### AC04: Floating `...` Action Menu & Open Tabs Switcher
1. Tapping `...` toggles a floating frosted-glass popover menu anchored above the bottom-right chrome, dismissible by tapping outside, tapping `...` again, or pressing `Escape` (restoring focus to `...`).
2. The `...` menu displays read-only/decorative Safari-parody items (`Chia sẻ`, `Thêm dấu trang`, `+ Thẻ mới`, `Thẻ ẩn danh` disabled in Release 1), an active `Tiến tới` action when forward stack history exists, and a 2-column bottom footer with **`Lịch sử`** and **`Tất cả thẻ (N)`** showing `N = tabs.length`.
3. Tapping `Lịch sử` navigates to `history`; tapping `Tất cả thẻ (N)` opens the `tabs` switcher listing all `tabs` from level data (or `"Không có thẻ đang mở."` when none exist); tapping any tab card opens its `page` view.

#### AC05: Zero-Spoiler Long-Press Pinning & `source` Integrity
1. History rows, tab cards, search result cards, and the opened page body are wrapped in `StoryEvidenceTarget` (`380ms` hold or keyboard `Enter`/`Space`) and pass `source: { caseId, recordId, clueRefId }` matching the underlying `WebPage` record (`id` as `recordId`, `clueRefId` preserved when present).
2. Pinning `hist_026` from history, search results, or the opened page view passes `source.recordId === 'hist_026'` and `source.clueRefId === 'CLUE-BROW-05'` to the Wife's Detective Notebook.
3. Visible `"Nhấn giữ"` hint labels and static pin buttons are completely absent across all NetSurf views; ordinary filler entries and clue entries share identical visual affordances.

#### AC06: Declarative Data Reader & Read-Only Boundary
1. `readAppData` parses `history` and optional `tabs` (defaulting missing `tabs` to `[]`), preserving `id`, `title`, `url`, `content`, `time`, `timestamp`, and `clueRefId`, and never reads or fabricates `suspectName` identity labels.
2. NetSurf never embeds external iframes, makes network calls, mutates level data, edits/deletes history, or creates/closes tabs.

---

### Out of Scope

- Live internet browsing, external iframes, or real URL navigation.
- Incognito tab mode, date-grouped history headers (`Hôm nay`, `Hôm qua`), rich HTML/image page rendering, and `CLUE-BROW-01..04` (deferred to `US-039` in Epic 05).
- Creating/closing tabs, deleting browsing history, or persisting browser bookmarks.

---

### Non-functional Requirements

| Requirement | Acceptance Boundary |
|---|---|
| Platform & Latency | 100% client-side execution; in-app route transitions complete in under 100ms with zero network requests. |
| Typography & Icons | Strictly `font-sans` with `text-ios-*` scale tokens (no `font-mono` even for URLs) and Ionicons vector icons (`react-icons/io5`); zero raw emojis. |
| Accessibility | Address bar `<input>` has an accessible `<label>`, `...` menu supports `Escape` close + focus restoration, and all buttons meet 44x44px touch targets. |
| Reduced Motion | Floating menu and slide transitions respect `prefers-reduced-motion: reduce`. |

---

### Dependencies

- [US-001 - Declarative Case & Content Schema Engine](./us-001-declarative-case-content-schema-engine.md)
- [US-002 - Virtual Phone Shell Container & Level-Based App Grid](./us-002-virtual-phone-shell-container-8-app-home-grid.md)
- [US-011 - Zero-Spoiler Universal Long-Press Clue & Suspect Pinning](../epic-02-investigation-suspicion-mechanics/us-011-zero-spoiler-universal-long-press-clue-suspect-pinning.md)

---

### Open Questions

None.

---

### Citations

- [Signed-off NetSurf Elicitation](../elicitation/2026-11-29-us-007-netsurf-browser.md)
- [Signed-off NetSurf ASCII Wireframe](./wireframes/wireframe-netsurf-browser.md)
- [NETSURF_BROWSER_PLAN.md](../../plans/NETSURF_BROWSER_PLAN.md)
- [NetSurf Features](../../../project-knowledge-base/solution-context/apps/web-browser/features.md)
- [NetSurf App Design](../../../project-knowledge-base/solution-context/apps/web-browser/app-design.md)
