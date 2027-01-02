---
husband: husband_01
level: 0
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Hồ sơ Đặc tả Cốt truyện - Màn 0 (Hướng dẫn): Tăng ca tối thứ Bảy

> **Thẩm quyền Tác giả**: Được thiết kế bởi `level-designer`. Là căn cứ cốt truyện pháp y (SSOT) cho Màn 0 (Tutorial) với 4 ứng dụng sẵn có (`internet-messaging`, `messages`, `phone`, `photos`), 0 khóa bảo mật và popup hướng dẫn từng bước. Dùng đồng bộ cùng [husband-profile.md](husband-profile.md), [level-00-storyboard.md](level-00-storyboard.md) và [level-00-phone-data.md](level-00-phone-data.md). Bàn giao cho `@frontend-game-developer` để hiện thực hóa `src/data/cases/husband_01/level_00/`.

---

## 1. Bối cảnh Vụ án & Liên kết Hồ sơ Gốc

### 1.1. Liên kết Hồ sơ Người Chồng & Người Vợ (SSOT)
- **Hồ sơ Người Chồng, Ảnh đại diện gốc, Mỏ neo Người Vợ & Nhân vật cố định**: Tái sử dụng từ [husband-profile.md](husband-profile.md) (không định nghĩa lặp lại tại đây).
- **Hành vi Khả nghi Kích hoạt Cơn Ghen Ở Màn 0**: 22:09 thứ Bảy 12/09/2026 (tiền truyện ngắn, trước Màn 1 hơn 1 tháng). Thịnh vừa về nhà sau khi báo vợ "ngồi công ty fix lỗi gấp", ra bếp uống nước và để điện thoại trên bàn. Màn hình sáng lên thông báo tin nhắn ngắn từ **"Tùng Sửa Xe"** nhắc chuyện áo khoác để quên.

### 1.2. Chất liệu Trào phúng & Bản chất Vụ việc
- **Nguồn cảm hứng**: Chiêu lưu tên người lạ thành thợ sửa xe ("Tùng Sửa Xe") với lời nhắn trung tính dễ gây lầm tưởng, kết hợp bài cớ kinh điển "ngồi công ty fix lỗi gấp" nhưng gửi vợ tấm ảnh laptop phản chiếu anh ôm một cô gái.
- **Bản chất Câu chuyện**: Tối thứ Bảy 12/09, Thịnh hẹn gặp Lê Ngọc Vy (24 tuổi, quản lý ca quán Góc Phố, 45 Nguyễn Khang) lúc 20:15. Anh lưu số Vy (`0933112244`) thành `"Tùng Sửa Xe"` và giữ lời thoại ngắn gọn như trao đổi với thợ sửa xe, nhưng quên xóa dòng ghi chú cũ `"Lê Ngọc Vy - 45 Nguyễn Khang"` trong thẻ danh bạ. Lúc 20:10, Thịnh nhắn nói dối vợ là đang ngồi công ty fix lỗi, nhưng chỉ 15 phút sau (20:25) anh lại chụp ảnh bàn 2 ly nước tại Góc Phố Coffee (45 Nguyễn Khang). Lúc 20:30, anh gửi "Vợ" ảnh laptop để làm bằng, mà mảng tối của màn hình phản chiếu anh ôm một cô gái.
- **Storyboard & Sơ đồ Dòng thời gian**: Xem chi tiết tại [level-00-storyboard.md](level-00-storyboard.md).

---

## 2. Danh sách Nghi phạm & Danh mục Đối tượng Nhìn thấy

*Nhân khẩu học chi tiết tại Mục 1 của [level-00-storyboard.md](level-00-storyboard.md).*

| Suspect ID | Tên Hiển thị | Thân phận Thật / Nghề nghiệp | App Phát hiện Đầu tiên | Vỏ bọc Danh bạ / Biệt danh | Vai trò |
|---|---|---|---|---|---|
| `suspect_01` | Tùng Sửa Xe (trên bảng) / Lê Ngọc Vy (tên thật) | Nữ, 24 tuổi, Quản lý ca quán Góc Phố | `messages` | `"Tùng Sửa Xe"` | **Kẻ chủ mưu (Culprit)** |
| `suspect_02` | Chị Hằng In Ấn | Nữ, 32 tuổi, Đối tác in thẻ nhân viên Technosoft | `phone` | `"Chị Hằng In Ấn"` | Bẫy nghi ngờ (Red Herring - Vô tội) |

> **Ràng buộc hiển thị**: Tên và ảnh của nghi phạm trong đối chất luôn lấy từ thẻ người của họ trên bảng (nhiều thẻ thì thẻ ghim sau cùng). Chứng minh được danh tính chỉ thêm dấu lột mặt nạ và manh mối, không đổi tên hay ảnh. Thẻ bằng chứng (đơn hàng, ảnh, SĐT, ngoại phạm) không đặt tên cho nghi phạm. Ảnh và tên thật của thủ phạm chỉ hiện trên màn thắng (mọi màn).

### 2.1. Danh mục Đối tượng Người chơi Nhìn thấy

| ID liên hệ / hội thoại | Loại (người / bí danh / nhóm / dịch vụ) | App | Tên nhìn thấy | Điều kiện vào bộ chọn nghi phạm / lý do loại trừ | Khóa gộp | Danh tính tác giả (không hiển thị) |
|---|---|---|---|---|---|---|
| `thread_l0_001` / `contact_l0_001` | bí danh | `messages`, `phone` | Tùng Sửa Xe | Vào bộ chọn (vỏ bọc tiểu tam) | `contact_l0_001` | `suspect_01` |
| `thread_l0_003` / `contact_l0_002` | người | `messages`, `phone` | Chị Hằng In Ấn | Vào bộ chọn (bẫy nghi ngờ vô tội) | `contact_l0_002` | `suspect_02` |
| `thread_005` / `contact_010` | người | `internet-messaging`, `phone` | Vợ | Mỏ neo người chơi, loại trừ | `contact_010` | `char_wife` |
| `thread_010` / `contact_001` | người | `internet-messaging`, `phone` | Mẹ | Bề trên, loại trừ | `contact_001` | `char_mom` |
| `thread_006` / `contact_006` | người | `internet-messaging`, `phone` | Tuấn Chó | Bạn thân, loại trừ | `contact_006` | `char_best_friend` |
| `thread_l2_nam` / `contact_004` | người | `internet-messaging`, `phone` | Nam Dev | Đồng nghiệp, loại trừ | `contact_004` | `char_boss` |
| `thread_018` / `contact_012` | dịch vụ | `messages`, `phone` | BQL CT2 An Bình | Dịch vụ tòa nhà, loại trừ | `contact_012` | Ban quản lý |

---

## 3. Sự thật, Lời Roasting & Thang Ngụy biện

### 3.1. Phân loại Kết luận Sự thật (Ground Truth)
- **Kết luận (`verdict`)**: `cheating`
- **Mã Tiểu tam (`culpritSuspectId`)**: `suspect_01`

### 3.2. Lời Roasting Kết thúc Vụ án
- **Chiến thắng Bắt ghen (`narrativeRoast`)**:
  > *"Tùng Sửa Xe nào mà tên là Lê Ngọc Vy ở 45 Nguyễn Khang, 20:25 còn ngồi Góc Phố uống nước trong khi anh bảo đang ngồi công ty fix lỗi? Lần sau sửa xe nhớ xóa luôn ghi chú danh bạ nhé!"*
- **Ghen nhầm Chị Hằng In Ấn (`overJealousRoast`)**:
  > *"Chị Hằng lớn hơn anh một tuổi, làm in thẻ nhân viên cho công ty. Em đọc lại tin nhắn xin file PDF đi, oan cho người ta quá!"*
- **Đối chất chưa đủ chứng cứ (Chế độ an toàn Màn 0 - Không thua màn)**:
  > *"Chứng cứ chưa đủ để anh ấy nhận tội. Hãy kiểm tra lại Sổ tay Điều tra và nối đủ 2 mối nối rồi thử lại nhé!"*

### 3.3. Lời chối khi đã có chứng cứ chối được (`deniedReplies`)

*Game dùng dòng đầu tiên có chứng cứ đã được chứng minh. Câu hỏi chấm bậc nên chồng `nervous` và không mất lượt. Quy tắc: `level-designer`, mục 3.3 quy tắc thiết kế.*

| beatId | evidenceId | wifeLine (khi chưa ghim đủ thẻ của proof chắc) | husbandLine |
|---|---|---|---|
| `beat_l0_02` | `evidence_l0_alibi_cafe` | *"Ảnh hai ly nước ở Góc Phố em thấy rồi. Công ty anh dọn ra đấy từ bao giờ?"* | *"Thì sao? Có cái ảnh cốc nước mà em làm như bắt được quả tang."* |

### 3.4. Kịch bản Đối chất Theo Nhịp (`confrontationScript`)

*Mỗi `beatId` là một câu hỏi. Cách game chấm: [US-016](../../output/epic-03-wife-notebook-verdict-social-sharing/us-016-anytime-confrontation-hub-dynamic-excuse-engine.md).*

Màn 0 không dùng `cardLabel`: thẻ câu hỏi in đúng lời vợ sẽ nói (`unverifiedWifeLine` khi chưa đủ thẻ, `unlinkedWifeLine` khi đủ thẻ chưa nối, `wifeLine` khi đã nối).

Thẻ cuối trong mỗi câu hỏi là lời xin đi tìm thêm bằng chứng. Lời của thẻ dùng chung mọi màn, nguồn: `src/shared/content/gatherMore.json`.

#### Câu hỏi chính (`isLead: true`)

| beatId | topic | choiceId / slot | unverifiedWifeLine | wifeLine | combinedWifeLine | onTrue | onFalse (thiếu thẻ) | unlinkedReply (đủ thẻ, chưa nối) |
|---|---|---|---|---|---|---|---|---|
| `beat_l0_01` | Tùng Sửa Xe là ai? | `choice_l0_03` / `up` | *"Tùng Sửa Xe là ai mà mười giờ đêm còn nhắn giữ áo khoác cho anh?"* | *"Tùng Sửa Xe sao lại tên là Lê Ngọc Vy, ở 45 Nguyễn Khang?"* | - | `nervous`: *"...À thì, Vy là chủ tiệm sửa xe. Anh lưu tên thợ cho dễ nhớ. Anh vẫn ở công ty mà."* | `smug`: *"Thợ sửa xe. Anh để quên áo ở đấy. Em ghen cả với người cầm cờ lê thì anh chịu."* | `nervous`: *"Anh sửa xe, nóng quá cởi áo để đấy. Người ta tốt bụng cất hộ, thế cũng là tội à?"* |
| `beat_l0_02` | Anh ở công ty đến 9 rưỡi thật không? | `choice_l0_05` / `up` | *"Anh nói thật đi, tối nay anh ngồi ở công ty hay ngồi chỗ khác?"* | *"Anh gửi ảnh bảo đang cày. Thế cô gái trong màn hình ôm anh cũng đang fix lỗi à?"* | - | `broken`: *"...Anh định chụp mỗi cái laptop thôi. Anh sai rồi, tối nay anh không ở công ty."* | `smug`: *"Công ty. Anh ngồi đến mỏi cả lưng. Em không tin thì anh buồn, mà anh buồn là anh đi ngủ."* | `nervous`: *"Ảnh màn hình làm việc chứ có gì đâu. Anh chụp cho em yên tâm, giờ lại thành có tội."* |

`unlinkedReply`: chưa thắng câu hỏi, nhưng bảng đã có đủ thẻ của một proof chắc (dây bất kỳ). Thiếu thẻ thì dùng `onFalse`.

#### Câu hỏi chấm bậc (`unlinkedWifeLine`, câu yếu `isWeak`)

*Khi đủ thẻ mà chưa nối, thẻ câu hỏi chính là `unlinkedWifeLine`. Mỗi câu hỏi có tối đa 3 thẻ. Màn 0 không bao giờ trừ lượt.*

| beatId | unlinkedWifeLine |
|---|---|
| `beat_l0_01` | *"Tin nhắn giữ áo khoác em đọc rồi, danh bạ 'anh Tùng' em cũng xem rồi. Sửa xe kiểu gì thế?"* |
| `beat_l0_02` | *"Anh bảo ngồi công ty. Cái ảnh laptop anh gửi, em phóng to xem rồi."* |

| beatId | choiceId / slot | wifeLine (câu yếu) | onFalse (`smug`) |
|---|---|---|---|
| `beat_l0_01` | `choice_l0_09` / `right` | *"Anh có mỗi cái xe máy, em chưa thấy hỏng bao giờ, thế sửa cái gì?"* | *"Anh sửa trước khi nó hỏng, cho em đỡ phải lo."* |
| `beat_l0_01` | `choice_l0_10` / `down` | *"Từ bao giờ anh biết tự đi sửa xe thế, hôm thủng lốp anh còn gọi em ra dắt hộ, đứng nhìn em đổ mồ hôi cơ mà?"* | *"Chính vì thế anh mới phải kiếm thợ ruột, để em đỡ phải dắt."* |
| `beat_l0_02` | `choice_l0_11` / `left` | *"Fix lỗi gì mà cả tối không nghe anh kêu câu nào, hay lỗi nó tự sửa rồi anh ngồi chơi?"* | *"Kêu chứ. Anh kêu trong lòng, sợ em nghe thấy lại xót."* |
| `beat_l0_02` | `choice_l0_12` / `right` | *"Tối thứ Bảy công ty anh còn ai làm cùng? Kể tên đây, em gọi hỏi thăm từng người một xem sao."* | *"Gọi đi. Giờ này họ ngủ hết rồi, mai anh bị đuổi thì em nuôi."* |

#### Lời thưởng (`bonusReply`)

Thắng `beat_l0_02` và bảng có thêm dây `edge_l0_address_cafe` thì hai lời này thay `wifeLine` và `onTrue`. Chữ trên thẻ câu hỏi giữ nguyên lời hỏi thường.

| choiceId | wifeLine | Phản ứng của chồng |
|---|---|---|
| `choice_l0_05` | *"Cô trong màn hình, cộng với quán đúng địa chỉ "thợ sửa xe". Trùng hợp ghê nhỉ?"* | `broken`: *"...Thôi, anh khai. Lỗi này hết fix được rồi."* |

#### Mở màn, bẫy nghi ngờ, nhầm người và kết thúc

| Bước | choiceId / slot | wifeLine | Phản ứng của chồng |
|---|---|---|---|
| `opening` | `choice_l0_01` / `left` | *"Anh bảo 9 rưỡi về, sao 10 giờ mới thấy mặt? Tối nay anh đi đâu?"* | `confident`: *"Anh đi làm chứ đi đâu. Lỗi nó sập đúng tối thứ Bảy, anh không sửa thì ai sửa cho?"* |
| `beat_l0_01` bẫy | `choice_l0_04` / `left` | *"Chị Hằng chiều nay vừa gọi vừa nhắn "Em ơi" là sao?"* | `smug`: *"Chị ấy in thẻ nhân viên, file bị lệch lề. Em ghen được cả với máy in thì anh chịu thật."* |
| nhầm người (`wrongSuspect`) | `choice_l0_08` / `up` | *"Anh giải thích em nghe, anh với người này là thế nào?"* | `smug`: *"Nhầm người rồi. Em hỏi hết danh bạ thì sáng mai mình hỏi đến bác tổ trưởng."* |
| `ending` | `choice_l0_06` / `left` (`forgive`) | *"Chặn số ngay, em đứng đây xem. Áo khoác cũng khỏi lấy."* | `broken`: *"Chặn, anh chặn ngay đây. Còn cái áo... coi như anh quyên góp."* |

Cáo buộc nhầm người thì mở màn chỉ có một thẻ: câu bẫy có `aboutSuspectId` là người bị cáo buộc, nếu không có thì thẻ `wrongSuspect`. Chọn thẻ đó là thất bại (`wrong_suspect`).

Thắng cả 2 câu là 3 sao. Thiếu chứng cứ thì chồng thoát, Màn 0 không tính thua. Sau `ending`, game hiện popup tổng kết và nút **Vào Màn 1**.

---

## 4. Cấu hình Ứng dụng & Mồi nhử Thông báo (Notification Hook)

### 4.1. Phân cấp Độ khó
- **Phân bậc Màn chơi**: Màn 0 (Tutorial / Hướng dẫn)
- **Số lượt nghi ngờ tối đa (`allowedStrikes`)**: Chế độ tập luyện an toàn (không thua màn khi đối chất sai; giữ nguyên toàn bộ thẻ và dây đã tạo)
- **Số app hoạt động (`activeAppIds` không bị khóa xám)**: Đúng **4 apps** (`internet-messaging`, `messages`, `phone`, `photos`). Toàn bộ 8 apps còn lại (`banking`, `ecommerce`, `ride-hailing`, `web-browser`, `personal-notes`, `email`, `professional-network`, `team-collaboration`) nằm trong `grayedOutAppIds`.
- **Số câu đố mã khóa (`lockChallenges`)**: `0` (`lockChallenges: []`)
- **Thời gian giải án mục tiêu**: 2-3 phút.

### 4.2. Bảng Phân bổ Trạng thái Ứng dụng

| App ID | Có clue / chỉ sinh hoạt | Event / Activity ID nguồn (từ Storyboard) | Màn / trường hiện có | Khoảng trống hợp đồng nếu có |
|---|---|---|---|---|
| `internet-messaging` | Có clue chính + sinh hoạt (chat Vợ, Mẹ, Tuấn Chó, Nam Dev) | `EVT-02`, `EVT-07`, `ACT-01..05` | `threads[]`, `messages[]`, ảnh `photoId` là thẻ riêng | Không |
| `messages` | Có clue chính + sinh hoạt | `EVT-01`, `EVT-02`, `EVT-04`, `EVT-06`, `ACT-01..06` | `threads[]`, `messages[]`, nhấn giữ bong bóng tin nhắn để ghim | Không |
| `phone` | Có clue chính + sinh hoạt | `EVT-03`, `ACT-06` | `contacts[]` (`displayName`, `primaryPhone`, `notesField`), `calls[]` | Không |
| `photos` | Có clue chính + sinh hoạt | `EVT-05`, `ACT-01`, `ACT-02`, `ACT-04`, `ACT-05` | `albums[]`, `photos[]` (`title`, `description`, `date`, `timestamp`, `exif.locationName`), nhấn giữ ảnh để ghim | Cần 1 asset ảnh bàn 2 ly nước (`photo_l0_001`) sau khi duyệt cốt truyện |

### 4.3. Thông số Thiết bị & Thông báo Mồi nhử (Zero-Spoiler Hook)
- **Đồng hồ Cốt truyện (`narrativeTime`)**: `22:15`
- **Thời lượng Pin (`batteryPercent`)**: `54%`
- **Nhà mạng (`carrierTag`)**: `5G`
- **Màu Chủ đề PWA (`pwaThemeColor`)**: `#0f172a`

**Thông báo Đẩy Khởi phát (Tuyệt đối không spoil):**
- **Toast ID**: `toast_001`
- **Ứng dụng Nguồn**: `messages`
- **Tiêu đề Người gửi**: `Tin nhắn • 22:10`
- **Nội dung Rút gọn**: `"Tùng Sửa Xe: Áo khoác anh để quên em cất rồi, mai rảnh em gửi lại nhé."`
- **Thời gian Trì hoãn**: `2 giây`

---

## 5. Đồ Thị Bằng Chứng & Ma Trận Dữ Liệu Pháp Y

### 5.1. Liên kết Sơ đồ Mermaid (Timeline & Clue-to-Suspect Graph)
- Xem tại Mục 3 và Mục 4 của [level-00-storyboard.md](level-00-storyboard.md).

### 5.2. Đồ thị và Chứng cứ (`knowledgeGraph` trong `meta.json`)
*Đồng bộ với `src/data/cases/husband_01/level_00/meta.json`, trường `knowledgeGraph`.*

#### Nodes
| nodeId | type | label | App nguồn / Record ID | clueId | isInitialDisguise |
|---|---|---|---|---|---|
| `node_suspect_01` | `suspect` | Lê Ngọc Vy (Quản lý ca quán Góc Phố) | - | - | `false` |
| `node_suspect_02` | `suspect` | Đỗ Thanh Hằng (Đối tác In Ấn) | - | - | `false` |
| `node_alias_tung` | `alias` | Tùng Sửa Xe | `messages` / `thread_l0_001` | `CLUE-ZOLA-01` | `true` |
| `node_bridge_phone_vy` | `bridge_id` | SĐT `0933112244` / Ghi chú `Lê Ngọc Vy - 45 Nguyễn Khang` | `phone` / `contact_l0_001` | `CLUE-PHONE-02` | `false` |
| `node_record_zola_tung` | `record_clue` | Tin nhắn "Tùng Sửa Xe" hẹn ngồi tầng 2 & nhắc áo khoác để quên | `messages` / `msg_l0_001_03`, `msg_l0_001_04` | `CLUE-ZOLA-01` | `false` |
| `node_record_phone_contact` | `record_clue` | Danh bạ "Tùng Sửa Xe" (`0933112244`) ghi chú "Lê Ngọc Vy - 45 Nguyễn Khang" & cuộc gọi 20:12 | `phone` / `contact_l0_001`, `call_l0_001` | `CLUE-PHONE-02` | `false` |
| `node_record_zola_alibi` | `record_clue` | Tin nhắn 20:10 gửi Vợ: "Anh đang ngồi công ty fix lỗi gấp" | `internet-messaging` / `msg_l0_002_05` | `CLUE-ZOLA-07` | `false` |
| `node_record_photo_cafe` | `record_clue` | Ảnh bàn 2 ly nước lúc 20:25 tại Góc Phố Coffee (45 Nguyễn Khang) | `photos` / `photo_l0_001` | `CLUE-PHOT-05` | `false` |
| `node_record_photo_laptop` | `record_clue` | Ảnh laptop gửi Vợ 20:30, màn hình phản chiếu anh ôm một cô gái | `internet-messaging` / `photo_l0_007` | `CLUE-PHOT-07` | `false` |
| `node_timeline_2010_2025` | `timeline_slot` | Khung giờ 20:10 - 20:25 tối 12/09 | - | - | `false` |

#### Edges (chỉ dây đúng)
| edgeId | beatId | sourceNodeId | targetNodeId | relationship | Nội dung nhìn thấy khớp nhau; chuẩn hóa cho phép | Ca đạt / ca không đạt | explanationRoastHint |
|---|---|---|---|---|---|---|---|
| `edge_l0_alias_identity` | `beat_l0_01` | `node_record_zola_tung` | `node_record_phone_contact` | `bridges_identity` | Tên hiển thị "Tùng Sửa Xe" và số `0933112244`; ghi chú danh bạ ghi "Lê Ngọc Vy - 45 Nguyễn Khang" (`msg_l0_001_03` hoặc `msg_l0_001_04` và `contact_l0_001`) | Đạt: ghim `msg_l0_001_04` và `contact_l0_001` rồi nối. Không đạt: nối với `contact_l0_002` hoặc chỉ ghim 1 thẻ | À... Vy là người quen gần công ty, anh lưu nhầm tên thôi! |
| `edge_l0_alibi_photo` | `beat_l0_02` | `node_record_zola_alibi` | `node_record_photo_cafe` | `contradicts_alibi` | 20:10 khai "ngồi công ty", ảnh 20:25 tại Góc Phố Coffee, 45 Nguyễn Khang (`msg_l0_002_05`, `photo_l0_001`) | Đạt: ghim đủ hai bản ghi rồi nối. Không đạt: nối `msg_l0_002_05` với `photo_l0_002` (ảnh chụp buổi sáng) | Anh xin lỗi vợ... tối nay anh không ngồi công ty mà ra 45 Nguyễn Khang gặp Vy. |
| `edge_l0_address_cafe` | `beat_l0_02` | `node_record_phone_contact` | `node_record_photo_cafe` | `occurred_at` | Địa chỉ 45 Nguyễn Khang trong ghi chú danh bạ trùng địa điểm chụp ảnh (`contact_l0_001`, `photo_l0_001`) | Đạt: nối hai thẻ. Một mình dây này chưa đủ chứng cứ | Địa chỉ 45 Nguyễn Khang trong ghi chú danh bạ trùng khớp quán Góc Phố Coffee. |
| `edge_l0_alibi_laptop` | `beat_l0_02` | `node_record_zola_alibi` | `node_record_photo_laptop` | `contradicts_alibi` | 20:10 khai "ngồi công ty", ảnh 20:30 anh tự gửi phản chiếu anh ôm một cô gái (`msg_l0_002_05`, `photo_l0_007`) | Đạt: ghim đủ hai bản ghi rồi nối | Anh bảo ngồi công ty, mà màn hình laptop lại soi ra anh ôm một cô gái. |

#### Evidence
*Mỗi cụm backtick là một proof, các node nối bằng `+` (AND); nhiều cụm là OR.*

| evidenceId | beatId | strength | proofs | unmasksSuspectId | Kết luận được phép |
|---|---|---|---|---|---|
| `evidence_l0_identity` | `beat_l0_01` | `undeniable` | `node_record_zola_tung + node_record_phone_contact` | `suspect_01` | "Tùng Sửa Xe" là Lê Ngọc Vy |
| `evidence_l0_alibi` | `beat_l0_02` | `undeniable` | `node_record_zola_alibi + node_record_photo_laptop` | - | Anh không ở công ty, anh đang ôm một cô gái |
| `evidence_l0_alibi_cafe` | `beat_l0_02` | `deniable` | `node_record_zola_alibi + node_record_photo_cafe` | - | Hai ly nước không chứng minh được ai ngồi cùng: anh chối được |

#### Ghép chứng cứ (`combinedEvidence`)

| beatId | evidenceId 1 | evidenceId 2 |
|---|---|---|

### 5.3. Thử thách Mã khóa & Câu đố
Màn 0 không sử dụng khóa bảo mật: `lockChallenges: []`.

---

## 6. Lộ trình Popup Hướng dẫn & Bảng Điều tra Nối dây

Màn 0 dạy cả Giác quan thứ 6 (`US-022`): sau mẹo vuốt xuống có thẻ mời bấm nút con mắt, lần này không mất lượt. Thứ tự gợi ý là `sixthSense` trong `meta.json`. Màn còn dẫn dắt bằng **9 bước Popup Hướng dẫn ngắn gọn** (chi tiết giao diện và AC tại [US-034](../../output/epic-04-detective-case-stories-level-content/us-034-level-0-tutorial.md) và [wireframe-level-0-tutorial-popup-guide.md](../../output/epic-04-detective-case-stories-level-content/wireframes/wireframe-level-0-tutorial-popup-guide.md)):

1. **Bước 1 (Mục tiêu)**: Giải thích mục tiêu của game (xem điện thoại, ghim, nối dây, đối chất).
2. **Bước 2 (Mở Tin nhắn)**: Mời mở Tin nhắn và đọc cuộc trò chuyện với "Tùng Sửa Xe".
3. **Bước 3 (Ghim manh mối đầu tiên)**: Nhấn giữ tin nhắn đáng nghi nhất rồi chạm **Ghim**.
4. **Bước 4 (Tra danh bạ)**: Về màn hình chính, mở Điện thoại, vào Danh bạ, chọn "Tùng Sửa Xe".
5. **Bước 5 (Ghim ghi chú bí mật)**: Nhấn giữ dòng Ghi chú trong thẻ liên hệ rồi chạm **Ghim**.
6. **Bước 6 (Mở Sổ tay)**: Chạm biểu tượng cuốn sổ ở mép phải màn hình.
7. **Bước 7 (Nối dây vạch mặt)**: Nối `msg_l0_001_04` với `contact_l0_001`.
8. **Bước 8 (Tự tìm lời nói dối)**: Đọc lại tin anh nhắn "Vợ", soi kỹ tấm ảnh anh gửi, ghim tin nhắn và ảnh rồi nối dây.
9. **Bước 9 (Bắt đầu Đối chất)**: Chạm nút **Đối chất** khi đã đủ bằng chứng.

Các thẻ phụ không đánh số:

- **Giác quan thứ 6**: Sau mẹo vuốt xuống, trước Bước 2. Đóng khi người chơi bấm nút con mắt.
- **Mẹo (Vuốt xuống)**: Hiện một lần ở màn hình chính, sau Bước 1. Chỉ mũi tên mở menu game. Không hiện nếu người chơi đã mở menu.
- **Gợi ý**: Hiện khi ghim manh mối không liên quan. Người chơi không được khen và không sang bước mới.
- **Luật đối chất**: Hiện khi mở màn xác nhận Đối chất. Màn 0 không tính thua.
- **Hoàn thành**: Tóm tắt luật Màn 1, có nút **Vào Màn 1 ngay** và **Chơi lại Màn 0**.

Nút **Xem lại gợi ý** mở lại thẻ của bước hiện tại, kể cả sau khi bấm Bỏ qua hoặc đối chất sớm thất bại.

---

## 7. Bàn giao Kỹ thuật cho Lead Dev Agent

### 7.1. File Cấu hình Đích
`src/data/cases/husband_01/level_00/` (cấu trúc chuẩn hóa giống `level_01/`: `meta.json`, `contacts.json`, `confrontation.json`, `apps/messages.json`, `apps/phone.json`, `apps/photos.json`).

### 7.2. Yêu cầu Cấu trúc Mock Data & Chuẩn Gói 3 File
- Tái sử dụng `husband-profile.md` và master data `src/data/cases/husband_01/master/` (bổ sung 2 nhân vật mới `suspect_01` Lê Ngọc Vy và `suspect_02` Đỗ Thanh Hằng vào phạm vi Màn 0).
- Gói hồ sơ Màn 0 gồm đúng 3 file: `level-00-storyboard.md`, `level-00.md`, `level-00-phone-data.md`.
- Dữ liệu trong `level-00-phone-data.md` giữ tỷ lệ >= 75% bản ghi sinh hoạt/giải oan và chuẩn xưng hô tiếng Việt theo độ tuổi.

### 7.3. Tiêu chí Nghiệm thu Pháp y
1. Chạy lệnh kiểm tra hồ sơ cốt truyện:
   ```bash
   python -B .agents/skills/level-designer/scripts/sync_clues.py verify-spec ".agent-artifacts/requirements/stories/husband-01/level-00.md"
   ```
2. Toàn bộ Clue IDs (`CLUE-ZOLA-01`, `CLUE-ZOLA-07`, `CLUE-PHONE-01`, `CLUE-PHONE-02`, `CLUE-PHOT-05`, `CLUE-PHOT-07`) tồn tại trong `clue-ideas-inventory.md`.
3. **Đọc duyệt ngữ nghĩa**: Đã đối chiếu trình tự 10/09 -> 12/09 22:15 (không có bản ghi sau 22:15), khử chi tiết lộ liễu trong tin nhắn `"Tùng Sửa Xe"` (chỉ nhắc ngồi tầng 2 và áo khoác để quên, không nhắc quán cà phê hay trà đào), kiểm tra chuẩn xưng hô tiếng Việt theo độ tuổi. Khoảng trống: ảnh `photo_l0_007` và dải mắt cắt cảnh còn là ảnh tạm (`src/data/placeholder-images.json`), chặn phát hành.
4. **Ca kiểm tra bàn giao cho Lead Dev**: Kiểm tra ca đạt/không đạt của các dây ở mục 5.2; kiểm tra 9 app ngoài phạm vi bị khóa xám; kiểm tra đối chất sai ở Màn 0 không gây thua màn.
