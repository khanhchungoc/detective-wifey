---
husband: husband_01
level: 3
---

# Hồ sơ Đặc tả Cốt truyện - Màn 3: Chiếc đồng hồ 300k

> **Mốc thời gian**: Màn 3 diễn ra năm 2027. Ngày không ghi năm trong khoảng 19/10-30/10 là năm 2027; chuyện 15/10, 17/10 của Hương là năm 2026. Đơn quà Shopoo cho chị Oanh trong game là đơn 8/3/2027 mang từ Màn 2. Dữ liệu trong game thắng khi khác tài liệu.

**Trạng thái**: đã duyệt, đã có trong game. Còn thiếu bản thu cho các câu ở mục 3.4.

> **Thẩm quyền Tác giả**: Tài liệu SSOT cho **Màn 3 (`case_03`, `levelNumber: 3`)** của người chồng Nguyễn Huy Thịnh (`husband_01`). Dùng đồng bộ cùng [husband-profile.md](husband-profile.md), [friend-aliases.md](../friend-aliases.md), [level-03-storyboard.md](level-03-storyboard.md) và [level-03-phone-data.md](level-03-phone-data.md).

---

## 1. Bối cảnh Vụ án & Thông số Độ khó

- **Thời điểm điều tra**: `23:10`, Thứ Bảy `30/10/2027` (`narrativeDate: "2027-10-30"`, `narrativeTime: "23:10"`). Sau Màn 2 gần tám tháng.
- **Độ khó**: Trung bình (`allowedStrikes: 3`), một mã PIN 4 số dùng chung `3010` cho 3 chỗ khóa (mục 5.3). Màn hình khóa ngoài không yêu cầu passcode.
- **Phạm vi Ứng dụng (10/12 app mở)**: xem mục 4.2.

---

## 2. Danh sách Nghi phạm (`suspectPool`)

| Suspect ID | Tên hiển thị ban đầu | Danh tính thật | App phát hiện đầu tiên | Vai trò |
|---|---|---|---|---|
| `suspect_01` | Số lạ 0909 888 999 | Trần Kiều Oanh (43t, sinh `30/10/1983`, Phó TGĐ An Phát Holdings, SĐT `0909 888 999`) | `internet-messaging` | **Kẻ chủ mưu (Sugar Mommy)** |
| `suspect_02` | Hồng Emerald | Ngọc Bích Hồng (34t, chủ chuỗi Cafe & Spa) | `banking` | Bẫy (vô tội) |
| `suspect_03` | Nguyễn Thị Thu Hương | Nguyễn Thị Thu Hương (26t, Marketing, đã chuyển chi nhánh) | `banking` | Bẫy người cũ Màn 1 (vô tội) |
| `suspect_04` | Trang Bịp | Hồng Trang (27t, bạn bè) | `internet-messaging` | Bẫy (vô tội) |
| `suspect_05` | Linh Yoyo | Linh (31t, kế toán, bạn nhóm 95) | `banking` | Bẫy (vô tội) |
| `suspect_06` | Vượng Coin | Lương Ngọc Vượng (34t, IT, coin thủ) | `banking` | Bẫy dòng tiền (vô tội) |

---

## 3. Sự thật, Lời Roasting & Kịch bản Đối chất

### 3.1. Kết luận Sự thật (`groundTruth`)
- **`verdict`**: `sugar_relationship`
- **`culpritSuspectId`**: `suspect_01`
- **`wifeTitle`**: "Khắc tinh Sugar Baby"

### 3.2. Lời Roasting Kết thúc Vụ án
- **Chiến thắng (`narrativeRoast`)**:
  > *"Hợp đồng bảo trì 3 triệu/tháng qua STK 1903 8866 5522 chỉ là bình phong: đúng số tài khoản Thẻ phụ đó đã nhận tới 42 triệu từ số lạ 0909 888 999 - Phó TGĐ Trần Kiều Oanh! Mua đồng hồ 18,5 triệu giấu ảnh trong Album Ẩn PIN 3010 rồi nói dối vợ là fake 300k, trong khi Grap chở thẳng từ 28 Duy Tân sang Indochina Plaza 241 Xuân Thủy tới 22:55 mới về. Làm Sugar Baby mà còn non lắm!"*
- **Ghen nhầm (`overJealousRoast`)**:
  > *"Chị Hồng Emerald trả công cài phần mềm POS quán cafe rồi tặng em voucher gội đầu đấy! Em ghen nhầm phú bà thật rồi."*

### 3.3. Lời chối khi đã có chứng cứ chối được (`deniedReplies`)

*Mood luôn `smug`, vẫn mất 1 lượt. Game dùng dòng đầu tiên có chứng cứ đã được chứng minh. Quy tắc: `level-designer`, mục 3.3 quy tắc thiết kế.*

| beatId | evidenceId | husbandLine |
|---|---|---|
| `l3_beat_003` | `evidence_l3_watch_payment` | *"Thì... đồng hồ thật, anh mua bằng tiền thưởng dự án. Anh sợ em xót tiền nên mới giấu!"* |
| `l3_beat_003` | `evidence_l3_watch_search` | *"Thì... đồng hồ thật, anh mua bằng tiền thưởng dự án. Anh sợ em xót tiền nên mới giấu!"* |
| `l3_beat_004` | `evidence_l3_video_time` | *"Clip đó anh quay từ chiều, gửi cho em yên tâm thôi. Nhưng tối anh vẫn ở công ty mà!"* |

### 3.4. Kịch bản Đối chất Theo Nhịp (`confrontationScript`)

*Mỗi `beatId` là một câu hỏi. Cách game chấm: [US-016](../../output/epic-03-wife-notebook-verdict-social-sharing/us-016-anytime-confrontation-hub-dynamic-excuse-engine.md). Không câu nào có ghép chứng cứ.*

#### Câu hỏi chính (`isLead: true`)

| beatId | topic | choiceId / slot | unverifiedWifeLine | wifeLine | combinedWifeLine | onTrue | onFalse |
|---|---|---|---|---|---|---|---|
| `l3_beat_001` | Số lạ 0909 888 999 là ai? (thẻ: "Số 0909 888 999 là của ai?") | `l3_choice_003` / `up` | *"Số lạ 0909 888 999 không lưu tên trong máy anh là ai thế?"* | *"Rút kinh nghiệm lần trước nên anh không lưu danh bạ nữa, nhưng số 0909 888 999 chính là số của bà Oanh đúng không?!"* | - | `nervous`: *"À... chị Oanh là đối tác bên An Phát Holdings. Anh sợ em thấy tên phụ nữ trong danh bạ lại ghen như hồi trước nên mới không lưu số cho đỡ phiền thôi!"* | `smug`: *"Khách hàng VIP người ta không thích lưu số mà hay bật tự xóa cho bảo mật hệ thống thôi. Em không có bằng chứng lại đa nghi rồi!"* |
| `l3_beat_002` | Anh còn khoản tiền nào khác? (thẻ: "An Phát trả anh những khoản nào?") | `l3_choice_006` / `up` | *"Hợp đồng freelance với An Phát ngoài 3 triệu mỗi tháng trả qua tài khoản, anh còn nhận thêm khoản nào khác không?"* | *"Cái hợp đồng bảo trì bên An Phát ghi chỉ có 3 triệu một tháng, nhưng cái thẻ phụ đứng tên anh lại nhận tới 42 triệu từ Trần Kiều Oanh để anh đi mua vest với đồng hồ! Hợp đồng kia chỉ là cái bình phong thôi đúng không?!"* | - | `nervous`: *"Thì... dạo này anh thua lỗ coin với chứng khoán mất 18 triệu, chị Oanh quý anh làm việc được nên mở thẻ phụ chuyển thêm cho anh xoay xở thôi mà..."* | `smug`: *"Hợp đồng làm ăn có thưởng nóng dự án là chuyện bình thường. Em không có bằng chứng lại quy chụp anh à?"* |
| `l3_beat_003` | Đồng hồ mới của anh (thẻ: "Đồng hồ của anh ở đâu ra?") | `l3_choice_009` / `up` | *"Chiếc đồng hồ trên bàn thật sự là anh tự mua hàng fake 300k à?"* | *"Fake 300 nghìn cái gì mà trong Album Ẩn khóa bằng ngày sinh của bà Oanh còn nguyên ảnh anh chụp chiếc đồng hồ giá 18 triệu rưỡi?! Bà ta còn khen 'chiếc hồi chiều' đeo hợp với anh lắm!"* | - | `nervous`: *"Chị ấy... chị ấy cho tiền bảo anh mua đeo đi dự sinh nhật cho xứng, anh sợ em xót tiền rồi nghi ngờ nên mới giấu ảnh và nói là hàng fake..."* | `smug`: *"Anh đã bảo hàng fake 300k ngoài chợ rồi, em cứ soi mói cái đồng hồ làm gì?"* |
| `l3_beat_004` | Tối đó anh thật sự ở đâu? (thẻ: "Tối đó anh có ở công ty thật không?") | `l3_choice_011` / `up` | *"Anh chắc chắn lúc 21:25 tối nay anh đang ngồi ở công ty OT tới khuya chứ?"* | *"21:25 anh vẫn quay video gửi cho tôi, thề sống thề chết là đang ngồi tăng ca một mình ở công ty tới tận 11 giờ... Thế mà lịch sử Grap vẫn còn rành rành ra đây này! 19:00 anh rời Duy Tân, sang thẳng Indochina Plaza mừng sinh nhật bà Oanh! Tôi đã tin anh thêm một lần nữa rồi, mà sao anh vẫn nỡ lừa dối tôi hết lần này đến lần khác thế hả {{husband.shortName}}?! Anh định giải thích với tôi thế nào đây?!"* | - | `broken`: *"Vợ ơi anh sai rồi... anh thua lỗ coin không dám nói em, thấy chị Oanh chiều chuộng cho tiền dễ quá nên anh mờ mắt... anh chỉ muốn có tiền bù lỗ rồi mua quà cho em thôi..."* | `smug`: *"Em bắt quay clip anh gửi hẳn video ở văn phòng tối om lúc 9 rưỡi rồi còn gì! Em không tin mắt mình nữa à?"* |

#### Mở màn, bẫy nghi ngờ và kết thúc

| Bước | choiceId / slot | wifeLine | Phản ứng của chồng |
|---|---|---|---|
| `opening` | `l3_choice_001` / `left` | *"{{husband.shortName}}, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?"* | `confident`: *"Ơ vợ đừng nghĩ linh tinh! Anh ngồi OT server một mình tại công ty tới muộn, em bắt quay video anh gửi ngay tại văn phòng cho em xem rồi đấy. Đồng hồ này anh mua fake 300k đeo cho vui thôi."* |
| `l3_beat_001` bẫy | `l3_choice_004` / `left` | *"Chị Hồng Emerald tối nay chuyển cho anh 3 triệu rưỡi là tiền gì?"* | `smug`: *"Chị Hồng trả công anh cài phần mềm POS cho 2 quán cafe, còn gửi email tặng em voucher gội đầu dưỡng sinh nữa! Em ghen nhầm phú bà thật rồi."* |
| `l3_beat_001` bẫy | `l3_choice_005` / `right` | *"Nguyễn Thị Thu Hương vẫn còn chuyển khoản 1.000đ nhắn tin cho anh à?"* | `smug`: *"Cô ấy ở tận Sài Gòn, chuyển 1.000đ kỷ niệm ngày bị chặn thôi. Em xem, chỉ có chiều đến, anh có trả lời đâu!"* |
| `l3_beat_002` bẫy | `l3_choice_007` / `left` | *"18 triệu anh chuyển cho Vượng Coin với Phòng Chứng Khoán là giấu quỹ đen nuôi ai?"* | `smug`: *"Tiền anh ngu đi đu đỉnh coin với chứng khoán lỗ chổng vó ra đấy! Em đọc tin nhắn anh Vượng với anh Phòng xem anh còn đồng nào không."* |
| `l3_beat_002` bẫy | `l3_choice_008` / `right` | *"Linh Yoyo chuyển 2 triệu ghi 'Chị cho cưng nè' là sao?"* | `smug`: *"Linh Yoyo trả tiền bàn nhậu nhóm 95 hôm qua anh ứng trước, bà ấy hay đùa nhây thế trong nhóm chat đấy thôi!"* |
| `l3_beat_003` bẫy | `l3_choice_010` / `left` | *"Còn Trang Bịp bảo 'anh {{husband.shortName}} chỉ cần ngoan' là có ý gì?"* | `smug`: *"Nó đùa câu cửa miệng 'cần ny 500 tỷ' để nhờ anh với Bách Chut tư vấn mua laptop dưới 25 củ đấy. Em đọc cả đoạn chat nhóm đi!"* |
| `ending` | `l3_choice_012` / `left` (`divorce`) | *"Anh giấu tôi đi làm Sugar Baby. Cầm chiếc đồng hồ 18 triệu rưỡi mà sang Indochina Plaza ở luôn với phú bà đi."* | `broken`: *"Vợ ơi đừng đuổi anh... anh trả hết tiền và đồ cho bà ta ngay, đừng bỏ anh mà!"* |
| `ending` | `l3_choice_013` / `right` (`forgive`) | *"Đóng ngay cái Thẻ phụ trả lại từng đồng cho bà ta, cắt đứt hợp đồng bình phong và nộp toàn bộ tài khoản cho tôi quản lý. Đây là cơ hội cuối cùng của anh."* | `broken`: *"Anh chuyển trả và hủy thẻ phụ ngay trước mặt em. Anh thề không bao giờ dám mờ mắt vì tiền nữa!"* |
| `epilogue` | - | - | InkedLin: *"Bạn có 1 lời mời kết nối mới từ một tài khoản ẩn danh cùng công ty..."* |

Thắng cả 4 câu thì được danh hiệu "Khắc tinh Sugar Baby", thiếu một câu thì không thắng. Sao theo số mạng đã mất trong màn (kể cả nhập sai PIN): 0 mạng là 3 sao, 1 mạng là 2 sao, từ 2 mạng là 1 sao.

#### Lời thoại mới cần thu âm (6 câu)
- `l3_choice_003`: `wife`, `wife_unverified`.
- `l3_choice_009`: `wife`; `husband_denied_evidence_l3_watch_payment` và `husband_denied_evidence_l3_watch_search` (cùng một câu).
- `l3_choice_011`: `wife`; `husband_denied_evidence_l3_video_time`.

---

## 4. Cấu hình Ứng dụng & Mồi nhử Thông báo

### 4.1. Phân cấp Độ khó
- Màn 3, `allowedStrikes: 3`, 4 câu hỏi, 3 chỗ khóa chung một PIN.

### 4.2. Bảng Phân bổ Trạng thái Ứng dụng

| App ID | Có clue / chỉ sinh hoạt | Event / Activity ID nguồn |
|---|---|---|
| `internet-messaging` | Clue, giải oan | `EVT-05`, `EVT-10`, `EVT-11`, `ACT-03`, `ACT-05` |
| `banking` | Clue, giải oan | `EVT-04`, `EVT-05`, `EVT-06`, `ACT-01`..`ACT-03`, `ACT-05` |
| `ecommerce` | Clue, sinh hoạt | `EVT-03` |
| `phone` | Clue, giải oan | `EVT-09`, `ACT-04` |
| `photos` | Clue | `EVT-06`, `EVT-08` |
| `ride-hailing` | Clue | `EVT-09`, `EVT-11` |
| `web-browser` | Clue, sinh hoạt | `EVT-07` |
| `personal-notes` | Gợi ý PIN, sinh hoạt | `EVT-02` |
| `email` | Clue, giải oan | `EVT-01`, `ACT-05` |
| `messages` | Chỉ sinh hoạt | - |
| `team-collaboration`, `professional-network` | Khóa xám | - |

### 4.3. Thông số Thiết bị & Thông báo Khởi phát
- `narrativeTime`: `23:10`, `batteryPercent`: `34%`, `carrierTag`: `5G`, `pwaThemeColor`: `#0f172a`.
- `toast_l3_01` (`internet-messaging`, `Zola • 22:55`): "Bạn có 1 tin nhắn mới (Nội dung đã ẩn)"
- `toast_l3_02` (`banking`, `Techcornbank • 21:40`): "+3.500.000 đ từ NGOC BICH HONG: Gui em Thinh" (mồi bẫy Hồng Emerald)

---

## 5. Đồ Thị Bằng Chứng

### 5.1. Liên kết Sơ đồ Mermaid
- Xem mục 3 và 4 của [level-03-storyboard.md](level-03-storyboard.md).

### 5.2. Đồ thị và Chứng cứ (`knowledgeGraph` trong `meta.json`)
*Đồng bộ với `src/data/cases/husband_01/level_03/meta.json`, trường `knowledgeGraph`.*

#### Nodes
| nodeId | type | label | App nguồn / Record ID | clueId | isInitialDisguise |
|---|---|---|---|---|---|
| `node_suspect_01` | `suspect` | Trần Kiều Oanh · Phó TGĐ An Phát | - | - | `false` |
| `node_l3_zola_oanh` | `alias` | Số lạ 0909 888 999 (Zola · Khác) | `internet-messaging` / `thread_l3_oanh` | `CLUE-ZOLA-12` | `true` |
| `node_l3_phone_unknown` | `alias` | Số lạ 0909 888 999 | `phone` / `call_l3_01` | `CLUE-PHONE-02` | `true` |
| `node_l3_email_contract` | `bridge_id` | HĐ-AP-2027-8386 · STK 1903 8866 5522 | `email` / `email_l3_01` | `CLUE-MAIL-01` | `false` |
| `node_l3_shopoo_gift` | `record_clue` | Shopoo: Quà 8/3 gửi Chị Oanh (0909 888 999) | `ecommerce` / `order_l3_01` | `CLUE-POSH-07` | `false` |
| `node_l3_sub_account` | `record_clue` | Thẻ phụ Techcornbank · STK 1903 8866 5522 | `banking` / `sub_account_02` | `CLUE-BANK-08` | `false` |
| `node_l3_photo_watch` | `record_clue` | Album Ẩn (PIN 3010): Ảnh mua đồng hồ 18.500.000đ | `photos` / `photo_l3_watch_purchase` | `CLUE-PHOT-WATCH-L2` | `false` |
| `node_l3_zola_wife_video` | `record_clue` | Zola Vợ 21:25: Gửi video bảo đang ngồi OT công ty | `internet-messaging` / `thread_l3_wife` | `CLUE-ZOLA-13` | `false` |
| `node_l3_grap_trip` | `record_clue` | Grap Map: 19:00 đi Indochina Plaza & 22:55 về An Bình | `ride-hailing` / `trip_l3_01` | `CLUE-GRAP-04` | `false` |
| `node_l3_photo_video` | `record_clue` | Photos: Video văn phòng quay lúc 18:12 | `photos` / `video_office_ot` | `CLUE-PHOT-VIDEO-OFFICE` | `false` |
| `node_l3_browser_watch` | `record_clue` | Safali: So đồng hồ Thụy Sĩ với hàng fake 300k | `web-browser` / `hist_l3_01` | `CLUE-BROW-06` | `false` |

#### Edges (chỉ dây đúng)
| edgeId | beatId | sourceNodeId | targetNodeId | relationship | Nội dung nhìn thấy khớp nhau; chuẩn hóa cho phép | Ca đạt / ca không đạt | explanationRoastHint |
|---|---|---|---|---|---|---|---|
| `edge_l3_sg1_mask` | `l3_beat_001` | `node_l3_zola_oanh` | `node_l3_email_contract` | `bridges_identity` | Số `0909 888 999` của luồng Zola trùng SĐT Bên A trong hợp đồng | Đạt: mở khóa chat và nối với email. Không đạt: nối với email Hồng Emerald | Số lạ 0909 888 999 giấu tin nhắn tự xóa trên Zola chính là Phó TGĐ Trần Kiều Oanh (sinh 30/10/1983) trong Bên A hợp đồng HĐ-AP-2027-8386. |
| `edge_l3_sg1_mask_shopoo` | `l3_beat_001` | `node_l3_zola_oanh` | `node_l3_shopoo_gift` | `bridges_identity` | Số `0909 888 999` trùng SĐT nhận đơn `order_l3_01` | Đạt: nối luồng Zola với đơn quà. Không đạt: nối với `order_l3_02` (gửi vợ) | Số lạ 0909 888 999 trên Zola trùng khớp hoàn toàn với người nhận 'Chị Oanh' trên đơn quà 8/3 Shopoo gửi Indochina Plaza. |
| `edge_l3_sg1_mask_phone` | `l3_beat_001` | `node_l3_phone_unknown` | `node_l3_email_contract` | `bridges_identity` | Số trần trong nhật ký gọi trùng SĐT Bên A | Đạt: nối `call_l3_01` với email. Không đạt: nối cuộc gọi của Vợ | Số lạ 0909 888 999 không lưu danh bạ chính là Phó TGĐ Trần Kiều Oanh trong hợp đồng HĐ-AP-2027-8386. |
| `edge_l3_sg1_mask_phone_shopoo` | `l3_beat_001` | `node_l3_phone_unknown` | `node_l3_shopoo_gift` | `bridges_identity` | Số trần trong nhật ký gọi trùng SĐT nhận đơn quà | Đạt: nối `call_l3_01` với `order_l3_01`. Không đạt: nối với `order_l3_02` | Số lạ 0909 888 999 trên nhật ký cuộc gọi trùng khớp với SĐT nhận đơn quà 8/3 của Chị Oanh trên Shopoo. |
| `edge_l3_sg2_subaccount` | `l3_beat_002` | `node_l3_email_contract` | `node_l3_sub_account` | `bridges_identity` | STK `1903 8866 5522` của Bên B trong hợp đồng là Thẻ phụ; người chuyển là `TRAN KIEU OANH` | Đạt: nối email với `sub_account_02`. Không đạt: nối email với tài khoản chính | Hợp đồng HĐ-AP-2027-8386 ghi nhận phí bảo trì chỉ 3.000.000đ/tháng qua STK 1903 8866 5522, nhưng Thẻ phụ đúng STK 1903 8866 5522 lại nhận tới 42.000.000đ từ TRAN KIEU OANH. Hợp đồng chỉ là bình phong! |
| `edge_l3_sg3_gift` | `l3_beat_003` | `node_l3_photo_watch` | `node_l3_zola_oanh` | `bridges_identity` | Ảnh đồng hồ chụp lúc 16:25 khớp tin "Chiếc hồi chiều đeo hợp với em lắm" | Đạt: ghim ảnh trong Album Ẩn và luồng Zola số lạ. Không đạt: ghim ảnh ở tab Thư viện | Album Ẩn (PIN 3010) giữ ảnh mua chiếc đồng hồ Thụy Sĩ tem giá 18.500.000đ, còn bà Oanh khen "chiếc hồi chiều" đeo hợp với anh. |
| `edge_l3_sg4_alibi` | `l3_beat_004` | `node_l3_zola_wife_video` | `node_l3_grap_trip` | `contradicts_alibi` | 21:25 khai đang ở công ty, Grap đi Indochina Plaza 19:00 và về lúc 22:55 | Đạt: nối tin video với `trip_l3_01`. Không đạt: nối với chuyến 08:15 | Zola 21:25 gửi video khẳng định đang ngồi OT ở công ty, nhưng bản đồ Grap chứng minh 19:00 chồng đã rời 28 Duy Tân sang Indochina Plaza 241 Xuân Thủy và 22:55 mới đi thẳng về nhà. |
| `edge_l3_zola_phone` | `l3_beat_001` | `node_l3_zola_oanh` | `node_l3_phone_unknown` | `bridges_identity` | Cùng số `0909 888 999` ở Zola và Điện thoại | Đạt: nối hai thẻ số lạ. Một mình dây này không lộ tên | Chat tự xóa 24h ở tab Khác với số lạ 0909 888 999 trùng khớp lịch sử cuộc gọi Điện thoại. |
| `edge_l3_watch_subaccount` | `l3_beat_003` | `node_l3_photo_watch` | `node_l3_sub_account` | `bridges_identity` | Ảnh đồng hồ 18.500.000đ lúc 16:25 khớp giao dịch Thẻ phụ -18.500.000đ lúc 16:25 | Đạt: nối ảnh với `sub_account_02`. Không đạt: nối ảnh với giao dịch vest | Chiếc đồng hồ 18.500.000đ trong Album Ẩn khớp đúng giao dịch quẹt Thẻ phụ -18.500.000đ tại Đồng hồ Hải Triều lúc 16:25. |
| `edge_l3_watch_browser` | `l3_beat_003` | `node_l3_photo_watch` | `node_l3_browser_watch` | `contradicts_alibi` | Ảnh đồng hồ có hộp gỗ, thẻ bảo hành, tem giá; trang đã xem nói hàng fake 300k không có mấy thứ này | Đạt: nối ảnh với `hist_l3_01`. Không đạt: nối với `hist_l3_03` | Safali còn lịch sử so đồng hồ Thụy Sĩ với hàng fake 300k. |
| `edge_l3_shopoo_email` | `l3_beat_001` | `node_l3_shopoo_gift` | `node_l3_email_contract` | `bridges_identity` | Cùng số và địa chỉ Indochina Plaza | Đạt: nối đơn quà với email. Một mình dây này không chứng minh số lạ | Đơn quà 8/3 gửi Indochina Plaza 241 Xuân Thủy dùng đúng số 0909 888 999 và địa chỉ của bà Oanh trong hợp đồng. |
| `edge_l3_video_time` | `l3_beat_004` | `node_l3_zola_wife_video` | `node_l3_photo_video` | `contradicts_alibi` | Gửi lúc 21:25, video quay lúc 18:12 | Đạt: nối tin video với `video_office_ot`. Không đạt: nối với `photo_002` | Bị vợ ép quay video lúc 21:25 nhưng gửi lại clip gốc quay từ 18:12, lệch hơn 3 tiếng. |
| `edge_l3_grap_photo_video` | `l3_beat_004` | `node_l3_photo_video` | `node_l3_grap_trip` | `occurred_at` | Video quay 18:12 ở văn phòng, rời văn phòng 19:00 | Đạt: nối video với `trip_l3_01`. Một mình dây này không lộ lời nói dối | Video gốc quay lúc 18:12 tại văn phòng trước khi bắt Grap lúc 19:00 sang Indochina Plaza. |

#### Evidence
*Mỗi cụm backtick là một proof, các node nối bằng `+` (AND); nhiều cụm là OR.*

| evidenceId | beatId | strength | proofs | unmasksSuspectId | Kết luận được phép |
|---|---|---|---|---|---|
| `evidence_l3_identity` | `l3_beat_001` | `undeniable` | `node_l3_zola_oanh + node_l3_email_contract` `node_l3_zola_oanh + node_l3_shopoo_gift` `node_l3_phone_unknown + node_l3_email_contract` `node_l3_phone_unknown + node_l3_shopoo_gift` | `suspect_01` | Số lạ là Trần Kiều Oanh |
| `evidence_l3_sub_account` | `l3_beat_002` | `undeniable` | `node_l3_email_contract + node_l3_sub_account` | - | Hợp đồng là bình phong cho tiền chu cấp |
| `evidence_l3_watch_message` | `l3_beat_003` | `undeniable` | `node_l3_photo_watch + node_l3_zola_oanh` | - | Đồng hồ gắn với bà Oanh |
| `evidence_l3_watch_payment` | `l3_beat_003` | `deniable` | `node_l3_photo_watch + node_l3_sub_account` | - | Đồng hồ là hàng thật, trả bằng Thẻ phụ |
| `evidence_l3_watch_search` | `l3_beat_003` | `deniable` | `node_l3_photo_watch + node_l3_browser_watch` | - | Đồng hồ là hàng thật, không phải fake 300k |
| `evidence_l3_video_grap` | `l3_beat_004` | `undeniable` | `node_l3_zola_wife_video + node_l3_grap_trip` | - | Anh không ở công ty tối đó |
| `evidence_l3_video_time` | `l3_beat_004` | `deniable` | `node_l3_zola_wife_video + node_l3_photo_video` | - | Video không quay lúc gửi |

#### Ghép chứng cứ (`combinedEvidence`)
*Màn 3 không ghép. Ở câu 4, người chơi có thể bắc cầu: video 21:25 nối clip 18:12, rồi clip 18:12 nối chuyến Grap. Nhóm ba thẻ này chứa đủ `evidence_l3_video_grap` nên không chối được.*

| beatId | evidenceId 1 | evidenceId 2 |
|---|---|---|

### 5.3. Thử thách Mã khóa

| Challenge ID | Loại Đối tượng | ID Đối tượng / App | Loại Khóa | Đáp án / Mã PIN | App Chứa Manh mối | Câu hỏi Gợi ý |
|---|---|---|---|---|---|---|
| `lock_photos` | `album` | `album_hidden` | `numeric_pin` | `3010` | `email` | *"Nhập mã PIN 4 số mở Album Ẩn"* |
| `lock_zola_chat` | `chat` | `thread_l3_oanh` | `numeric_pin` | `3010` | `email` | *"Nhập mã PIN 4 số mở Trò chuyện ẩn"* |
| `lock_banking_sub` | `account` | `sub_account_02` | `numeric_pin` | `3010` | `email` | *"Nhập mã PIN 4 số mở Thẻ phụ Techcornbank"* |

---

## 6. Lộ trình Phá án & Bảng Điều tra Nối dây

- **Gợi ý PIN**: `note_l3_01` nhắc "BD chị" (4 số); hợp đồng `email_l3_01` ghi ngày sinh `30/10/1983`, nên PIN là `3010`.
- **Đường suy luận**: câu 1 nối số lạ với hợp đồng hoặc đơn quà; câu 2 nối hợp đồng với Thẻ phụ; câu 3 nối ảnh đồng hồ với tin 22:55; câu 4 nối video 21:25 với chuyến Grap.
- **Bảng nối dây**: theo [US-015](../../output/epic-03-wife-notebook-verdict-social-sharing/us-015-wife-split-section-investigation-notebook-suspect-evidence-linkage-hub.md#corkboard-canvas-layout--swimlane-architecture).

---

## 7. Bàn giao Kỹ thuật cho Lead Dev Agent

- **Đích**: `src/data/cases/husband_01/level_03/` gồm `meta.json` (mục 5.2), `contacts.json`, `confrontation.json` (mục 3.3 và 3.4) và `apps/*.json`.
- **Kiểm tra**: chạy `sync_clues.py verify-spec` và `validate` cho file này; kiểm tra ca đạt/không đạt ở bảng Edges.

## Thay đổi khi chuyển thành Màn 3

Câu chuyện này là Màn 3 (`case_03`, 3 lượt nghi ngờ), tiếp nối Màn 2. SSOT cho phần thay đổi: mục 7 và mục 9 (Màn 3) của [LEVEL_2_SCRIPT](../../../plans/LEVEL_2_SCRIPT.md). Dữ liệu thật: `src/data/cases/husband_01/level_03/`. Nếu bảng ở trên khác dữ liệu, dữ liệu đúng.

Chat ẩn Zola không hiện trong danh sách. Gõ mã PIN vào ô tìm kiếm Zola để mở (cùng cơ chế với Màn 2).
