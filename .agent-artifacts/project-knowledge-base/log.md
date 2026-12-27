# Project Knowledge Base Update Log

## 2026-12-26

* **UPDATE - Game UX review fixes**: Progress protection for restart and level change ([US-036](../requirements/output/epic-01-virtual-phone-app-ecosystem/us-036-husband-carousel-level-selector-hub.md)), always visible menu handle and phone Back order ([US-038](../requirements/output/epic-01-virtual-phone-app-ecosystem/us-038-ios27-phone-shell-lockscreen-hybrid-unlock.md)), pinned mark and unpin at the source ([Evidence Board Features](solution-context/apps/phone-os/evidence-board/features.md)). Lives use one wording, `src/shared/strikes.ts`.

* **UPDATE - Phone testing fixes**: App close as a spring throw without a middle stop ([Behaviors & Motion](solution-context/design-system/behaviors-motion.md)), board zoom with a fixed card layout ([Evidence Board](solution-context/apps/phone-os/evidence-board/app-design.md)), Game Toast and Minimal Text rule ([Game Design System](solution-context/design-system/game-design-system.md)), no search button on the home screen, menu arrow on the home screen only ([US-038](../requirements/output/epic-01-virtual-phone-app-ecosystem/us-038-ios27-phone-shell-lockscreen-hybrid-unlock.md)).

* **ADD - Performance standard**: Added [performance-standard.md](solution-context/architecture/performance-standard.md) with goals, commands and rules. `scripts/perf/budget.test.mjs` enforces the size limits in CI. Voice originals moved to `audio-masters/`.

## 2026-12-15

* **UPDATE - Evidence Context Modal & Timeline Rail UI**: Updated [Evidence Board Design](solution-context/apps/phone-os/evidence-board/app-design.md) and [Evidence Board Features](solution-context/apps/phone-os/evidence-board/features.md) to document `EvidenceContextModal` and `ClueTimelineRail` (`relaxed` mode): removed the bottom footer action buttons (`Đi tới nguồn` / `Đóng`), removed the yellow highlight background on content details, and tightened mobile padding for higher information density.

## 2026-10-21

* **REORGANIZE - Project overview and runtime ownership**: Moved `project-summary.md` to [project-summary.md](project-summary.md) and `ARCHITECTURE.md` to [runtime code ownership](solution-context/architecture/runtime-code-ownership.md). Added knowledge-base metadata, repaired document-relative links, and updated repository, agent, and plan references.

## 2026-10-15

* **UPDATE - Techcornbank display capitalization**: User confirmed **Techcornbank** as the parody app name. Updated runtime labels, notifications, canonical specifications, requirements, and wireframe text; lowercase identifiers, paths, and CSS selectors remain stable.

* **UPDATE - Techcornbank naming and Home navigation**: User confirmed the app name across all documents and removal of the Home transaction feed on 2026-10-15.
  - [Banking design](solution-context/apps/banking/app-design.md) and [features](solution-context/apps/banking/features.md): Home now contains account summary and shortcuts; transaction records and filters are reached through account/history navigation. Removed player theme customization and the visible receipt pin shortcut in favor of the already confirmed universal evidence gesture.
  - Updated banking references across the project overview, architecture, design registry, clue catalog, related app specifications, requirements, and existing phone-shell wireframes. Runtime source code is outside this documentation update.
  - US-004 and its ASCII wireframe carry the same approved layout and name. HTML remains gated on ASCII review.
  - Evidence: user replies in the [US-004 elicitation record](../requirements/output/elicitation/2026-10-15-us-004-techcornbank.md) and the [official redesign announcement](https://techcombank.com/thong-tin/thong-bao/techcombank-ra-mat-giao-dien-hoan-toan-moi-nang-tam-trai-nghiem-tai-chinh-so). The game layout is a simplified adaptation, not a visually verified exact reproduction.

* **STREAMLINE & STANDARDIZE**: [solution-context/design-system/design.md] - Streamlined Master Hub into a super-lean specification and enforced Ionicons-only standard:
  - Eliminated all repetitive token and layout descriptions duplicated from child specifications (`tokens.md`, `accessibility-layout.md`, `behaviors-motion.md`).
  - Mandated **Ionicons exclusively** for all UI iconography across the OS shell and parody apps; strictly prohibited Lucide, React-Icons, FontAwesome, SF Symbols, and emojis.
  - Reduced `design.md` to ~100 high-signal lines focusing exclusively on architecture, progressive discovery, atomic principles, and legal boundaries.

* **PURGE & DELEGATE**: [solution-context/design-system/evidence-ux.md] - Removed `evidence-ux.md` from the Universal Design System:
  - Recognized that evidence pinning, long-press actions, suspect boards, decoy handling, and forensic zoom viewers are concrete gameplay features rather than design system principles.
  - Re-anchored feature authority in [apps/phone-os/wife-notebook/features.md](../apps/phone-os/wife-notebook/features.md) and [apps/phone-os/photos/features.md](../apps/phone-os/photos/features.md).
  - Codified the high-level design principle (Authentic App Fidelity / Zero-Spoiler UI Invariant) directly within Section 2.7 of [design-system/design.md](design.md).

* **MODULARIZE & REFACTOR**: [solution-context/design-system/] - Broke down monolithic `design.md` into 3 targeted developer-centric topic specifications and streamlined `design.md` into the Master Architecture Hub:
  - `tokens.md`: Authoritative specification for universal semantic colors (`--sys-*`), 3-tier frosted glass hierarchy (`.glass-*`), base-8 spacing scale (`--space-*`), z-index ladder (`z-0`–`z-100`), and squircle radius tokens.
  - `accessibility-layout.md`: Consolidated WCAG 2.1 AA/AAA accessibility boundaries, Apple HIG 12-tier dynamic type scale (rem/px), touch target ergonomics ($44\text{px} \times 44\text{px}$), contrast rules, universal $16\text{px}$ gutters, safe areas, and viewport geometry ($393\text{px} \times 852\text{px}$).
  - `behaviors-motion.md`: Codified systemic mobile behaviors (edge swipe-back navigation, modal bottom sheets with drag-dismiss, Dynamic Island toast descent/auto-retract, active press state physics, spring curves, and audio-haptics).
  - `design.md`: Streamlined into a lean Master Hub containing the Developer Discovery Map, Atomic Design principles, Authentic App Fidelity principle, Parody App Token Isolation rules, canonical 12-app registry, and legal trade dress boundaries.

* **UPDATE & CODIFY**: [solution-context/design-system/design.md] - Codified Universal Semantic Colors & Token Ownership Delegation:
  - Added Section 8.1 defining universal semantic color tokens (`--sys-canvas`, `--sys-surface`, `--sys-text-*`, `--sys-divider`, `--sys-accent`, `--sys-badge-red`, `--sys-clue-amber`, `--sys-success-green`) shared across all virtual parody apps and the phone shell.
  - Formalized strict 3-tier color ownership delegation: Universal rules in `design.md`, physical hardware shell & launcher tokens in `phone-os/shell/app-design.md`, and parody brand palettes in dedicated `apps/<app_id>/app-design.md`.
  - Generalized Section 4.3 height breakpoints and updated Section 9.2 progressive discovery registry to all 12 parody apps plus Phone OS Shell and Wife's Notebook HUD.

* **UPDATE**: [solution-context/design-system/design.md] - Modernized Section 3.1 (Typography Scale & Font Size Boundaries) to 2027 mobile best practices:
  - Transitioned authoritative baseline tokens to `rem` units with explanatory `px` equivalents.
  - Reclassified $34\text{px}$ (`2.125rem`) as Base Scale Ceiling ($100\%$ default) to guarantee unobstructed WCAG 1.4.4 dynamic accessibility scaling up to $200\%$.
  - Documented explicit $10\text{px}$ (`0.625rem`) bold all-caps exception for dialer keypad mnemonic subtext.
  - Added governing principles for REM token authority and optical letter-spacing (negative tracking on display headers, positive tracking on micro-captions).

* **REFACTOR**: [solution-context/design-system/design.md] - Refactored Section 2 (Atomic Design) from an exhaustive concrete component/wireframe catalog into high-level architectural principles:
  - Replaced detailed enumeration of concrete atoms, molecules, organisms, ASCII template wireframes, and pages with governance principles (unidirectional token derivation, single-responsibility composition, subsystem encapsulation, content-agnostic scaffolding, declarative hydration, and reuse-first component governance).
  - Preserved concrete component specifications within their modular companion documents (`phone-os/*.md`, `apps/<app_id>/app-design.md`).

## 2026-10-14

* **RESTRUCTURE & UPDATE**: [solution-context/apps/phone-os/] - Modernized Phone OS design architecture to iOS 26/27 standards and resolved structural overlap:
  - `phone-os/shell/app-design.md`: Created dedicated UI/UX specification for the physical phone chassis, Neural Dynamic Island, 12-app SpringBoard launcher grid, and persistent zero-label frosted dock with iOS 26/27 tinted icon tokens.
  - `phone-os/app-design.md`: Rebalanced into the Master OS System & Design Token Umbrella, delegating launcher/shell wireframes to `shell/app-design.md` and updating progressive discovery mappings.
  - `phone-os/shell/features.md`: Updated to 12-App Grid Invariant and synchronized `PhoneOSState` schema.
  - `phone-os/home-launcher.md`: Synchronized SpringBoard ASCII layout with the 12-app grid.
  - `phone-os/photos/app-design.md`: Upgraded from legacy 3-tab bar to iOS 26/27 unified single-scroll photostream, smart suspect collections, and forensic lightbox with AI Clean Up / Spatial Reframing lens.
  - `phone-os/phone/` & `phone-os/messages/`: Decoupled legacy `comms` into two standalone apps matching iOS 26/27 standards:
    - `phone/`: Dialer, Recents call log (without voice transcripts), Contacts directory, and secret memo inspector.
    - `messages/`: SMS threads, parody Tapbacks, dynamic text effects, and brand hotel booking confirmations.
  - `phone-os/comms/`: Completely purged; refactored all active references (`CLUE-COMM-01/03` -> `CLUE-PHONE-01/02`, `CLUE-COMM-02` -> `CLUE-MSG-01`, and `comms` -> `phone` / `messages`) across `hoang/level-01.md`, `clue-traceability-matrix.md`, `clue-ideas-inventory.md`, and `functional-decomposition.md`.
  - Architecture & Design System: Updated `apps-features-architecture.md` and `design.md` registries.

* **UPDATE & CREATE**: [solution-context/apps/ecommerce/] - Re-anchored and streamlined Shopoo e-commerce application design to authentic Shopee captures with strict parody game optimization:
  - `app-design.md`: Upgraded to comprehensive design specification mirroring core e-commerce architecture while pruning non-detective bloat: streamlined 3-tab bottom navigation (`Home`, `Thông báo`, `Tôi`), pruned peripheral modules (`Deals`, `Mall`, `Live/Video streams`, `Dịch vụ tài chính`), retained order lifecycle pipeline (`Chờ xác nhận`, `Chờ lấy hàng`, `Chờ giao hàng`, `Đánh giá`), in-app seller chat with embedded product cards, and multi-channel logistics notifications.
  - `wireframe.md`: Authored complete, pixel-accurate ASCII wireframe specification covering 7 screens (`PosheeHomeView`, `PosheeProfileView`, `PosheeNotificationView`, `PosheeChatListView`, `PosheeChatDetailView`, `PosheeOrderDetailDrawer`, `PosheeSearchOverlay`) adhering strictly to the Zero-Emoji Invariant, mobile portrait viewport ($393\text{px} \times 852\text{px}$), and complete fictionalization/anonymization of all user accounts (`hoang_minh92`), stores (`DudeBasic`, `ToyWorld`), and products.
  - `features.md`: Expanded clue taxonomy with `CLUE-POSH-05` (Seller Chat discrete packaging / sizing concealment) and `CLUE-POSH-06` (Logistics tracking schedule contradiction), and pruned live/video attributes from declarative `PosheeData` contract.


* **CREATE**: [solution-context/design-system/design.md] - Created canonical Universal Design System & UI/UX Standards SSOT:
  - Atomic design principles (atoms, molecules, organisms, templates, pages) for emulated mobile OS and detective game HUD.
  - WCAG 2.1 AA/AAA accessibility baselines ($11\text{px}$ absolute minimum to $34\text{px}$ maximum, dynamic type scaling to 200%, $\ge 44\text{px} \times 44\text{px}$ hit-box ergonomics, contrast ratios, and `prefers-reduced-motion` fallbacks).
  - $8\text{px}$ base layout grid, universal $16\text{px}$ screen gutters, hardware safe area insets ($44\text{px}$ top, $34\text{px}$ bottom), and desktop/mobile viewport clamping.
  - Common systemic behaviors (edge swipe-back gesture, bottom sheet drag-to-dismiss, toast descent/retract, active press state damping, overscroll suppression).
  - Motion & feedback physics (iOS cubic-bezier curves, PIN error oscillation keyframes, simulated audio-haptic cues).
  - Universal evidence interaction UX ("Ghim Bằng Chứng" anti-spoiler invariant, clue inspect zoom modals, suspect tagging).
  - Core design tokens & 3-tier frosted glass hierarchy (`.glass-subtle`, `.glass-elevated`, `.glass-toast-light`).
  - Strict Parody App Token Isolation contract and DRY/SSOT progressive discovery navigation map to canonical `apps/<app_id>/app-design.md` specifications (eliminating token duplication).
  - Legal & parody trade dress boundaries (no Apple SF Symbols or hosted San Francisco fonts, satirical brand deviations).
* **UPDATE**: [solution-context/apps/phone-os/app-design.md] - Cross-referenced new Universal Design System SSOT as overarching parent standard.
  - `typography.md`: Apple HIG 12-tier dynamic type scale, Inter cross-platform font stack, and tabular numerals.
  - `bezel-shell.md`: Desktop titanium chassis frame, Dynamic Island pill cutout geometry, and responsive viewport rules.
  - `status-bar.md`: 3-zone layout, zero-carrier invariant, and capsule battery geometry.
  - `home-launcher.md`: SpringBoard grid, $2 \times 2$ detective smart stack widget, continuous squircles, and 4-app zero-label dock.
  - `pin-lockpad.md`: Authentic iOS passcode screen with dual-tier numeric dialer typography (digits + uppercase alphabet subtext) and error shake physics.
* **UPDATE**: [solution-context/apps/phone-os/app-design.md] - Converted monolithic master design into a high-level progressive discovery hub linking to the dedicated subsystem specifications.

## 2026-10-13

* **DELETE**: [indexes] - Removed redundant directory index files (`index.md`) and automated index synchronization across project-knowledge-base and requirements to eliminate agent CRUD overhead.

* **UPDATE**: [solution-context/apps/phone-os/wife-notebook] - Relocated wife-notebook into phone-os to inherit and reuse master Phone OS design system.

* **UPDATE**: [solution-context/apps] - Expanded virtual app suite from 8 to 11 apps (added GeeMail, InkedLin, Tim), migrated app folders to generic taxonomy, and updated SAD and requirement baselines.

## 2026-07-14

* **Update**: Added placeholder wiki knowledge areas and diagram folders so durable wiki pages can be grouped by project topic, with shared diagrams at `wiki/diagrams/` and area-specific diagrams under each knowledge area.

## 2026-07-09

* **Update**: Removed `references/` and `_templates/` from the project knowledge base; source evidence now belongs in `requirements/input/`, and the root `index.md` carries the compact project snapshot.
* **Update**: Clarified that `requirements/` is the delivery workbench and `wiki/` is the durable project wiki store.
* **Update**: Added explicit maintenance rules for initiative folders, epic folders, user story files, and hierarchy indexes.
* **Update**: Collapsed initiative and epic descriptions into their folder `index.md` files to avoid duplicate hierarchy pages.
* **Update**: Changed requirement output hierarchy to nested initiative folders with initiative `index.md`, nested epic folders with epic `index.md`, and user story Markdown files inside each epic folder.
* **Update**: Changed generated requirement hierarchy to `requirements/output/<epic-slug>/`; removed initiatives and epics wrappers. Moved sprint-scope under `.agent-artifacts/sprint-scope/`.
* **Update**: Added `requirements/input/` for new client requirement material and `requirements/output/` for generated BA deliverables.
* **Update**: Collapsed project governance and solution folders into `wiki/` and `solution-context/` so requirement research starts from fewer BA-relevant entry points.
* **Update**: Added requirement hierarchy guidance and controlled requirement tags.
* **Update**: Tailored the starter structure for outsourced software delivery with stakeholder, scope, delivery, and risk areas.
* **Initialization**: Created a generic OKF-style project knowledge-base structure and starter guide.
