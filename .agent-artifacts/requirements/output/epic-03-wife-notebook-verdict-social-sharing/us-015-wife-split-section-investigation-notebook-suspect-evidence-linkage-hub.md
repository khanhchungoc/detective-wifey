---
type: Requirement Story
epic: "Epic 03: Wife's Detective Notebook, Anytime Confrontation & Social Sharing"
status: draft
description: "Establishes the mobile-optimized 2A Detective Corkboard Node Canvas, declarative Knowledge Graph schema (System Scope 1C), tap-to-connect red-string pairing, and zero-spoiler alias resolution."
tags: [requirement, user-story, wife-notebook, node-graph, corkboard-canvas, zero-spoiler, mobile-ux]
timestamp: "2026-10-16T18:20:00+07:00"
---

# US-015 - Wife's Detective Corkboard Node Canvas & Zero-Spoiler Linkage Engine

### Epic: [Epic 03: Wife's Detective Notebook, Anytime Confrontation & Social Sharing](./epic.md)

---

### User Story Statement

As a jealous wife investigating suspicious traces across parody phone apps, I want to pan and pinch-to-zoom across a corkboard canvas to arrange clue nodes, connect relationship strings, and jump directly to any clue's original app location.

---

### Wireframe & UI Reference

- **Authoritative ASCII Wireframe SSOT**: [`wireframes/wireframe-us-015-corkboard-node-canvas.md`](./wireframes/wireframe-us-015-corkboard-node-canvas.md)
- **Parent App Design Specification**: [`wife-notebook/app-design.md`](../../../project-knowledge-base/solution-context/apps/phone-os/evidence-board/app-design.md)
- **Master OS Design System**: [`phone-os/app-design.md`](../../../project-knowledge-base/solution-context/apps/phone-os/app-design.md)

---

### Definitions & Domain Rules

- **Terms**: The [investigation glossary](../../../project-knowledge-base/glossary/investigation-glossary.md) defines card, string, evidence, group, and bridging. Every level stores its graph in `knowledgeGraph` in the level `meta.json`.
- **System Scope 1C (End-to-End Declarative Graph)**: The case schema, authoring tools, and runtime engine operate on a unified Knowledge Graph (`CaseKnowledgeGraph`) composed of typed Nodes (`Suspect`, `Alias`, `BridgeIdentifier`, `RecordClue`, `TimelineSlot`) and typed Edges (`USES_ALIAS`, `BRIDGES_IDENTITY`, `OCCURRED_AT`, `CONTRADICTS_ALIBI`).
- **Strict Zero-Spoiler Alias Resolution Invariant**: Long-pressing narrative content via `StoryEvidenceTarget` (380ms) pins only the raw observable node (e.g., alias handle `"Anh Tuấn Thợ Điện"`, phone number `0988886677`, order record `order_005`). The game engine strictly forbids exposing the culprit suspect identity (`suspect_01`) upon pinning. The game reveals the real name only when the player proves an evidence item that has `unmasksSuspectId`.
- **Mobile 2A Corkboard UX Paradigm**: The 2D node-link canvas operates inside the mobile portrait container (393px × 852px viewport) using:
  1. *Isolated Panning/Zooming*: Panning is handled via single-touch drag on empty canvas. Two-finger pinch gestures zoom the canvas continuously centered around the dynamic touch midpoint between 0.5x (macro overview) and 2.0x (close-up inspection) with boundary dampening. Panning and zooming gestures inside the canvas container apply `touch-action: none` and suppress OS swipe-back navigation (`useSwipeBack`).
  2. *Tap-to-Connect Pairing*: Connecting nodes uses a two-tap state machine (Tap Node A to highlight as source $\rightarrow$ Tap Node B to form a connecting red string) rather than micro cable dragging.
  3. *Unorganized Bottom Drawer ("Khay Manh Mối")*: Newly pinned items land in a collapsible bottom sheet drawer instead of automatically cluttering the active board. Players explicitly drag or tap "Đưa lên bảng" to place nodes.
  4. *Visual Mini-Map Radar*: A compact floating radar indicator (44px × 44px) shows the current viewport position relative to the overall 1200px × 1200px canvas bounds.
  5. *Cluster Snap on Merge*: When an Alias Node and a Bridge Node correctly link, they trigger a magnetic snap animation, grouping into a unified composite card to preserve screen real estate.
- **Clue Location Deep-Linking & Floating Return Navigation (`sourceAppId`, `recordRefId`)**:
  - Each clue node (whether placed on the corkboard canvas or queued in "Khay Manh Mối") carries provenance coordinates (`sourceAppId`, `recordRefId`, `clueRefId`).
  - Activating the dedicated location jump icon button (`IoNavigateOutline`) minimizes the Wife's Detective Notebook and deep-links directly to the original parody app and specific screen/conversation where the clue was discovered.
  - While viewing the source screen, an omnipresent top floating return pill (`[⤺ Quay lại Sổ tay]`, `IoReturnUpBackOutline`) remains anchored beneath the OS status bar (`z-index: 9999`).
  - Tapping the return pill immediately restores the Notebook, preserving the exact corkboard viewport coordinates, zoom level, drawer status, and draft connections.
  - Upon arrival at the target app screen, the system automatically scrolls the viewport to the source evidence item and applies a 1.5s subtle pulse-highlight effect (`ring-2 ring-fuchsia-500 ring-offset-2 animate-pulse`).

- **Corkboard Canvas Layout & Swimlane Architecture**:
  - *Virtual Canvas Extent*: $1200\text{px} \times 1200\text{px}$ coordinate plane centered by default at `(600, 600)`.
  - *3-Swimlane Magnetic Grid*:
    - **Left Swimlane ($X: 50 - 350\text{px}$)**: Reserved for `alias` (Vỏ bọc) and `suspect` (Hồ sơ nghi phạm) cards.
    - **Center Swimlane ($X: 450 - 750\text{px}$)**: Reserved for `bridge_id` (Cầu nối SĐT / Tên TK) and `record_clue` (Hóa đơn / Đơn hàng) cards.
    - **Right Swimlane ($X: 850 - 1150\text{px}$)**: Reserved for `timeline_slot` (Mốc giờ) and contradiction pairs (`contradicts_alibi`).
  - *Unorganized Bottom Drawer ("Khay Manh Mối Chưa Phân Loại")*:
    - Long-pressing any dynamic story evidence item in any virtual app (380ms) queues the card into this collapsible bottom sheet.
    - Players tap *"Đưa lên bảng"* to place the card onto the active board at the center of the viewport, or use *"Auto-Arrange"* to snap active cards into their designated swimlanes.

---

### Declarative Schema Contract (System Scope 1C)

```typescript
export type GraphNodeType = 
  | 'suspect'          // Canonical suspect profile (e.g., Hương Marketing)
  | 'alias'            // Disguised contact or handle (e.g., Anh Tuấn Thợ Điện)
  | 'bridge_id'        // Shared identifier (e.g., phone number, bank legal name)
  | 'record_clue'      // App record with evidence (e.g., Shopee dress order, Cơm Niêu receipt)
  | 'timeline_slot';   // Time marker (e.g., 20:46 vs 20:48)

export type GraphEdgeType =
  | 'uses_alias'          // Mystery contact uses disguised name
  | 'bridges_identity'    // Identifier links alias to legal suspect profile
  | 'occurred_at'         // Record belongs to a specific timestamp
  | 'contradicts_alibi';  // Two records contradict claimed whereabouts

export interface CaseGraphNode {
  nodeId: string;
  type: GraphNodeType;
  label: string;
  subtitle?: string;
  sourceAppId?: string;
  recordRefId?: string;
  clueRefId?: string;
  isInitialDisguise?: boolean;
  metadata?: Record<string, string>;
}

export interface CaseGraphEdge {
  edgeId: string;
  beatId: string; // the one question this true link belongs to
  sourceNodeId: string;
  targetNodeId: string;
  relationship: GraphEdgeType;
  explanationRoastHint?: string;
}

export interface CaseEvidence {
  evidenceId: string;
  beatId: string;
  strength: 'undeniable' | 'deniable';
  proofs: string[][]; // OR list; each proof is an AND set of nodeIds in one group
  unmasksSuspectId?: string; // proven evidence reveals this suspect's real name
}

export interface CaseKnowledgeGraph {
  nodes: CaseGraphNode[];
  edges: CaseGraphEdge[]; // true links only
  evidence: CaseEvidence[];
  combinedEvidence?: Array<{ beatId: string; evidenceIds: [string, string] }>;
}
```

---

### Acceptance Criteria (Plain English)

#### 1. Canvas Viewport & Navigation Gestures
- 1.1. The Wife's Detective Notebook sheet mounts a dedicated "Bảng Điều Tra Nối Dây" corkboard canvas covering the full-bleed viewport, paired with a compact top-right floating stats overlay pill (`36px` visual / `44×44px` touch target) displaying placed clue count (`IoDocumentsOutline` in white `#F1F5F9`) and proven question progress (`IoGitBranchOutline` in `#E11D48`, formatted as `<proven>/<total questions>`, for example `2/3`), and a split bottom control bar (icon-only "Xếp gọn" + primary "Đối chất" pill on the left; right-arrow Back icon `IoChevronForward` on the right).
- 1.2. Touching and dragging on the empty corkboard background smoothly pans the canvas viewport across a 1200px × 1200px virtual canvas bounds.
- 1.3. Canvas dragging within the active board area prevents triggering the parent shell's `useSwipeBack` gesture handler.
- 1.4. Two-finger pinch gestures continuously scale the corkboard canvas centered around the dynamic touch focal midpoint, supporting a clamped zoom range between 0.5x (broad board overview) and 2.0x (close-up clue inspection) with spring boundary resistance. Double-tapping empty canvas toggles between 1.0x (normal) and 1.5x (zoomed). The bottom dock provides step zoom buttons ([+] +25%, [-] -25%) and a [100%] reset button with current zoom percentage readout.
- 1.5. A floating mini-map radar widget displays in the upper right corner, rendering the player's current viewport bounding box relative to the canvas extent. Tapping the mini-map centers the viewport on the largest node cluster.
- 1.6. An "Auto-Arrange" button in the bottom floating dock automatically aligns active nodes into tidy vertical swimlanes (Aliases on Left, Bridge Clues in Center, Alibis and Timestamps on Right).

#### 2. Unorganized Nodes Drawer ("Khay Manh Mối")
- 2.1. Pinned evidence items from any app do not spawn directly onto the canvas; they are placed into the collapsible bottom drawer ("Khay Manh Mối").
- 2.2. The drawer header displays a count badge of unplaced nodes (e.g., `3 thẻ chưa đưa lên bảng`).
- 2.3. Tapping "Đưa lên bảng" on any drawer card places the node at the center of the current canvas viewport and removes it from the drawer.
- 2.4. Tapping a filter chip (`Tất cả`, `Tin nhắn`, `Hoá đơn`, `SĐT`, `Thời gian`) filters the items shown inside the drawer.
- 2.5. Each drawer card includes a companion "Đi tới nguồn" button (`IoNavigateOutline`) that directly executes clue location deep-linking without requiring the card to be placed on the canvas first.

#### 3. Tap-to-Connect Pairing Interaction
- 3.1. Tapping the card body of an unselected node card on the canvas selects it as Node A, rendering a pulsing high-contrast outline and entering "Đang nối dây" pairing mode. Tapping the header's location jump icon (`IoNavigateOutline`) bypasses pairing mode and immediately triggers clue location deep-linking.
- 3.2. While in pairing mode, the top banner displays an active prompt with a `[Huỷ thao tác]` button (`IoCloseOutline`) to abort pairing.
- 3.3. Tapping a second node (Node B) completes the pairing, draws an SVG yarn string between Node A and Node B (colour and mark per section 5) and triggers a 30ms haptic vibration pulse.
- 3.4. Tapping an existing yarn string or long-pressing a connected node displays a context action sheet with a `[Cắt dây]` button (`IoCutOutline`) to sever the connection.
- 3.5. Duplicate edges between the same two nodes are prevented.
- 3.6. Each link attempt shows one notice:

| Case | Notice |
|---|---|
| The link completes undeniable evidence | `Khớp. Chứng cứ này anh ta không chối được.` |
| The link completes a combined pair | `Hai manh mối này ghép lại thì hết đường chối.` |
| True link, but not enough | `Có liên quan, nhưng anh ta vẫn chối được.` |
| Unrelated cards | `Hai manh mối này chưa khớp.` |
| Cards already connected | `Hai thẻ này đã nối rồi.` |

#### 4. Strict Zero-Spoiler Alias Resolution & Cluster Merging
- 4.1. When an Alias node (e.g., `"Anh Tuấn Thợ Điện"`) is placed on the canvas, it renders as a mystery contact card with masked avatar (`IoGlassesOutline`) and zero references to the true suspect (`suspect_01`).
- 4.2. The engine grades groups per question (section 5). It reveals the real name only when a proven evidence item has `unmasksSuspectId`.
- 4.3. When the engine reveals a name, the connected cards play the merge animation and become an unmasked Suspect Cluster card (`NGUYỄN THỊ THU HƯƠNG - Marketing Technosoft`).
- 4.4. Incorrect or decoy connections remain visible on the board as player notes but do not reveal a name and do not prove evidence.

#### 5. Bridging, Evidence Grading & String Display
- 5.1. **Group**: A group exists per question (`beatId`). It joins cards that connect through strings with at least one true link of that question. Bridging is transitive. Unrelated strings and true links of another question never bridge.
- 5.2. A card stands for every node that it proves (its own ID, its conversation, its pinned messages). The link of an order to a phone record with the same number also proves the link between the order and the phone.
- 5.3. **Proven evidence**: An evidence item is proven when all nodes of one of its `proofs` are in one group. Three cards need two strings and give one evidence item.
- 5.4. **Question won**: The player has proven an `undeniable` item of the question, or both `deniable` items of one `combinedEvidence` pair. The two items of a pair do not have to connect with each other.
- 5.5. **String colour**: A string is red (`#DC2626`) and thicker when its group proves undeniable evidence, or when its evidence is part of a completed combined pair. All other strings are yellow (`#FBBF24`). After a cut, the game computes the colours again.
- 5.6. **Contradiction mark**: A string that carries a true `contradicts_alibi` link shows `≠` at its middle, in any colour. The mark does not depend on colour and has an accessible label. A contradiction is a relation type, not a strength.

#### 6. Confrontation & Verdict Integration
- 6.1. The board shows the number of proven questions (for example `2/3`).
- 6.2. Confrontation passes the board state to the engine of US-016 (Anytime Confrontation Hub & Dynamic Excuse Engine).
- 6.3. If the evidence of a question is missing, the husband always escapes. US-016 defines his replies, the life cost, and the stars.

---

#### 7. Clue Location Deep-Linking & Quick-Return Navigation
- 7.1. Each clue node card on the corkboard canvas displays a dedicated location jump icon button (`IoNavigateOutline`, touch target 36px × 36px) on its header, independent of the card body tap gesture.
- 7.2. Each unplaced clue card in the bottom drawer ("Khay Manh Mối") displays a companion "Đi tới nguồn" button (`IoNavigateOutline`) adjacent to "Đưa lên bảng".
- 7.3. Tapping the location jump action reads `sourceAppId` and `recordRefId`, minimizes the Wife's Detective Notebook, and navigates the virtual phone shell directly to the source app and specific record/conversation where the clue was originally found.
- 7.4. Upon navigating to the source screen, the viewport automatically scrolls to the source evidence item and triggers a 1.5s pulse-highlight effect (`ring-2 ring-fuchsia-500 ring-offset-2 animate-pulse`) around the target element.
- 7.5. While viewing the source screen via clue jump, an omnipresent top floating return pill (`[⤺ Quay lại Sổ tay]`, `IoReturnUpBackOutline`) docks at the top status area (`z-index: 9999`).
- 7.6. Tapping the "Quay lại Sổ tay" floating pill immediately restores the Wife's Detective Notebook, preserving the exact corkboard canvas viewport coordinates, zoom level, drawer sheet state, and any active pairing selection.

---

### Open Questions

None.

