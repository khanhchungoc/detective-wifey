---
type: App Features Specification
app_id: safali
app_name: Safali
status: approved
description: "Comprehensive functional features, clue integrations, mundane clutter, and declarative schemas for Safali."
tags: [app-features, safali, clues, schema, functional-spec]
timestamp: "2026-11-29T03:55:00+07:00"
---

# Safali - Functional Features & Clue Integration Specification

---

## 1. Functional Overview

Safali reveals digital intent and pre-purchase or late-night research footprints entirely within the active level's local page dataset (no live internet or external iframes). In Release 1 (Level 1 / `US-007`), Safali opens to an iOS 27 Start Page (`start`) when no tab is opened yet, offers live typeahead suggestions from browsing history while typing in the floating bottom URL box, renders local pages, searches across local pages, exposes open tabs, and pins clue records. Release 2 (`US-039`) extends Safali with incognito tabs, date grouping, and forum/waifu search clues (`CLUE-BROW-01` to `04`).

---

## 2. In-App Features & User Interactions

### 2.1. Release 1 (MVP - US-007)
* **iOS 27 Start Page Homescreen (`start`)**: Default landing screen when Safali opens (history is not shown by default). Renders quick-access tiles (`Lịch sử`, `Thẻ đang mở`), active `tabs` cards, and a Privacy Report card using Phone OS Liquid Glass surfaces.
* **Live History Typeahead Suggestions**: Typing in the floating bottom URL/search input opens a frosted-glass suggestion list above the address pill matching entries from `history` (accent-insensitive; prioritizing title and URL over content). Tapping a suggestion opens that page immediately.
* **Browsing History List (`history`)**: Opened via the Start Page `Lịch sử` tile or `...` menu (`Lịch sử`). Lists visited pages from `history` with title, fictional `.local` or `.invalid` URL, and timestamp (`time`). Tapping a row opens its page reader view.
* **Local Page Reader (`page`)**: Displays page title, URL in the floating bottom address pill, and plain-text paragraph `content` (split on blank lines).
* **Working Floating Address Bar & Local Search (`results`)**: Pressing Enter without picking a suggestion searches `history` + `tabs` (deduplicated by URL) across title, URL, and content (Vietnamese accent-insensitive). Typing an exact known URL or getting a single match opens that page directly; multiple matches open a clickable results list; zero matches render `"Không tìm thấy trang"`.
* **In-App Navigation & Liquid Glass `...` Menu**:
  * Left circular `<` button navigates backward through the in-app view stack (`start` / `history` / `page` / `results` / `tabs`).
  * Right circular `...` button opens a `.glass-toast-light` floating popup menu containing read-only/decorative Safari-parody actions (`Chia sẻ`, `Thêm dấu trang`, `Tiến tới`, `+ Thẻ mới`, `Thẻ ẩn danh` disabled in Release 1) and a 3-column footer for **`Trang đầu`**, **`Lịch sử`**, and **`Thẻ (N)`**.
* **Open Tab Switcher (`tabs`)**: Lists active open `tabs` cards from level data; tapping any tab card opens its page view.
* **Zero-Spoiler Evidence Pinning**: History rows, tab cards, search result cards, and the opened page body are `StoryEvidenceTarget` elements (`380ms` hold or keyboard `Enter`/`Space`) passing `source: { caseId, recordId, clueRefId }`. Visible `"Nhấn giữ"` hint labels are prohibited.

### 2.2. Release 2 Deferred Features (US-039)
* **Date-Grouped History & Search Query Differentiation**: Groups visited pages by date (*Hôm nay, Hôm qua*) and distinguishes search engine queries from visited URLs.
* **Incognito Tab Mode**: Dark-themed private tab view exposing unclosed incognito bookings (`CLUE-BROW-02`).
* **Rich Forum / Article Formatting**: Styled forum threads and article headers for sugar-dating and waifu clues.
