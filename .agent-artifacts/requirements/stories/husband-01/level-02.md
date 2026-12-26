---
husband: husband_01
level: 2
---

# Hồ sơ Đặc tả Cốt truyện - Màn 2: Sugar Baby của Phú bà

> **Thẩm quyền Tác giả**: Tài liệu SSOT cho **Màn 2 (`case_02`, `levelNumber: 2`)** của người chồng Nguyễn Huy Thịnh (`husband_01`). Dùng đồng bộ cùng [husband-profile.md](husband-profile.md), [friend-aliases.md](../friend-aliases.md), [level-02-storyboard.md](level-02-storyboard.md) và [level-02-phone-data.md](level-02-phone-data.md).

---

## 1. Bối cảnh Vụ án & Thông số Độ khó

- **Thời điểm điều tra**: `23:10`, Thứ Sáu `30/10/2026` (`narrativeDate: "2026-10-30"`, `narrativeTime: "23:10"`). Hai tuần sau Màn 1; vợ (Trần Minh Thư) đang mang thai **8 tuần**.
- **Độ khó**: Trung bình (`allowedStrikes: 4`, 1 mã PIN 4 số dùng chung **`3010`** đặt tại **Album Ẩn trong `Photos`** (`challengeId: "lock_photos"`, `targetType: "album"`, `targetId: "album_hidden"`) và **Trò chuyện ẩn trong `Zola`** (`challengeId: "lock_zola_chat"`, `targetType: "chat"`, `targetId: "thread_l2_oanh"`)). Hũ Quỹ Đen trong `Techcornbank` **mở sẵn** không khóa PIN. Màn hình khóa ngoài **không** yêu cầu passcode.
- **Phạm vi Ứng dụng (11/12 app mở)**:
  - Mở khóa (11): `internet-messaging` (Zola), `banking` (Techcornbank), `ecommerce` (Shopoo), `phone`, `messages`, `photos`, `web-browser` (Safali), `personal-notes` (Ghi chú), `email` (GeeMail), `ride-hailing` (Grap), `team-collaboration` (Tim).
  - Giữ khóa xám (1): `professional-network` (InkedLin) dành cho Màn 3.
- **Kết luận Sự thật (`groundTruth`)**:
  - `verdict`: `sugar_relationship`
  - `culpritSuspectId`: `suspect_01`
  - `wifeTitle`: `"Khắc tinh Sugar Baby"`
  - `narrativeRoast`: *"Hợp đồng bảo trì 3 triệu mà số lạ 0909 888 999 - Phó TGĐ Trần Kiều Oanh chuyển hẳn 32 triệu gọi bé cưng, còn mua đồng hồ 18,5 triệu giấu trong Album Ẩn PIN 3010 rồi bảo vợ là fake 300k! Video quay từ 18:12 mà 21:25 gửi vợ, trong khi Grap chở thẳng sang Indochina Plaza 241 Xuân Thủy mừng sinh nhật phú bà. Làm Sugar Baby mà còn non lắm!"*
  - `overJealousRoast`: *"Chị Hồng Emerald trả công cài phần mềm POS quán cafe rồi tặng vợ bầu voucher gội đầu đấy! Em ghen nhầm phú bà thật rồi."*

---

## 2. Danh sách Nghi phạm (`suspectPool`)

| Suspect ID | Tên hiển thị ban đầu | Danh tính thật | App phát hiện đầu tiên | Vai trò |
|---|---|---|---|---|
| `suspect_01` | `Số lạ 0909 888 999` (trước lột mặt nạ) / `Trần Kiều Oanh` (sau SG1) | Trần Kiều Oanh (43t, sinh `30/10/1983`, Phó TGĐ An Phát Holdings, SĐT `0909 888 999`) | `internet-messaging` | **Kẻ chủ mưu (Sugar Mommy)** |
| `suspect_02` | `Hồng Emerald` | Ngọc Bích Hồng (34t, Chủ chuỗi Cafe & Spa) | `banking` | Bẫy Sugar Mommy #1 (Vô tội) |
| `suspect_03` | `Nguyễn Thị Thu Hương` | Nguyễn Thị Thu Hương (25t, Marketing, đã chuyển chi nhánh) | `banking` | Bẫy người cũ Màn 1 (Vô tội) |
| `suspect_04` | `Trang Bịp` | Hồng Trang (27t, bạn bè) | `internet-messaging` | Bẫy nghi ngờ (Vô tội) |
| `suspect_05` | `Linh Yoyo` | Linh (31t, kế toán, bạn nhóm 95) | `banking` | Bẫy chuyển khoản (Vô tội) |
| `suspect_06` | `Vượng Coin` | Lương Ngọc Vượng (34t, IT, coin thủ) | `banking` | Bẫy dòng tiền `18tr` (Vô tội) |

---

## 3. Đồ Thị Bằng Chứng (`CaseKnowledgeGraph`)

### 3.1. Danh sách Nodes (12 nodes)

| Node ID | Loại (`type`) | Tên hiển thị (`label`) | App nguồn (`sourceAppId`) | Record ID (`recordRefId`) | Alternate Record IDs | Clue ID | Vỏ bọc (`isInitialDisguise`) |
|---|---|---|---|---|---|---|---|
| `node_suspect_01` | `suspect` | Trần Kiều Oanh · Phó TGĐ An Phát | - | - | - | - | `false` |
| `node_l2_phone_unknown` | `alias` | Số lạ 0909 888 999 | `phone` | `call_l2_01` | `call_l2_02` | `CLUE-PHONE-02` | `true` (unmasks -> `node_suspect_01`) |
| `node_l2_zola_oanh` | `alias` | Số lạ 0909 888 999 (Zola · Khác) | `internet-messaging` | `thread_l2_oanh` | `msg_l2_oanh_01..04` | `CLUE-ZOLA-12` | `true` (unmasks -> `node_suspect_01`) |
| `node_l2_email_contract` | `bridge_id` | HĐ-AP-2026-8386 · Trần Kiều Oanh (0909 888 999) | `email` | `email_l2_01` | - | `CLUE-MAIL-01` | `false` |
| `node_l2_vault_secret` | `record_clue` | Hũ Quỹ Ngoài Techcornbank: +32.000.000đ | `banking` | `vault_secret_02` | `vault_secret_02:deposit-0..2` | `CLUE-BANK-08` | `false` |
| `node_l2_photo_watch` | `record_clue` | Album Ẩn (PIN 3010): Ảnh mua đồng hồ 18.500.000đ | `photos` | `photo_l2_watch_purchase` | - | `CLUE-PHOT-WATCH-L2` | `false` |
| `node_l2_browser_watch` | `record_clue` | Safali: Giấu đồng hồ tưởng hàng fake 300k & Phú bà U45 | `web-browser` | `hist_l2_01` | `hist_l2_02` | `CLUE-BROW-06` | `false` |
| `node_l2_shopoo_gift` | `record_clue` | Shopoo: Quà 20/10 gửi Indochina Plaza 241 Xuân Thủy | `ecommerce` | `order_l2_01` | - | `CLUE-POSH-07` | `false` |
| `node_l2_photo_video` | `record_clue` | Photos: Video văn phòng quay lúc 18:12 | `photos` | `video_office_ot` | - | `CLUE-PHOT-VIDEO-OFFICE` | `false` |
| `node_l2_zola_wife_video` | `record_clue` | Zola Vợ 21:25: Bị vợ ép quay video OT, gửi clip 18:12 | `internet-messaging` | `thread_l2_wife` | `msg_l2_wife_video` | `CLUE-ZOLA-13` | `false` |
| `node_l2_grap_trip` | `record_clue` | Grap Map: 19:00 đi Indochina Plaza & 22:55 về An Bình | `ride-hailing` | `trip_l2_01` | `trip_l2_02` | `CLUE-GRAP-04` | `false` |
| `node_l2_tim_server` | `record_clue` | Tim #server-ops 18:05: Nam Dev cho nghỉ sớm | `team-collaboration` | `ch_server_ops` | `tim_msg_01`, `tim_msg_02` | `CLUE-TIM-01` | `false` |

### 3.2. Danh sách Edges & 4 Smoking Guns (`edges`)

| Edge ID | Nguồn -> Đích | Quan hệ | Smoking Gun | Giải thích / Gợi ý Roast |
|---|---|---|---|---|
| `edge_l2_sg1_mask` | `node_l2_phone_unknown` <-> `node_l2_email_contract` | `bridges_identity` | **TRUE (SG1)** | Số lạ `0909 888 999` không lưu danh bạ trùng khớp hoàn toàn với Phó TGĐ **Trần Kiều Oanh** (sinh `30/10/1983`) trong phần Bên A hợp đồng `HĐ-AP-2026-8386`. |
| `edge_l2_sg2_vault` | `node_l2_email_contract` <-> `node_l2_vault_secret` | `bridges_identity` | **TRUE (SG2)** | Hợp đồng bảo trì chỉ `3.000.000đ/tháng`, nhưng Hũ Quỹ Ngoài Techcornbank nhận tới `32.000.000đ` từ `TRAN KIEU OANH` kèm lời nhắn gọi *"bé cưng"* và cho tiền mua đồng hồ. |
| `edge_l2_sg3_gift` | `node_l2_photo_watch` <-> `node_l2_browser_watch` | `contradicts_alibi` | **TRUE (SG3)** | Album Ẩn (PIN `3010`) giấu ảnh chụp mua chiếc đồng hồ Thụy Sĩ tem giá `18.500.000đ` tại tiệm, còn Safali lộ lịch sử tìm cách nói dối vợ là *"hàng fake 300k"*. |
| `edge_l2_sg4_alibi` | `node_l2_photo_video` <-> `node_l2_grap_trip` | `contradicts_alibi` | **TRUE (SG4)** | Video gốc trong Photos quay từ `18:12` (monitor phụ hiện `18:12`), còn bản đồ Grap Cầu Giấy chứng minh `19:00` Thịnh đi từ `28 Duy Tân` sang `Indochina Plaza · 241 Xuân Thủy` và `22:55` mới về tới `Chung cư An Bình` lúc `23:10`. |
| `edge_l2_zola_mask` | `node_l2_zola_oanh` <-> `node_l2_phone_unknown` | `bridges_identity` | `false` | Chat tự xóa 24h ở tab `Khác` với số lạ `0909 888 999` trùng khớp lịch sử cuộc gọi Điện thoại. |
| `edge_l2_watch_vault` | `node_l2_photo_watch` <-> `node_l2_vault_secret` | `bridges_identity` | `false` | Chiếc đồng hồ `18.500.000đ` trong Album Ẩn mua ngay sau khoản tiền chu cấp từ `TRAN KIEU OANH` trong Hũ Quỹ Techcornbank. |
| `edge_l2_shopoo_mask` | `node_l2_shopoo_gift` <-> `node_l2_email_contract` | `bridges_identity` | `false` | Đơn quà 20/10 trên Shopoo gửi tới `Indochina Plaza · 241 Xuân Thủy` dùng đúng số `0909 888 999` của bà Oanh. |
| `edge_l2_video_time` | `node_l2_zola_wife_video` <-> `node_l2_photo_video` | `contradicts_alibi` | `false` | Bị vợ ép quay video lúc `21:25` nhưng gửi lại clip gốc quay từ `18:12`, lệch hơn 3 tiếng. |
| `edge_l2_tim_alibi` | `node_l2_tim_server` <-> `node_l2_zola_wife_video` | `contradicts_alibi` | `false` | Nam Dev cho cả team nghỉ từ `18:05` trên Tim, bác bỏ lời khai OT đêm cùng Nam. |
| `edge_l2_grap_zola` | `node_l2_grap_trip` <-> `node_l2_zola_wife_video` | `contradicts_alibi` | `false` | Chuyến GrapCar `19:00` rời `28 Duy Tân` sang `Indochina Plaza · 241 Xuân Thủy` mừng sinh nhật bà Oanh. |

- **`requiredSmokingGunEdgeIds`**: `["edge_l2_sg1_mask", "edge_l2_sg2_vault", "edge_l2_sg3_gift", "edge_l2_sg4_alibi"]`.

---

## 4. Kịch bản Đối chất 4 Nhịp (`confrontation.json`)

Câu hỏi chỉ hiện khi bảng có thẻ liên quan (`aboutSuspectId`, `evidenceRefIds` hoặc thẻ của `requiredEdgeIds`). Quy tắc đầy đủ: [US-016](../../output/epic-03-wife-notebook-verdict-social-sharing/us-016-anytime-confrontation-hub-dynamic-excuse-engine.md), tiêu chí 4.

| Giai đoạn | Chủ đề | Lựa chọn chính (`requiredEdgeIds`) | Phản ứng Nhánh True (`onTrue`) | Bẫy nghi ngờ / Nhánh False (`onFalse` - `smug`) |
|---|---|---|---|---|
| **Mở màn (`opening`)** | Khơi mào | `left`: *"{{husband.shortName}}, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?"* | `confident`: *"Ơ vợ bầu đừng nghĩ linh tinh! Anh ngồi OT server một mình tại công ty tới muộn, em bắt quay video anh gửi ngay tại văn phòng cho em xem rồi đấy. Đồng hồ này anh mua fake 300k đeo cho vui thôi."* | - |
| **Nhịp 1 (`beat_001`)** | Số lạ `0909 888 999` là ai? | `up` (`edge_l2_sg1_mask`): *"Rút kinh nghiệm lần trước nên anh không lưu danh bạ nữa, giấu tin nhắn tự xóa ở mục Khác, nhưng số 0909 888 999 chính là Phó Tổng Giám đốc Trần Kiều Oanh bên Indochina Plaza đúng không?!"* | `nervous`: *"À... chị Oanh là đối tác bên An Phát Holdings. Anh sợ em thấy tên phụ nữ trong danh bạ lại ghen như hồi trước nên mới không lưu số cho đỡ phiền thôi!"* | Bẫy `left` (Hồng Emerald): roast POS & voucher gội đầu bầu. Bẫy `right` (Thu Hương): roast trả 1.000đ & chuyển chi nhánh. |
| **Nhịp 2 (`beat_002`)** | Anh còn khoản tiền nào khác? | `up` (`edge_l2_sg2_subaccount`): *"Cái hợp đồng bảo trì bên An Phát ghi chỉ có 3 triệu một tháng, nhưng cái thẻ phụ đứng tên anh lại nhận tới 42 triệu từ Trần Kiều Oanh để anh đi mua vest với đồng hồ! Hợp đồng kia chỉ là cái bình phong thôi đúng không?!"* | `nervous`: *"Thì... dạo này anh thua lỗ coin với chứng khoán mất 18 triệu, chị Oanh quý anh làm việc được nên mở thẻ phụ chuyển thêm cho anh xoay xở thôi mà..."* | Bẫy `left` (Vượng Coin): roast thua lỗ đầu tư. Bẫy `right` (Linh Yoyo): roast trả tiền nhậu nhóm 95. |
| **Nhịp 3 (`beat_003`)** | Đồng hồ mới của anh | `up` (`edge_l2_sg3_gift`): *"Fake 300 nghìn cái gì mà trong Album Ẩn khóa bằng ngày sinh của bà Oanh còn nguyên ảnh anh chụp chiếc đồng hồ giá 18 triệu rưỡi, lại còn tin nhắn lúc 22:55 bà ta dặn đừng để lộ giá kẻo vợ nghi?!"* | `nervous`: *"Chị ấy... chị ấy cho tiền bảo anh mua đeo đi dự sinh nhật cho xứng, anh sợ em xót tiền rồi nghi ngờ nên mới giấu ảnh và nói là hàng fake..."* | Bẫy `left` (Trang Bịp): roast đùa 500 tỷ khi nhờ tư vấn laptop cùng Bách Chut. |
| **Nhịp 4 (`beat_004`)** | Tối đó anh thật sự ở đâu? | `up` (`edge_l2_sg4_alibi`): *"21:25 anh vẫn quay video gửi cho tôi, thề sống thề chết là đang ngồi tăng ca một mình ở công ty tới tận 11 giờ... Thế mà lịch sử Grap vẫn còn rành rành ra đây này! 19:00 anh rời Duy Tân, sang thẳng Indochina Plaza mừng sinh nhật bà Oanh, rồi tận 22:55 mới bắt xe về tới nhà! Tôi đã tin anh thêm một lần nữa rồi, mà sao anh vẫn nỡ lừa dối tôi hết lần này đến lần khác thế hả {{husband.shortName}}?! Anh định giải thích với tôi thế nào đây?!"* | `broken`: *"Vợ ơi anh sai rồi... anh thua lỗ coin không dám nói em, thấy chị Oanh chiều chuộng cho tiền dễ quá nên anh mờ mắt... anh chỉ muốn có tiền bù lỗ rồi mua yến sào cho em bầu thôi..."* | Thiếu EVD: *"Em bắt quay clip anh gửi hẳn video ở văn phòng tối om lúc 9 rưỡi rồi còn gì! Em không tin mắt mình nữa à?"* |
| **Kết thúc (`ending`)** | Phán quyết của vợ | `left` (`divorce`): *"Tôi đang bầu 8 tuần mà anh đi làm Sugar Baby cho người ta. Cầm chiếc đồng hồ 18 triệu rưỡi của anh mà sang Indochina Plaza ở luôn với phú bà đi."* / `right` (`forgive`): *"Đóng ngay cái Thẻ phụ trả lại từng đồng cho bà ta, cắt đứt hợp đồng bình phong và nộp toàn bộ tài khoản cho tôi quản lý. Đây là cơ hội cuối cùng vì con."* | `broken`: ly hôn / tha thứ -> Danh hiệu **`Khắc tinh Sugar Baby`**, 3 Sao + Roast Card | - |
| **Hậu kết (`epilogue`)** | Móc nối Màn 3 | Không lựa chọn | Thông báo `InkedLin` (Màn 3): *"Bạn có 1 lời mời kết nối mới từ một tài khoản ẩn danh cùng công ty..."* | - |

---

## 5. Khóa Bảo mật & Thông báo Khởi phát

- **`lockChallenges`** (1 mã PIN `3010` dùng chung cho 2 nơi giấu, không gợi ý lộ trong prompt — nhường phần dẫn đường cho Giác quan thứ 6):
  - `lock_photos`: `targetType: "album"`, `targetId: "album_hidden"`, `lockType: "numeric_pin"`, `expectedAnswer: "3010"`, `clueSourceApp: "email"`, `promptQuestion: "Nhập mã PIN 4 số mở Album Ẩn"`
  - `lock_zola_chat`: `targetType: "chat"`, `targetId: "thread_l2_oanh"`, `lockType: "numeric_pin"`, `expectedAnswer: "3010"`, `clueSourceApp: "email"`, `promptQuestion: "Nhập mã PIN 4 số mở Trò chuyện ẩn"`
- **Thông báo Đẩy (`notifications`)**:
  - `toast_l2_01` (`internet-messaging`, `Zola • 22:55`): `"Bạn có 1 tin nhắn mới (Nội dung đã ẩn)"`
  - `toast_l2_02` (`banking`, `Techcornbank • 21:40`): `"+3.500.000 đ từ NGOC BICH HONG: Gui em Thinh"` (mồi bẫy Sugar Mommy Hồng Emerald)
