---
status: signed-off
artifact_type: elicitation_session
elicitation_status: COMPLETE
created_at: "2026-11-29T02:05:00+07:00"
updated_at: "2026-11-29T02:06:00+07:00"
topic: "us-007-netsurf-browser"
---

# NetSurf Mobile Browser (Parody Safari) - Elicitation Session

## Purpose & Scope

### Objective
Align the `NetSurf` (`web-browser`) micro-app story and visual design with `NETSURF_BROWSER_PLAN.md`, Level 1 case data (`CLUE-BROW-05`), and the user-supplied iOS Liquid Glass Safari reference layout, plus introduce a custom Safari-parody SVG app icon.

### Boundary
| Area | Current Position | Status |
|---|---|---|
| MVP (Release 1 / US-007) | Move `US-007` into `Epic 01` scoped to `NETSURF_BROWSER_PLAN.md`: Liquid Glass Safari-parody floating bottom bar (`<` Back, interactive URL/search pill with `↻` reload, `...` popup menu with `Lịch sử` and `Tất cả thẻ`), in-app view stack (`history` / `page` / `results` / `tabs`), accent-insensitive local page search across `history` + `tabs`, open-tab switcher, universal `380ms` long-press pinning with `source: { caseId, recordId, clueRefId }`, removal of `"Nhấn giữ"` hint text, and parody Safari SVG icon. | Confirmed |
| Release 2 Deferred (US-039) | Defer incognito tabs (`CLUE-BROW-02`), date-grouped history (`Hôm nay`, `Hôm qua`), search-query icon distinction (`CLUE-BROW-01`, `CLUE-BROW-04`), and rich forum/article reader styling (`CLUE-BROW-03`) to a new Release 2 story `US-039` in `Epic 05`. | Confirmed |
| Out of Scope | Real external web browsing or iframes, editing or deleting history entries, opening/closing live browser tabs, and visible static pin buttons. | Confirmed |

## PACT Baseline

### People
| Persona / Role | Commercial Model | Demographics & Literacy | Devices & Hardware | Ergonomics & Preferences | Accessibility & Constraints | Jobs To Be Done (JTBD) & Pain Points | Status |
|---|---|---|---|---|---|---|---|
| Vietnamese Gen Z / Gen Alpha Player (Age 13+) | B2C, Free | Vietnamese-speaking casual mobile gamers familiar with iOS Safari mobile gestures | Mobile portrait browsers (iOS Safari 15+, Android Chrome 10+) and centered phone frame on desktop | Familiar bottom-thumb floating address bar and `...` action sheet; fast local navigation without leaving the story world | Minimum 44x44px touch targets; WCAG AA contrast; keyboard focus support on all `StoryEvidenceTarget` items; Ionicons only (no raw emojis) | Open visited pages from history or tabs, search keywords like `"size"` to cross-check dress sizing (`CLUE-BROW-05`), and pin page evidence to the Detective Notebook | Confirmed |

### Activities
- Launch NetSurf from the phone home screen (with custom Safari-parody SVG icon) and inspect the husband's browsing history (`history`).
- Tap any history entry or open tab to read its full local page title, URL, and paragraph-formatted `content`.
- Type a keyword or exact URL into the floating bottom address pill and press Enter to search across `history` + `tabs` (1 match opens directly; multiple matches show `results`; 0 matches show `"Không tìm thấy trang"`).
- Tap `<` (Back) to step back in the in-app view stack, or tap `...` to open the floating glass menu and switch to `Lịch sử`, `Tất cả thẻ (N)`, or Forward (`Tiến`) when forward history exists.
- Long-press (`380ms`) any history row, tab card, search result, or opened page body to trigger `UniversalEvidenceModal` with accurate `source` (`caseId`, `recordId`, `clueRefId`).

### Context
- 100% client-side mobile-first detective game inside the emulated iOS virtual phone shell (`393x852`).
- Level 1 already enables `web-browser` and provides 26 `history` entries (including `hist_026` for `CLUE-BROW-05`) and 2 open `tabs`.

### Technologies
- React virtual app module (`src/apps/web-browser/`), `readAppData` normalizing `WebBrowserData` (`history`, `tabs`), shared `StoryEvidenceTarget`, `UniversalEvidenceModal`, `useMotionState`, `getAppBrand('web-browser')`, and vector SVG app icon (`web-browser-icon.svg`).

## Rules & Data

### Rules
| Status | Rule |
|---|---|
| Confirmed | Bottom floating Liquid Glass chrome bar matches the supplied iOS Safari layout: left circular `<` Back button, center dark frosted-glass address/search pill (`[page/menu icon]`, editable URL/query input, `[↻]` reload/refresh button), and right circular `...` More menu button. |
| Confirmed | Tapping `...` opens a floating frosted-glass popup menu above the bottom-right chrome containing read-only/decorative Safari-parody actions (`Chia sẻ`, `Thêm vào dấu trang`, `Tiến tới`, `+ Thẻ mới`, `Thẻ ẩn danh` disabled in Release 1) and a 2-column bottom footer (`Lịch sử` and `Tất cả thẻ (N)`). |
| Confirmed | In-app view stack manages `history`, `page`, `results`, and `tabs` views; Back (`<`) and Forward (`Tiến`) traverse the stack; `Lịch sử` returns to history; `Tất cả thẻ` opens the tab switcher. |
| Confirmed | Address bar Enter search matches `history` + `tabs` (deduplicated by URL where identical) across title, URL, and content (Vietnamese accent-insensitive). Exact URL match opens immediately; single match opens page; multiple matches show `results`; zero matches show `"Không tìm thấy trang"`. |
| Confirmed | History rows, tab cards, search result cards, and opened page content are all `StoryEvidenceTarget`s passing `source: { caseId, recordId, clueRefId }`, referencing the same underlying page record. Visible `"Nhấn giữ"` hint text is removed. |
| Confirmed | Read-only boundary: tapping decorative Safari actions (`Chia sẻ`, `Thêm vào dấu trang`, `+ Thẻ mới`, `Thẻ ẩn danh`) does not mutate state or load external URLs (disabled/non-blocking feedback only). |

### Data
| Area | Detail | Status |
|---|---|---|
| Inputs / Outputs | `WebBrowserData`: `{ history: WebPage[]; tabs?: WebPage[] }`, where `WebPage` has `{ id, title, url, content, time?, timestamp?, clueRefId? }`. | Confirmed |
| Source of Truth | Case JSON `appsData['web-browser']` (and `src/data/defaults/web-browser.json` fallback) is the SSOT; `features.md` must be updated to match `history` / `tabs` instead of stale `searchHistory` / `openTabs`. | Confirmed |
| Lifecycle / Audit | In-app navigation stack is session-local; pinned evidence records pass `source` (`caseId`, `recordId`, `clueRefId`) to the Wife's Detective Notebook without mutating case data. | Confirmed |

## Decisions & Constraints

| Type | Item | Rationale / Impact | Owner / Status |
|---|---|---|---|
| Decision | Move `US-007` into `Epic 01` (Release 1) scoped to `NETSURF_BROWSER_PLAN.md` + Safari Liquid Glass layout, and create `US-039` in `Epic 05` (Release 2) for incognito/date-grouping/forum clues. | Preserves Single-Release Epic Cohesion invariant while matching Level 1 runtime reality. | User / Confirmed |
| Decision | Adopt the user-supplied iOS Liquid Glass Safari bottom pill bar and `...` popup menu layout (`IMG_1795946659433_1795946671193.jpg`, `IMG_1795946659458_1795946671561.jpg`) and add a Safari-parody SVG icon (`web-browser-icon.svg`). | Replaces generic top-header mockup with authentic modern iOS Safari parody trade dress. | User / Confirmed |
| Decision | Remove `"Nhấn giữ"` hint text and unify pinning across list rows, tab cards, search results, and opened page view. | Enforces Zero-Spoiler UI invariant (`US-011`) and fixes `CLUE-BROW-05` `source` loss. | User / Confirmed |
| Assumption | When the same URL exists in both `history` and `tabs` (e.g., `noidung.local/bai/6`), search deduplicates by URL while preserving `clueRefId` if present. | Prevents confusing duplicate cards in search results. | Confirmed |

## Open Questions (Parking Lot)

| ID | Area | Question | Needed From | Status / Notes |
|---|---|---|---|---|
| - | - | None. All placement, navigation, pinning, visual layout, and cadence decisions confirmed by user. | - | Closed |

## Referenced Documents

- [NETSURF_BROWSER_PLAN.md](../../plans/NETSURF_BROWSER_PLAN.md)
- [Web Browser Features](../../../project-knowledge-base/solution-context/apps/web-browser/features.md)
- [Web Browser App Design](../../../project-knowledge-base/solution-context/apps/web-browser/app-design.md)
- [Functional Decomposition](../functional-decomposition.md)
- [Epic 01](../epic-01-virtual-phone-app-ecosystem/epic.md)
- [Level 1 Story Spec](../../stories/husband-01/level-01.md)

## Next Step
Proceed to Phase 1: update `functional-decomposition.md`, `epic-01-virtual-phone-app-ecosystem/epic.md`, `web-browser/features.md`, and `web-browser/app-design.md`; author the Phase 1 ASCII wireframe (`epic-01-virtual-phone-app-ecosystem/wireframes/wireframe-netsurf-browser.md`) grounded in the attached Liquid Glass Safari screenshots; create the Safari-parody SVG icon (`src/apps/web-browser/assets/web-browser-icon.svg`); and pause at Phase 2 for explicit user signoff on the ASCII wireframe before authoring `US-007` and `US-039` (and proceeding to runtime implementation if confirmed).
