---
type: App Features Specification
app_id: netsurf
app_name: NetSurf
status: approved
description: "Comprehensive functional features, clue integrations, mundane clutter, and declarative schemas for NetSurf."
tags: [app-features, netsurf, clues, schema, functional-spec]
timestamp: "2026-11-29T02:08:00+07:00"
---

# NetSurf - Functional Features & Clue Integration Specification

---

## 1. Functional Overview

NetSurf reveals digital intent and pre-purchase or late-night research footprints entirely within the active level's local page dataset (no live internet or external iframes). In Release 1 (Level 1 / `US-007`), players browse local history, read full page text, search across local pages via a floating Safari-parody address bar, inspect active open tabs, and pin clue records. Release 2 (`US-039`) extends NetSurf with incognito tabs, date grouping, and forum/waifu search clues (`CLUE-BROW-01` to `04`).

---

## 2. In-App Features & User Interactions

### 2.1. Release 1 (MVP - US-007)
* **Browsing History List (`history`)**: Displays visited pages from `history` with title, fictional `.local` or `.invalid` URL, and timestamp (`time`). Tapping a row opens its page reader view.
* **Local Page Reader (`page`)**: Displays page title, URL in the floating bottom address pill, and plain-text paragraph `content` (split on blank lines).
* **Working Floating Address Bar & Local Search (`results`)**: Pressing Enter in the floating address pill searches `history` + `tabs` (deduplicated by URL) across title, URL, and content (Vietnamese accent-insensitive). Typing an exact known URL or getting a single match opens that page directly; multiple matches open a clickable results list; zero matches render `"Không tìm thấy trang"`.
* **In-App Navigation & Liquid Glass `...` Menu**:
  * Left circular `<` button navigates backward through the in-app view stack (`history` / `page` / `results` / `tabs`).
  * Right circular `...` button opens a floating frosted-glass popup menu containing read-only/decorative Safari-parody actions (`Chia sẻ`, `Thêm dấu trang`, `Tiến tới`, `+ Thẻ mới`, `Thẻ ẩn danh` disabled in Release 1) and a 2-column footer for **`Lịch sử`** and **`Tất cả thẻ (N)`**.
  * Address pill reload button (`↻`) refreshes the active view state without mutating case data.
* **Open Tab Switcher (`tabs`)**: Lists active open `tabs` cards from level data; tapping any tab card opens its page view.
* **Zero-Spoiler Evidence Pinning**: History rows, tab cards, search result cards, and the opened page body are `StoryEvidenceTarget` elements (`380ms` hold or keyboard `Enter`/`Space`) passing `source: { caseId, recordId, clueRefId }`. Visible `"Nhấn giữ"` hint labels are prohibited.

### 2.2. Release 2 Deferred Features (US-039)
* **Date-Grouped History & Search Query Differentiation**: Groups visited pages by date (*Hôm nay, Hôm qua*) and distinguishes search engine queries from visited URLs.
* **Incognito Tab Mode**: Dark-themed private tab view exposing unclosed incognito bookings (`CLUE-BROW-02`).
* **Rich Forum / Article Formatting**: Styled forum threads and article headers for sugar-dating and waifu clues.

---

## 3. Clue Mapping & Interactive Evidence

| Clue ID | Release / Story | Feature Component | User Action & Forensic Reveal | Truth Twist | Difficulty |
|---|---|---|---|---|---|
| `CLUE-BROW-05` | Release 1 (`US-007`) | `history` / `page` / `results` (`hist_026`) | Open or search *"size"* -> Silk dress size chart viewed minutes before `order_005` (`Size S: eo 64cm`), contrasting with wife's Size M. | Cheating | Easy |
| `CLUE-BROW-01` | Release 2 (`US-039`) | History Search Queries | Review history -> Late-night queries: *"cách tắt định vị iphone mà vợ không biết"*, *"xoá lịch sử zalo có khôi phục được không"*. | Cheating | Easy |
| `CLUE-BROW-02` | Release 2 (`US-039`) | Incognito Tab Switcher | Open incognito tabs -> Open booking confirmation page at *"Khách sạn tình yêu Phố Cổ"*. | Cheating or Innocent | Medium |
| `CLUE-BROW-03` | Release 2 (`US-039`) | Mock Web Reader | Open forum link -> Article: *"Kinh nghiệm chu cấp cho sinh viên đại học từ A-Z"*. | Sugar Relationship | Medium |
| `CLUE-BROW-04` | Release 2 (`US-039`) | History Waifu Search | Review history -> Queries: *"cách tỏ tình với nhân vật anime"*, *"top game bạn gái ảo hay nhất 2026"*. | Cheating (Non-Human) | Easy |

---

## 4. Benign Mundane Clutter (Filler Content)

* **CSS / TypeScript Technical Articles**: *"CSS grid căn cột"*, *"TypeScript kiểu dữ liệu tổng hợp"*, *"React cập nhật trạng thái"*.
* **Household & Appliance Research**: *"Bình nóng lạnh 20 lít loại nào tốt"*, *"Cách bảo quản bưởi"*, *"Bảo dưỡng xe máy định kỳ"*.
* **Sports & Weather**: *"Lịch bóng đá"*, *"Dự báo mưa cuối tuần"*.

---

## 5. Declarative Data Contract

```typescript
export interface WebPage {
  id: string;            // hist_NNN or tab_NNN (generic, name-free)
  title: string;
  url: string;           // fictional domains only, e.g. noidung.local, shopoo.local
  content: string;       // plain text; blank lines split paragraphs
  time?: string;         // history only, "dd/mm/yyyy HH:mm" or relative label
  timestamp?: string;
  clueRefId?: string;
}

export interface WebBrowserData {
  unreadBadge?: number;
  history: WebPage[];
  tabs?: WebPage[];
}
```
