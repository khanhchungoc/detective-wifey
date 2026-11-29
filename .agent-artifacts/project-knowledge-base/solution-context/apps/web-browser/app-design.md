---
type: App Design Specification
app_id: netsurf
app_name: NetSurf
real_world_parody: Apple Safari (iOS Liquid Glass)
status: approved
description: "Branding, UI/UX visual design system, color tokens, Safari-parody SVG icon, and iOS Liquid Glass wireframe layouts for the NetSurf mobile browser app."
tags: [app-design, netsurf, browser, safari-parody, liquid-glass, ui-ux, design-system, branding]
timestamp: "2026-11-29T02:08:00+07:00"
---

# NetSurf - App Design & UI/UX Specification

---

## 1. Brand Identity & Parody Theme

| Attribute | Specification |
|---|---|
| **App Name** | **NetSurf** (Parody of iOS *Apple Safari*) |
| **Slogan / Tagline** | *"Lướt web không dấu vết - Trừ khi vợ kiểm tra"* |
| **Real-World Parody** | iOS Liquid Glass Safari |
| **Trademark Defense** | Uses a bright frosted canvas (`#F2F2F7`), dark translucent floating Liquid Glass bottom address pill (`rgba(30, 41, 59, 0.78)`), Royal/Cobalt Safari Blue (`#0284C7` / `#3F51B5`), and a custom compass-and-surf-wave SVG icon (`src/apps/web-browser/assets/web-browser-icon.svg`). |
| **Visual Persona** | Full-height mobile browser viewport with floating Liquid Glass bottom controls (`<`, floating address/search pill with `↻`, and `...`), an anchored floating glass `...` popover menu, and clean local page reading / tab cards. |

---

## 2. Visual Design System & Color Tokens

```
+--------------------------------------------------------+
|                   NETSURF COLOR PALETTE                |
+--------------------------------------------------------+
| Background Canvas:    Frosted Slate   #F2F2F7          |
| Page / Card Surface:  Pure White      #FFFFFF          |
| Glass Control Fill:   Frosted White   rgba(255,255,255,0.86) |
| Glass Address Pill:   Smoked Charcoal rgba(38,42,48,0.82)    |
| Glass Menu Surface:   Frosted Popover rgba(248,250,252,0.92) |
| Accent Link / Brand:  Safari Blue     #0284C7 / #3F51B5|
| Text Primary:         Jet Black       #111827          |
| Text Secondary:       Slate Gray      #64748B (>=4.5:1)|
| Future Incognito (R2):Midnight Dark   #1C1C1E          |
+--------------------------------------------------------+
```

* **Typography (Universal `text-ios-*` Tokens, `font-sans` only - no `font-mono`)**:
  * Floating Pill URL / Input: `text-ios-footnote` ($13\text{px}$ Semibold/Regular, `font-sans`).
  * Page Reader Title: `text-ios-title-3` ($20\text{px}$ Bold) / `text-ios-headline` ($17\text{px}$ Semibold).
  * History / Tab Card Title: `text-ios-subheadline` ($15\text{px}$ Semibold / $600$).
  * Page Paragraph Content: `text-ios-body` ($17\text{px}$) or `text-ios-callout` ($16\text{px}$) with comfortable line height.
* **Ergonomics & Touch Targets**:
  * Floating circular buttons (`<`, `...`), pill reload (`↻`), and popup menu rows $\ge 44 \times 44\text{px}$.
  * History list rows and tab cards min height $\ge 56\text{px}$ with `pb-24` clearance above the floating bottom Liquid Glass bar.
* **Iconography**: Strictly Ionicons (`react-icons/io5`: `IoChevronBack`, `IoChevronForward`, `IoDocumentTextOutline`, `IoRefresh`, `IoEllipsisHorizontal`, `IoShareOutline`, `IoBookmarkOutline`, `IoBookOutline`, `IoAdd`, `IoHandLeftOutline`, `IoCopyOutline`, `IoGlobeOutline`, `IoSearchOutline`) and the custom SVG app icon `web-browser-icon.svg`. Zero raw Unicode emojis.

---

## 3. UI Wireframes & Layout Architecture (iOS Liquid Glass Safari Parody)

### 3.1. Local Page Reader & Floating Liquid Glass Bottom Bar (`NetSurfPageView`)
```
+--------------------------------------------------------+
| [N]  shopoo.local/vay-lua-dang-suong/bang-size         |
+--------------------------------------------------------+
| Váy lụa dáng suông - bảng size                         |
| 12/10/2026 08:52                                       |
|                                                        |
| Size S: eo 64cm, hợp người 1m50-1m58, 43-48kg.         |
|                                                        |
| Size M: eo 68cm, hợp người 1m55-1m63, 48-54kg.         |
|                                                        |
|                                                        |
|   ( < )   [ [=]  shopoo.local/...         (↻) ]  (...) |
+--------------------------------------------------------+
```
* Bottom floating bar floats over the scrollable content with translucent backdrop blur (`backdrop-blur-xl`):
  * Left circular glass button: `<` (Back in view stack; disabled state when at stack root).
  * Center dark frosted pill: `[IoDocumentTextOutline]` page/reader icon, editable search/URL `<input>` (shows current URL or `"netsurf://history"` and allows typing keywords or exact URLs + Enter), and `[IoRefresh]` reload button.
  * Right circular glass button: `...` (toggles the floating Liquid Glass action menu).

### 3.2. Floating Liquid Glass `...` Action Menu (`NetSurfMoreMenu`)
```
+--------------------------------------------------------+
|                                                        |
|                         +----------------------------+ |
|                         | [Share] Chia sẻ        (x) | |
|                         | [Bkmk]  Thêm dấu trang (x) | |
|                         | [Next]  Tiến tới           | |
|                         |----------------------------| |
|                         | [+]     Thẻ mới        (x) | |
|                         | [Hand]  Thẻ ẩn danh (R2)(x)| |
|                         |----------------------------| |
|                         | [Book]       | [Tabs]      | |
|                         | Lịch sử      | Tất cả thẻ  | |
|                         |              |     (2)     | |
|                         +----------------------------+ |
|   ( < )   [ [=]  shopoo.local/...         (↻) ]  (...) |
+--------------------------------------------------------+
```
* `(x)` denotes read-only disabled controls in Release 1 (`US-007`), preserving authentic Safari trade dress without mutating state.
* Bottom 2-column footer directly switches to `Lịch sử` (`history` view) or `Tất cả thẻ (N)` (`tabs` view).

### 3.3. Browsing History (`history`), Search Results (`results`), and Tab Switcher (`tabs`)
* `history`: Clean iOS Safari bookmarks/history list displaying each `WebPage` card (`[IoGlobeOutline]`, title, URL, `time`) without any `"Nhấn giữ"` spoiler hint.
* `results`: Displays matching pages across `history` + `tabs` or empty-state `"Không tìm thấy trang"`.
* `tabs`: Displays 2-column or stacked tab preview cards from `tabs` with active tab URL and title.
* **Zero-Spoiler Forensic Pinning (`380ms`)**: Static pin buttons are prohibited. Every history row, tab card, search result card, and the opened page body is wrapped in `StoryEvidenceTarget` (`380ms` hold or `Enter`/`Space`) passing `source: { caseId, recordId, clueRefId }` to `UniversalEvidenceModal`.

---

## 4. Release 2 Future Extensions (`US-039`)
* Dark-themed Incognito mode (`#1C1C1E`), date section headers (*Hôm nay*, *Hôm qua*), and styled forum thread reader templates remain reserved for Release 2 (`US-039`).
