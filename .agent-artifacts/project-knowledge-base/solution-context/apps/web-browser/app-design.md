---
type: App Design Specification
app_id: safali
app_name: Safali
real_world_parody: Apple Safari (iOS 27 Light Liquid Glass)
status: approved
description: "Branding, Phone OS Light Liquid Glass design system tokens, Safari-parody SVG icon, iOS 27 Start Page with Quick Access squircles and Recent History, typeahead bar, and popup menu layouts for Safali."
tags: [app-design, safali, browser, safari-parody, liquid-glass, ui-ux, design-system, branding]
timestamp: "2026-12-26T07:50:00+07:00"
---

# Safali - App Design & UI/UX Specification

---

## 1. Brand Identity & Parody Theme

| Attribute | Specification |
|---|---|
| **App Name** | **Safali** (Parody of iOS *Apple Safari*) |
| **Slogan / Tagline** | *"Lướt web không dấu vết - Trừ khi vợ kiểm tra"* |
| **Real-World Parody** | iOS 27 Light Liquid Glass Safari |
| **Trademark Defense** | Built on the Phone OS `--ios-label-*` and `--ios27-glass-*` design system (`#EFF4FB` luminous cool-pearl canvas, subtle sky/lavender ambient glow, translucent light Liquid Glass cards, `.glass-toast-light` floating chrome) with iOS Ocean Blue (`#007AFF` / `#0284C7`) and a custom compass-and-surf-wave launcher icon (`src/apps/web-browser/assets/web-browser-icon.svg`). |
| **Visual Persona** | Full-height iOS 27 Light Liquid Glass Start Page (`start`) when no tab is open, matching `#EFF4FB` status bar and home bar chrome for edge-to-edge dark system icon legibility, floating translucent light glass bottom bar with live history typeahead suggestions, light frosted `...` popover menu, and crisp white local page reader. |

---

## 2. Visual Design System & Phone OS Tokens

* **Shared CSS Glass Classes & Tokens (`src/index.css` & `design-system/tokens.md`)**:
  * **Atmospheric Canvas & Shell Chrome**: `#EFF4FB` (`themeColor: '#EFF4FB'`, `bottomBarColor: '#EFF4FB'`) with soft pastel sky and lavender radial ambient glows for `start`, `history`, `results`, and `tabs`. `systemForeground('#EFF4FB')` yields `#000000` so Status Bar and Home Indicator icons stay dark and legible edge-to-edge.
  * **Translucent Light Cards & Squircle Tiles**: Light frosted Liquid Glass (`bg-white/75 backdrop-blur-2xl border-white/90` with specular top rim and subtle cool drop shadow) for Start Page Quick Access squircles, Recent History grouped card, Open Tabs preview cards, History/Results list cards, and the single-line Privacy Report pill.
  * **Sticky Headers, Floating URL Pill, Circular Chrome (`<`, `...`), Typeahead List & `...` Popover Menu**: `.glass-toast-light` (`--ios27-glass-blur-elevated: 28px`, light frosted `oklab` gradient with crisp specular rim, automatic `prefers-reduced-transparency` solid white fallback).
  * **Dynamic Labels**: `--ios-label-primary` (`#000000`), `--ios-label-secondary` (`#52525B`), `--ios-label-tertiary` (`#64748B`), and `--ios-label-quaternary` hairline dividers across all light glass and page reader surfaces.
* **Typography (`text-ios-*` Tokens, `font-sans` only - no `font-mono`)**:
  * Start Page Title: `text-ios-large-title`.
  * Section Headings: `text-ios-headline`.
  * Page Reader Title: `text-ios-title-3`.
  * History / Suggestion / Tab Card Title: `text-ios-subheadline` / `text-ios-footnote`.
  * Floating Pill URL / Input: `text-ios-footnote`.
* **Ergonomics & Touch Targets**:
  * Circular buttons (`<`, `...`), pill reload (`↻`), Quick Access squircles, `Xem tất cả` action links, typeahead rows ($\ge 48\text{px}$), and menu commands $\ge 44 \times 44\text{px}$ (`.touch-target-min`).
* **Iconography**: Strictly Ionicons (`react-icons/io5`) and `web-browser-icon.svg` (launcher icon). Zero raw Unicode emojis.

---

## 3. UI Wireframes & Layout Architecture (iOS 27 Safali)

### 3.1. iOS 27 Start Page (`start` - Default Landing View)
```
+--------------------------------------------------------+
| Trang bắt đầu                           ((Compass) Safali)|
|                                                        |
| Truy cập nhanh                                         |
|  [Time(26)]    [Copy(2)]     [Bookmark]    [Glasses]   |
|   Lịch sử     Thẻ đang mở    Dấu trang   Danh sách đọc |
|                                                        |
| Gần đây                                Xem tất cả >    |
| +----------------------------------------------------+ |
| | (Globe) Cách bảo quản bưởi       noidung... 17:10  | |
| | (Globe) CSS grid căn cột         noidung... 10:00  | |
| | ... (top 5 recent history rows, 380ms pinnable)    | |
| +----------------------------------------------------+ |
|                                                        |
| Thẻ đang mở                            Xem tất cả >    |
| +------------------------+ +------------------------+  |
| | [Globe] CSS grid...    | | [Globe] Bình nóng lạnh |  |
| | [noidung.local/bai/6]  | | [noidung.local/bai/3]  |  |
| +------------------------+ +------------------------+  |
|                                                        |
| ( (Shield) Safali đã chặn trình theo dõi - Lưu cục bộ )|
|                                                        |
|   ( < )   [ [=]  Tìm kiếm hoặc nhập địa chỉ (↻) ] (...) |
+--------------------------------------------------------+
```

### 3.2. Live History Typeahead & Floating `...` Menu
* Typing in the bottom `.glass-toast-light` URL pill opens a `.glass-toast-light` **`GỢI Ý TỪ LỊCH SỬ`** listbox above the bar matching `history` entries; tapping a suggestion opens that page immediately.
* Tapping `...` opens the `.glass-toast-light` popover menu (`Chia sẻ`, `Thêm dấu trang`, `Tiến tới`, `Thẻ mới`, `Thẻ ẩn danh`, plus 3-column footer: **`Trang đầu`**, **`Lịch sử`**, **`Thẻ (N)`**).

### 3.3. Zero-Spoiler Forensic Pinning (`380ms`)
* Start Page recent history rows, full history rows, tab cards, search result cards, and the opened page body use `StoryEvidenceTarget` (`380ms` hold or `Enter`/`Space`) passing `source: { caseId, recordId, clueRefId }`. No `"Nhấn giữ"` hint text is displayed.
