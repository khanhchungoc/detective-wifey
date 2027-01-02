---
husband: husband_01
level: 1
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Hồ sơ Đặc tả Cốt truyện - Màn 1: Điện thoại ngoài phòng tắm

**Trạng thái**: đã duyệt, đã có trong game. Còn thiếu bản thu cho các câu ở mục 3.4.

> **Thẩm quyền Tác giả**: Được thiết kế bởi `level-designer`. Là căn cứ cốt truyện pháp y (SSOT) chứa hợp đồng đối chất, bảng phân bổ ứng dụng, bảng Nodes, Edges và Evidence (`knowledgeGraph`) và tiêu chí nghiệm thu kỹ thuật. Dùng đồng bộ cùng [husband-profile.md](husband-profile.md), [level-01-storyboard.md](level-01-storyboard.md) và [level-01-phone-data.md](level-01-phone-data.md). Bàn giao cho `@frontend-game-developer` để hiện thực hóa gói cấu hình `src/data/cases/husband_01/level_01/`.

---

## 1. Bối cảnh Vụ án & Liên kết Hồ sơ Gốc

### 1.1. Liên kết Hồ sơ Người Chồng & Người Vợ (SSOT)
- **Hồ sơ Người Chồng, Ảnh đại diện gốc, Mỏ neo Người Vợ & Nhân vật cố định**: Tái sử dụng từ [husband-profile.md](husband-profile.md) (không định nghĩa lặp lại tại đây).
- **Hành vi Khả nghi Kích hoạt Cơn Ghen Ở Màn 1**: 23:45 thứ Năm 15/10/2026, Thịnh vào tắm. Lần đầu tiên anh để điện thoại ngoài phòng vì máy còn 8% pin phải cắm sạc. Màn hình khóa có hai thông báo chưa đọc: một từ "Anh Tuấn Thợ Điện" (22:58), một từ nhóm "Hội Poker Tối Thứ 6" (23:42). Thông báo không bao giờ trỏ vào "Khoa BE".

### 1.2. Chất liệu Trào phúng & Bản chất Vụ việc
- **Nguồn cảm hứng**: Meme "lưu số bồ là Anh Tuấn Thợ Điện" trên TikTok / *Tâm sự Eva*, chiêu "đặt hộ đồng nghiệp lấy mã Freeship Extra", hành vi thật của app nhắn tin: tên danh bạ đã lưu hiện thay tên thật trong nhóm chat.
- **Bản chất Câu chuyện**: Thịnh quen Thu Hương (25 tuổi, Marketing Executive, vào Technosoft 08/09) từ 15/09. Anh lưu số Hương thành đồng nghiệp nam "Khoa BE"; cách xưng `anh - em` của một đồng nghiệp trẻ giữ cho vỏ bọc tự nhiên. Ngày 12/10 Thịnh đặt váy lụa size S kèm thiệp "Tròn 1 tháng ♡ 15/09 - 15/10", để tên Hương làm người nhận nhằm có sẵn cớ "đặt hộ". Chiều D, Team Dev hủy họp sprint vì sếp Tuấn Anh bay Đà Nẵng. Thịnh không báo vợ, hẹn Hương ăn tối kỷ niệm 1 tháng tại Cơm Niêu Phố Cổ, rồi hai lần nói dối vợ là đang họp. Cùng chiều đó, vợ anh được lên team lead và đang đợi anh về để khoe.
- **Cú lừa thiết kế**: "Anh Tuấn Thợ Điện" là thợ điện thật ở quê, đang bí mật lắp bình nóng lạnh làm quà sinh nhật mẹ Thịnh (18/10). Người chơi bắt ghen theo meme sẽ bị trừ lượt và nhận roast.
- **Storyboard & Sơ đồ Dòng thời gian**: Xem [level-01-storyboard.md](level-01-storyboard.md).

---

## 2. Danh sách Nghi phạm & Danh mục Đối tượng Nhìn thấy

*Nhân khẩu học chi tiết tại Mục 1 của [level-01-storyboard.md](level-01-storyboard.md).*

| Suspect ID | Tên Hiển thị | Thân phận Thật / Nghề nghiệp | App Phát hiện Đầu tiên | Vỏ bọc Danh bạ / Biệt danh | Vai trò |
|---|---|---|---|---|---|
| `suspect_01` | Khoa BE (trước lột mặt nạ) / Nguyễn Thị Thu Hương (sau lột mặt nạ) | Nữ, 25 tuổi, Marketing Executive Technosoft | `internet-messaging` | "Khoa BE" | **Kẻ chủ mưu (Culprit)** |
| `suspect_02` | Anh Tuấn Thợ Điện | Nam, 41 tuổi, thợ điện nước ở quê | `internet-messaging` | "Anh Tuấn Thợ Điện" | Bẫy meme (Vô tội) |
| `suspect_03` | Bé Ngọc KTX | Nữ, 20 tuổi, em gái ruột | `internet-messaging` | "Bé Ngọc KTX" | Bẫy nghi ngờ (Vô tội) |
| `suspect_04` | Lan Anh Kế Toán | Nữ, 27 tuổi, kế toán kiêm thủ quỹ | `internet-messaging` | "Lan Anh Kế Toán" | Bẫy nghi ngờ (Vô tội) |
| `suspect_05` | Thảo PT California | Nữ, 24 tuổi, huấn luyện viên cá nhân | `internet-messaging` | "Thảo PT California" | Bẫy nghi ngờ (Vô tội) |
| `suspect_06` | Mai Lễ Tân | Nữ, 24 tuổi, lễ tân tòa Minh An | `internet-messaging` | "Mai Lễ Tân" | Bẫy nghi ngờ (Vô tội) |

> **Ràng buộc hiển thị**: `displayName` ban đầu của `suspect_01` trong bộ chọn là `"Khoa BE"`. Tên và ảnh của nghi phạm trong đối chất luôn lấy từ thẻ người của họ trên bảng (nhiều thẻ thì thẻ ghim sau cùng). Chứng minh được danh tính chỉ thêm dấu lột mặt nạ và manh mối, không đổi tên hay ảnh. Thẻ bằng chứng (đơn hàng, ảnh, SĐT, ngoại phạm) không đặt tên cho nghi phạm. Ảnh và tên thật của thủ phạm chỉ hiện trên màn thắng (mọi màn).

### 2.1. Danh mục Đối tượng Người chơi Nhìn thấy

| ID liên hệ / hội thoại | Loại (người / bí danh / nhóm / dịch vụ) | App | Tên nhìn thấy | Điều kiện vào bộ chọn nghi phạm / lý do loại trừ | Khóa gộp | Danh tính tác giả (không hiển thị) |
|---|---|---|---|---|---|---|
| `thread_003` / `contact_011` | bí danh | `internet-messaging`, `phone` | Khoa BE | Vào bộ chọn (vỏ bọc tiểu tam) | `contact_011` | `suspect_01` |
| `thread_012` (người gửi `contact_011`) | nhóm | `internet-messaging` | Technosoft - Toàn công ty (tin của Hương hiện là "Khoa BE") | Nhóm, không vào bộ chọn; người gửi gộp về `contact_011` | `contact_011` | `suspect_01` |
| `thread_004` / `contact_013` | người | `internet-messaging`, `phone` | Anh Tuấn Thợ Điện | Vào bộ chọn (bẫy meme) | `contact_013` | `suspect_02` |
| `thread_008` / `contact_003` | người | `internet-messaging`, `banking`, `phone`, `ecommerce` | Bé Ngọc KTX | Vào bộ chọn (bẫy nghi ngờ) | `contact_003` | `suspect_03` |
| `thread_007` / `contact_007` | người | `internet-messaging`, `banking`, `phone` | Lan Anh Kế Toán | Vào bộ chọn (bẫy nghi ngờ) | `contact_007` | `suspect_04` |
| `thread_009` / `contact_005` | người | `internet-messaging`, `phone`, `messages` | Thảo PT California | Vào bộ chọn (bẫy nghi ngờ) | `contact_005` | `suspect_05` |
| `thread_011` / `contact_009` | người | `internet-messaging`, `ecommerce`, `phone` | Mai Lễ Tân / người nhận "Đỗ Thị Mai" | Vào bộ chọn (bẫy nghi ngờ) | `contact_009` | `suspect_06` |
| `thread_005` / `contact_010` | người | `internet-messaging`, `phone` | Vợ | Mỏ neo, loại trừ | `contact_010` | `char_wife` |
| `thread_010` / `contact_001` | người | `internet-messaging`, `phone`, `ecommerce` | Mẹ / người nhận "Nguyễn Thị Hòa" | Bề trên, loại trừ | `contact_001` | `char_mom` |
| `thread_006` / `contact_006` | người | `internet-messaging`, `phone` | Tuấn Chó | Bạn thân, loại trừ | `contact_006` | `char_best_friend` |
| `thread_002` / `contact_004` | nhóm / người | `internet-messaging`, `phone` | Team Dev Technosoft / Nam Dev / Bách Chut | Đồng nghiệp, loại trừ | `contact_004` | `char_boss` |
| `thread_001` / `contact_012` | nhóm / dịch vụ | `internet-messaging`, `phone` | Cư dân tầng 12 / BQL CT2 An Bình | Dịch vụ tòa nhà, loại trừ | `contact_012` | Ban quản lý |
| `thread_015` | dịch vụ | `messages` | California Fitness | Dịch vụ, loại trừ | `thread_015` | Phòng gym |
| `shopchat_004`, `shopchat_002`, `shopchat_003` | người bán | `ecommerce` | Lụa Satin / Hoa Sáp Xinh / Điện Máy Nhà Mình | Người bán, loại trừ | theo shop | Người bán |

---

## 3. Sự thật, Lời Roasting & Thang Ngụy biện

### 3.1. Phân loại Kết luận Sự thật (Ground Truth)
- **Kết luận (`verdict`)**: `cheating`
- **Mã Tiểu tam (`culpritSuspectId`)**: `suspect_01`

### 3.2. Lời Roasting Kết thúc Vụ án
- **Chiến thắng Bắt ghen (`narrativeRoast`)**:
  > *"Khoa BE gì mà mặc váy size S, hẹn khao đúng hôm tròn một tháng, lại đúng hôm sếp hủy họp! Anh fix bug hay fix luôn lời khai?"*
- **Ghen nhầm Anh Tuấn Thợ Điện (`overJealousRoast` mặc định)**:
  > *"Bà ấy là mẹ anh! Bình nóng lạnh là quà sinh nhật mẹ. Em xem TikTok thợ điện nhiều quá nên ghen luôn với mẹ chồng à?"*
- **Ghen nhầm Bé Ngọc**:
  > *"Em gái anh trượt môn Vĩ mô nhờ anh giấu mẹ. Em định bắt ghen hay đi méc mẹ?"*
- **Ghen nhầm Lan Anh**:
  > *"Lan Anh thu quỹ sinh nhật sếp, cả nhóm mỗi người một trăm. Em đọc thêm hai dòng là giải oan được rồi."*
- **Ghen nhầm Thảo PT**:
  > *"Người ta đợi anh tập trị liệu cột sống rồi còn trừ buổi của anh. Em bắt được lưng đau, chưa bắt được người tình."*
- **Ghen nhầm Mai Lễ Tân**:
  > *"Hoa sinh nhật sếp Tuấn Anh, Lan Anh dặn để tên Mai nhận cho kín. Sảnh lễ tân đâu phải danh sách người tình."*
- **Bị Giật Lại Máy (hết 5 lượt nghi ngờ)**:
  > *"Thịnh bước ra từ phòng tắm, giật lại máy: 'Em soi máy anh hay kiểm kê cả công ty đấy? Mai anh còn đi làm!'"*

### 3.3. Lời chối khi đã có chứng cứ chối được (`deniedReplies`)

*Câu hỏi chấm bậc (mục 3.4): mood `nervous`, không mất lượt. Màn khác: mood `smug`, mất 1 lượt (Màn 0 không trừ). Game dùng dòng đầu tiên có chứng cứ đã được chứng minh. Quy tắc: `level-designer`, mục 3.3 quy tắc thiết kế.*

| beatId | evidenceId | wifeLine (khi chưa ghim chứng cứ không chối được) | husbandLine |
|---|---|---|---|
| `beat_003` | `evidence_meeting_cancelled` | *"Họp dời sang thứ Hai rồi, em đọc được. Thế 18 giờ 55 anh họp với ai?"* | *"Thì... lịch dời nhưng anh với Nam vẫn ngồi lại làm tiếp mà!"* |

### 3.4. Kịch bản Đối chất Theo Nhịp (`confrontationScript`)

*Mỗi `beatId` là một câu hỏi. Cách game chấm: [US-016](../../output/epic-03-wife-notebook-verdict-social-sharing/us-016-anytime-confrontation-hub-dynamic-excuse-engine.md). Vợ chuyển xưng hô từ `em` sang `tôi` khi đối chất.*

Thẻ câu hỏi in đúng câu vợ sẽ nói ở trạng thái bảng hiện tại (không dùng `cardLabel`).

#### Câu hỏi chính (`isLead: true`)

| beatId | topic | choiceId / slot | unverifiedWifeLine | wifeLine | combinedWifeLine | onTrue | onFalse |
|---|---|---|---|---|---|---|---|
| `beat_001` | Khoa BE là ai? | `choice_003` / `up` | *"Khoa BE là ai mà nhắn tin suốt, 11 rưỡi đêm anh còn gọi điện?"* | *"'Khoa BE' thật ra là Nguyễn Thị Thu Hương, đúng không?"* | - | `nervous`: *"Thì... là Hương bên Marketing. Anh lưu tên vậy vì sợ em hiểu lầm thôi, chỉ là đồng nghiệp!"* | `smug`: *"Khoa là dev backend, nhắn việc với anh suốt. Em ghen cả với đàn ông à?"* |
| `beat_002` | Chỉ là đồng nghiệp thôi à? | `choice_006` / `up` | *"Đồng nghiệp bình thường mà phải đổi cả tên. Công ty anh làm tình báo à?"* | *"Thiệp anh ghi 15/09 - 15/10 kèm trái tim. Cô ta nhắn 'Ngày 15 này tròn 1 tháng rồi đó'. Đồng nghiệp nào kỷ niệm tròn một tháng?"* | - | `nervous`: *"Thì... tròn một tháng làm chung dự án! Trái tim là anh gõ nhầm. Tối nay anh còn bận họp mà!"* | `smug`: *"Anh sợ em ghen nên mới đổi. Em xem, em ghen thật đấy thôi!"* |
| `beat_003` | Tối nay anh thật sự ở đâu? | `choice_009` / `up` | *"Anh bảo tối nay họp sprint tới khuya với sếp Tuấn Anh. Có thật là anh ở công ty cả tối không?"* | *"Họp sprint tới tối mịt? Thế 640 nghìn ở Cơm Niêu Phố Cổ là ai quẹt? Công ty anh họp trong niêu cơm à?"* | - | `broken`: *"Anh... không có họp nào cả. Anh đi ăn với Hương. Mới một tháng thôi... Anh sai rồi."* | `smug`: *"Anh họp suốt ở công ty, có đi ăn ở đâu đâu!"* |

#### Câu hỏi chấm bậc (`unlinkedWifeLine`, câu yếu `isWeak`)

*`unlinkedWifeLine` nêu manh mối vợ tìm ra nhưng chưa nối được. `unlinkedReply` có mood `nervous`, không mất lượt. Câu yếu chọn là mất 1 lượt, chồng `smug`.*

| beatId | unlinkedWifeLine (`wife`) | unlinkedReply (`nervous`) |
|---|---|---|
| `beat_001` | *"Khoa BE, rồi lại cả Hương... Hai cái tên này em thấy quen nhau quá đấy."* | *"Một cậu backend, một cô Marketing, đều người công ty anh. Em ghép hai người ấy làm gì?"* |
| `beat_002` | *"Cái thiệp có trái tim em thấy rồi, tin nhắn của cô ta em cũng đọc rồi. Đồng nghiệp kiểu gì thế?"* | *"Thiệp cả phòng viết chung, vẽ thêm tim cho vui. Cô ấy nhắn ai chả thân mật thế."* |
| `beat_003` | *"Cơm Niêu Phố Cổ, 640 nghìn, em thấy rồi. Công ty anh dọn phòng họp vào niêu cơm từ bao giờ?"* | *"Họp tới khuya thì phải gọi cơm về ăn chứ. Chẳng lẽ vợ bắt chồng nhịn đói mà họp?"* |

| beatId | choiceId / slot | wifeLine (câu yếu) | onFalse (`smug`) |
|---|---|---|---|
| `beat_001` | `choice_013` / `left` | *"Khoa BE là cậu nào? Đám cưới mình em đếm đủ bạn anh rồi, sao không thấy cậu này đi phong bì?"* | *"Người ta mới vào công ty. Em muốn thì anh bảo cậu ấy mừng bù."* |
| `beat_001` | `choice_014` / `down` | *"Danh bạ anh ai cũng 'anh', 'chị' đàng hoàng, riêng cậu Khoa này cộc lốc mỗi chữ BE. Cậu ấy không có họ à?"* | *"Có chứ. Họ Back, đệm End. Em tra sổ hộ khẩu không ra đâu."* |
| `beat_002` | `choice_015` / `down` | *"Cô ấy bên Marketing, anh bên IT, sáng không chung bàn, trưa không chung việc, thế lấy đâu ra chuyện mà nói?"* | *"Chung cái thang máy, chung cái máy lọc nước. Em định cấm anh uống nước à?"* |
| `beat_002` | `choice_016` / `left` | *"Đồng nghiệp thân thế, sao chưa thấy anh rủ về nhà ăn cơm bao giờ?"* | *"Rủ về cho em hỏi cung à? Người ta còn phải đi làm, đâu rảnh làm nhân chứng."* |
| `beat_003` | `choice_017` / `left` | *"Họp về mà còn thơm hơn lúc đi, công ty anh có tiệm gội à?"* | *"Công ty đầu tư phúc lợi. Anh thơm lên là nhờ KPI đấy."* |
| `beat_003` | `choice_018` / `right` | *"Họp với sếp mà mặt tươi như đi ăn cưới. Công ty anh đổi sếp à?"* | *"Than sếp to quá thì lấy gì nuôi em? Để anh than nhỏ trong lòng."* |

#### Mở màn, bẫy nghi ngờ và kết thúc

| Bước | choiceId / slot | wifeLine | Phản ứng của chồng |
|---|---|---|---|
| `opening` | `choice_001` / `left` | *"{{husband.shortName}}, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?"* | `confident`: *"Lừa dối gì đâu vợ? Nay anh họp sprint tới tối mịt mới về. Em lại xem clip bắt ghen trên TikTok rồi đúng không?"* |
| `beat_001` bẫy | `choice_004` / `left` | *"Thợ điện nào nửa đêm dặn \"không để bà ấy biết\"?"* | `smug`: *"Bà ấy là mẹ anh! Bình nóng lạnh là quà sinh nhật mẹ. Em xem TikTok thợ điện nhiều quá nên ghen luôn với mẹ chồng à?"* |
| `beat_001` bẫy | `choice_005` / `right` | *"Gớm, có người đợi anh tối nay cơ đấy. Thảo PT là ai?"* | `smug`: *"Người ta đợi anh tập trị liệu cột sống rồi còn trừ buổi của anh. Em bắt được lưng đau, chưa bắt được người tình."* |
| `beat_002` bẫy | `choice_007` / `left` | *"Đỗ Thị Mai được hẳn lẵng hoa. Em thì được mỗi mớ rau anh mua hộ, thế Mai là ai?"* | `smug`: *"Hoa sinh nhật sếp Tuấn Anh, Lan Anh dặn để tên Mai nhận cho kín. Sảnh lễ tân đâu phải danh sách người tình."* |
| `beat_002` bẫy | `choice_008` / `right` | *"Bé Ngọc dặn anh \"đừng kể gì\" là chuyện gì?"* | `smug`: *"Em gái anh trượt môn Vĩ mô nhờ anh giấu mẹ. Em định bắt ghen hay đi méc mẹ?"* |
| `beat_003` bẫy | `choice_010` / `down` | *"8 rưỡi tối anh chuyển tiền cho Lan Anh làm gì?"* | `smug`: *"Lan Anh thu quỹ sinh nhật sếp, cả nhóm mỗi người một trăm. Em đọc thêm hai dòng là giải oan được rồi."* |
| `ending` | `choice_012` / `right` (`forgive`) | *"Hôm nay tôi lên team lead, đang vui, nên anh còn đúng một lần. Một. Chặn 'Khoa BE' ngay trước mặt tôi."* | `broken`: *"Anh chặn... anh chặn ngay. Anh thề, không có lần sau đâu em."* |
| `epilogue` | - | - | Thông báo ngân hàng: `+1.000 đ` từ `NGUYEN THI THU HUONG`, lời nhắn *"Anh chan so em that a?"* |

Phải thắng cả 3 câu, thiếu một câu thì không thắng. Sao theo số mạng đã mất trong màn (kể cả nhập sai PIN): 0 mạng là 3 sao, 1 mạng là 2 sao, từ 2 mạng là 1 sao. Sau `ending`: dấu `BẮT QUẢ TANG NGOẠI TÌNH`, Roast Card.

#### Lời thoại mới cần thu âm (28)
- `choice_003`: `wife`, `husband_true`.
- `choice_006`: `wife`, `wife_unverified`, `husband_true`, `husband_false`.
- `choice_009`: `wife`, `husband_false`, `husband_denied_evidence_meeting_cancelled`.
- `choice_003`, `choice_006`, `choice_009`: `wife_unlinked`, `husband_unlinked`.
- `choice_009`: `wife_denied_evidence_meeting_cancelled`.
- `choice_013` đến `choice_018`: `wife`, `husband_false`.

---

## 4. Cấu hình Ứng dụng & Mồi nhử Thông báo (Notification Hook)

### 4.1. Phân cấp Độ khó
- **Phân bậc Màn chơi**: Màn 1 (Khởi động, nhỉnh độ khó so với bản trước)
- **Số lượt nghi ngờ tối đa (`allowedStrikes`)**: 5
- **Số app có manh mối kết tội**: 5 (`internet-messaging`, `ecommerce`, `banking`, `phone`, `web-browser`); `messages` chỉ chứa bằng chứng giải oan. `ride-hailing` (Grap) chưa hoàn thiện nên bị khóa xám ở Màn 1. Cạnh họp bị hủy có 2 đường tới: nhóm Team Dev và tin sếp Tuấn Anh "đang ở Đà Nẵng" trong nhóm poker.
- **Số câu đố mã khóa (`lockChallenges`)**: 0
- **Độ khó tăng thêm (theo yêu cầu duyệt)**: mồi meme thợ điện ở thông báo đầu; 5 bẫy nghi ngờ, mỗi bẫy có một khoảnh khắc trông có tội và đều nằm trong ngày D; 3 câu hỏi, mỗi câu cần một chứng cứ; nội dung chuyển khoản chung chung ("CK", "Coc"), phải đọc chat để giải oan.
- **Thời gian giải án mục tiêu**: 5-7 phút.

### 4.2. Bảng Phân bổ Trạng thái Ứng dụng

| App ID | Có clue / chỉ sinh hoạt | Event / Activity ID nguồn (từ Storyboard) | Màn / trường hiện có | Khoảng trống hợp đồng nếu có |
|---|---|---|---|---|
| `internet-messaging` | Manh mối + Sinh hoạt + Giải oan | `ACT-00`, `EVT-01`, `EVT-03`..`EVT-07`, `EVT-09`, `EVT-11`, `EVT-12`, `EVT-14`, `ACT-02`, `ACT-03`, `ACT-05`..`ACT-07`, `ACT-09`..`ACT-11`, `ACT-13`, `ACT-15`..`ACT-17` | Luồng 1-1, nhóm (US-030), tin ghim, bản xem trước luồng | Cần xác nhận: (1) tin ghim trong nhóm; (2) tên người gửi trong nhóm lấy theo tên danh bạ `contact_011`; (3) ghim được một tin trong nhóm lên Bảng Điều tra |
| `ecommerce` | Manh mối + Giải oan | `EVT-02`, `ACT-04`, `ACT-08` | Đơn hàng có tên/SĐT/địa chỉ người nhận, chat người bán | Không |
| `banking` | Manh mối + Giải oan | `ACT-01`, `ACT-10`, `ACT-15`, `ACT-16`, `EVT-10` | Giao dịch có tên đối tác và nội dung | Không |
| `phone` | Manh mối phụ (cầu nối SĐT) | `EVT-08`, `EVT-13` | Nhật ký cuộc gọi, danh bạ có SĐT đầy đủ | Không |
| `messages` | Giải oan | `ACT-14` | SMS dịch vụ | Không |
| `web-browser` | Manh mối phụ (lệch size) + Sinh hoạt | `ACT-04b` | `hist_026` bảng size váy lụa | Không |
| `ride-hailing` | Khóa xám (app chưa hoàn thiện) | - | - | - |
| `photos`, `personal-notes`, `email`, `professional-network`, `team-collaboration` | Chỉ sinh hoạt | - | Sinh hoạt theo [level-01-phone-data.md](level-01-phone-data.md) | Bỏ manh mối ảnh cơm niêu của bản cũ; không còn phụ thuộc ghim ảnh |

**Điện thoại nối tiếp Màn 0:** Màn 1 giữ toàn bộ nội dung Màn 0 (xem [level-00-phone-data.md](level-00-phone-data.md)): tin nhắn nối vào chat cùng liên hệ (mỗi người một app: Vợ, Mẹ, Tuấn Chó, Anh Tuấn Thợ Điện, Khoa BE, Nam Dev ở Zola), cuộc gọi, danh bạ và ảnh 10/09 - 12/09. App `photos` mở. Vì vợ đã bắt được ở Màn 0, liên hệ "Tùng Sửa Xe" (`contact_l0_001`) đổi thành "Vy Góc Phố - Đừng Nghe" (chồng đổi tên để khỏi nghe máy), khai báo trong `changes.json`. Nội dung cũ tính là đã đọc và không tính cho câu hỏi Màn 1.

### 4.3. Thông số Thiết bị & Thông báo Mồi nhử (Zero-Spoiler Hook)
- **Đồng hồ Cốt truyện (`narrativeTime`)**: `23:45` (ngày hư cấu 15/10/2026)
- **Thời lượng Pin (`batteryPercent`)**: `8%` (đang sạc; lý do máy nằm ngoài phòng tắm)
- **Nhà mạng (`carrierTag`)**: `5G`
- **Màu Chủ đề PWA (`pwaThemeColor`)**: `#0f172a`

**Thông báo Đẩy Khởi phát (không spoil, hai thông báo xếp chồng trên màn hình khóa):**
- **Toast ID**: `toast_001`
  - **Ứng dụng Nguồn**: `internet-messaging`
  - **Tiêu đề Người gửi**: `Tin nhắn • 22:58`
  - **Nội dung Rút gọn**: `"Anh Tuấn Thợ Điện: Sáng mai anh vào lắp sớm. Em yên tâm, không để bà ấy biết đâu."`
  - **Thời gian Trì hoãn**: 3 giây
- **Toast ID**: `toast_002`
  - **Ứng dụng Nguồn**: `internet-messaging`
  - **Tiêu đề Người gửi**: `Tin nhắn • 23:42`
  - **Nội dung Rút gọn**: `"Hội Poker Tối Thứ 6: A9: {{husband.shortName}} còn nợ anh 2 phỉnh tuần trước đấy nhé, đừng có lặn 😏"` (mồi tò mò về tiền và "lặn", vô hại khi đọc nhóm)
  - **Thời gian Trì hoãn**: 5 giây
- **Lời giới thiệu màn (`storySnippet`, đề xuất cho dev)**: *"Độ khó: Dễ (5 lượt nghi ngờ • 0 khóa PIN). Anh đi tắm, lần đầu tiên để điện thoại ở ngoài."*

---

## 5. Đồ Thị Bằng Chứng & Ma Trận Dữ Liệu Pháp Y

### 5.1. Liên kết Sơ đồ Mermaid (Timeline & Clue-to-Suspect Graph)
- Xem Mục 3 và Mục 4 của [level-01-storyboard.md](level-01-storyboard.md).

### 5.2. Đồ thị và Chứng cứ (`knowledgeGraph` trong `meta.json`)
*Đồng bộ với `src/data/cases/husband_01/level_01/meta.json`, trường `knowledgeGraph`.*

#### Nodes
| nodeId | type | label | App nguồn / Record ID | clueId | isInitialDisguise |
|---|---|---|---|---|---|
| `node_suspect_01` | `suspect` | Nguyễn Thị Thu Hương · Marketing | - | - | `false` |
| `node_alias_01` | `alias` | Khoa BE | `internet-messaging` / `thread_003` | `CLUE-ZOLA-01` | `true` |
| `node_alias_01_group` | `alias` | Khoa BE (nhóm toàn công ty) | `internet-messaging` / `msg_012_0004` | `CLUE-ZOLA-08` | `true` |
| `node_bridge_phone` | `bridge_id` | SĐT: 0988886677 | `phone` / `contact_011` | - | `false` |
| `node_bridge_name` | `bridge_id` | Nguyễn Thị Thu Hương - Marketing Executive | `internet-messaging` / `msg_012_0001` | `CLUE-ZOLA-08` | `false` |
| `node_record_hr_thanks` | `record_clue` | HR trả lời Khoa BE: "Cảm ơn Hương nha" | `internet-messaging` / `msg_012_0005` | `CLUE-ZOLA-08` | `false` |
| `node_record_ecommerce_order` | `record_clue` | Váy lụa be size S gửi Nguyễn Thị Thu Hương | `ecommerce` / `order_005` | `CLUE-POSH-05` | `false` |
| `node_record_gift_card` | `record_clue` | Thiệp trong hộp váy: "Tròn 1 tháng ♡ 15/09 - 15/10" | `ecommerce` / `chat:shopchat_004:message:shopmsg_004_0009` | `CLUE-POSH-05` | `false` |
| `node_record_one_month` | `record_clue` | Khoa BE 14/10 21:12: "Ngày 15 này tròn 1 tháng rồi đó a" | `internet-messaging` / `msg_003_0008` | `CLUE-ZOLA-01` | `false` |
| `node_record_booking` | `record_clue` | Khoa BE: "vẫn cơm niêu như hôm trước" | `internet-messaging` / `msg_003_0014` | `CLUE-ZOLA-01` | `false` |
| `node_record_dev_cancel` | `record_clue` | Team Dev 17:30: họp dời sang T2 | `internet-messaging` / `msg_002_0012` | `CLUE-ZOLA-09` | `false` |
| `node_record_wife_1855` | `record_clue` | Báo vợ 18:55: "họp sprint với cả team" | `internet-messaging` / `msg_005_0079` | `CLUE-ZOLA-09` | `false` |
| `node_record_wife_alibi` | `record_clue` | Báo vợ 20:46: "sếp Tuấn Anh đang chốt nốt" | `internet-messaging` / `msg_005_0082` | `CLUE-ZOLA-09` | `false` |
| `node_record_bank_receipt` | `record_clue` | COM NIEU PHO CO -640.000đ (20:48) | `banking` / `tx_003` | `CLUE-BANK-07` | `false` |
| `node_record_phone_call` | `record_clue` | Gọi Khoa BE 23:20 (96s) | `phone` / `call_001` | `CLUE-PHONE-01` | `false` |

#### Edges (chỉ dây đúng)
| edgeId | beatId | sourceNodeId | targetNodeId | relationship | Nội dung nhìn thấy khớp nhau; chuẩn hóa cho phép | Ca đạt / ca không đạt | explanationRoastHint |
|---|---|---|---|---|---|---|---|
| `edge_alias_phone` | `beat_001` | `node_alias_01` | `node_bridge_phone` | `bridges_identity` | Danh bạ "Khoa BE" có SĐT `0988886677`; bỏ khoảng trắng, `+84` = `0` (`thread_003` / `contact_011`) | Đạt: ghim thẻ liên hệ có số. Không đạt: chỉ ghim tên luồng không có số | Danh bạ "Khoa BE" có số 0988886677. |
| `edge_call_phone` | `beat_001` | `node_record_phone_call` | `node_bridge_phone` | `bridges_identity` | Cuộc gọi hiển thị số đầy đủ `0988886677` (`call_001` / `contact_011`) | Đạt: số khớp. Không đạt: ghim `call_013` (số `0912345801`) | Cuộc gọi đêm tới cùng số 0988886677. |
| `edge_alias_group` | `beat_001` | `node_alias_01` | `node_alias_01_group` | `bridges_identity` | Cùng tên danh bạ "Khoa BE" và cùng `contact_011` (`thread_003` / `msg_012_0004`) | Đạt: ghim tin "Team MKT nhờ cả nhà share..." Không đạt: ghim tin của Nam Dev | "Khoa BE" có mặt trong nhóm toàn công ty. |
| `edge_order_phone` | `beat_001` | `node_record_ecommerce_order` | `node_bridge_phone` | `bridges_identity` | SĐT người nhận đơn váy `0988886677` = SĐT "Khoa BE" (lột mặt nạ) (`order_005` / `contact_011`) | Đạt: số khớp đủ 10 chữ số. Không đạt: ghim `order_003` (số Mai) hoặc `order_004` (số mẹ) | - |
| `edge_order_name` | `beat_001` | `node_record_ecommerce_order` | `node_bridge_name` | `bridges_identity` | Tên người nhận `Nguyễn Thị Thu Hương` khớp tên trong tin ghim HR (có dấu, so khớp không phân biệt hoa thường) (`order_005` / `msg_012_0001`) | Đạt: tên khớp. Không đạt: ghim `order_003` (Đỗ Thị Mai) hoặc `order_006` (Nguyễn Bảo Ngọc) | - |
| `edge_alias_name` | `beat_001` | `node_alias_01` | `node_bridge_name` | `bridges_identity` | Tin ghim ghi Nguyễn Thị Thu Hương - Marketing (`msg_012_0001`) | Đạt: nối chat "Khoa BE" với thẻ nhóm công ty. Một mình tin chào mừng chưa đủ chứng cứ | - |
| `edge_alias_thanks` | `beat_001` | `node_alias_01` | `node_record_hr_thanks` | `bridges_identity` | HR trả lời tin của "Khoa BE": "Cảm ơn Hương nha" (`msg_012_0005`) | Đạt: nối chat "Khoa BE" với thẻ nhóm công ty có tin này. Một mình tin này chưa cho biết họ tên đầy đủ | - |
| `edge_one_month` | `beat_002` | `node_record_gift_card` | `node_record_one_month` | `occurred_at` | Mốc 15/10 thứ Năm là tròn 1 tháng từ 15/09 (`shopmsg_004_0009`, `msg_003_0008`) | Đạt: ghim thiệp và tin 14/10. Không đạt: ghim tin đặt bàn `msg_003_0014` | - |
| `edge_alibi_contradiction` | `beat_003` | `node_record_wife_alibi` | `node_record_bank_receipt` | `contradicts_alibi` | Cùng ngày 15/10: 20:46 khai đang họp, 20:48 quẹt thẻ tại quán ăn (`msg_005_0082` / `tx_003`) | Đạt: đúng cặp tin 20:46 và `tx_003`. Không đạt: ghép `msg_005_0082` với `tx_005` (20:10) hoặc `tx_004` (20:30) vì chuyển khoản online không chứng minh vị trí | Anh... không có họp nào cả. Anh đi ăn với Hương. Mới một tháng thôi... Anh sai rồi. |
| `edge_alibi_1855_receipt` | `beat_003` | `node_record_wife_1855` | `node_record_bank_receipt` | `contradicts_alibi` | 18:55 khai "họp sprint với cả team, chắc 9h", 20:48 quẹt thẻ tại quán ăn (`msg_005_0079` / `tx_003`) | Đạt: đúng cặp tin 18:55 và `tx_003`. Không đạt: ghép với chuyển khoản online `tx_004`, `tx_005` | - |
| `edge_meeting_cancelled` | `beat_003` | `node_record_dev_cancel` | `node_record_wife_1855` | `contradicts_alibi` | Họp dời sang thứ Hai lúc 17:30 (Thịnh đã trả lời "Ok ông 👍"), 18:55 vẫn khai họp (`msg_002_0012` / `msg_005_0079`) | Đạt: ghim đủ hai tin. Không đạt: ghim tin 09:05 về bản fix cart | - |
| `edge_booking_receipt` | `beat_003` | `node_record_booking` | `node_record_bank_receipt` | `bridges_identity` | "cơm niêu" trong tin = `COM NIEU PHO CO` trên giao dịch, không phân biệt dấu và hoa thường (`msg_003_0014` / `tx_003`) | Đạt: cùng "cơm niêu", không cần so giờ. Không đạt: ghép với `tx_013` (`COM VAN PHONG`) | "Cơm niêu" trong chat và COM NIEU PHO CO trên thẻ là một quán. |

#### Evidence
*Mỗi cụm backtick là một proof, các node nối bằng `+` (AND); nhiều cụm là OR.*

| evidenceId | beatId | strength | proofs | unmasksSuspectId | Kết luận được phép |
|---|---|---|---|---|---|
| `evidence_identity` | `beat_001` | `undeniable` | `node_record_ecommerce_order + node_bridge_phone` `node_alias_01 + node_bridge_name` `node_alias_01 + node_record_hr_thanks` | `suspect_01` | "Khoa BE" là Nguyễn Thị Thu Hương |
| `evidence_recipient` | `beat_001` | `deniable` | `node_record_ecommerce_order + node_bridge_name` | - | Người nhận váy là Hương, chưa chứng minh Hương là Khoa BE |
| `evidence_one_month` | `beat_002` | `undeniable` | `node_record_gift_card + node_record_one_month` | - | Hai người kỷ niệm tròn một tháng |
| `evidence_alibi_receipt` | `beat_003` | `undeniable` | `node_record_wife_alibi + node_record_bank_receipt` `node_record_wife_1855 + node_record_bank_receipt` | - | Lời khai họp là giả |
| `evidence_meeting_cancelled` | `beat_003` | `deniable` | `node_record_dev_cancel + node_record_wife_1855` | - | Anh biết họp đã dời |
| `evidence_booking_receipt` | `beat_003` | `undeniable` | `node_record_booking + node_record_bank_receipt` | - | Tối nay anh ăn ở quán cơm niêu như đã hẹn "Khoa BE" |

#### Ghép chứng cứ (`combinedEvidence`)

| beatId | evidenceId 1 | evidenceId 2 |
|---|---|---|

Bản ghi cuộc gọi cùng số có thể thay thẻ danh bạ (quy tắc số điện thoại).

### 5.3. Thử thách Mã khóa & Câu đố (Dành cho Màn 2 & Màn 3)
*(Màn 1 không có câu đố mã khóa: `lockChallenges: []`)*

---

## 6. Lộ trình Phá án & Bảng Điều tra Nối dây

- **Đường suy luận chính**:
  1. Hai thông báo trên màn hình khóa. Người chơi theo meme mở "Anh Tuấn Thợ Điện" trước, đọc trọn luồng và luồng Mẹ để giải oan. "Khoa BE" nằm giữa hộp thư (thứ 9), sau các nhóm bạn bè chat khuya; mở ra chỉ thấy trao đổi công việc và hẹn "khao" bằng "cơm niêu như hôm trước"; phải đối chiếu với đơn váy, thiệp, bảng size đã xem và biên lai mới thấy nghĩa.
  2. Câu 1 "Khoa BE là ai?": đơn váy size S giao sảnh công ty, người nhận `Nguyễn Thị Thu Hương`, SĐT `0988886677`. Đối chiếu SĐT với danh bạ "Khoa BE", hoặc nối chat "Khoa BE" với thẻ nhóm "Technosoft - Toàn công ty" đã ghim tin chào mừng hoặc tin HR trả lời "Cảm ơn Hương nha" (`evidence_identity`). Size S lệch size M của vợ là manh mối để đọc, không tính điểm.
  3. Câu 2 "Chỉ là đồng nghiệp thôi à?": thiệp "Tròn 1 tháng ♡ 15/09 - 15/10" trong chat shop váy và tin 14/10 của "Khoa BE" về tròn 1 tháng (`evidence_one_month`).
  4. Câu 3 "Tối nay anh thật sự ở đâu?": tin "vẫn cơm niêu như hôm trước" của "Khoa BE" và ngân hàng quẹt thẻ COM NIEU PHO CO (`evidence_booking_receipt`). Đường phụ: tin báo vợ 18:55 hoặc 20:46 với cùng giao dịch (`evidence_alibi_receipt`). Team Dev 17:30 dời họp với tin 18:55 là chứng cứ chối được. Tin sếp "đang ở Đà Nẵng" trong nhóm poker chỉ là chi tiết phụ.
- **Các bẫy nghi ngờ và đường giải oan (người chơi đọc được trước đối chất)**:

| Nghi phạm | Khoảnh khắc trông có tội | Đường giải oan (app khác hoặc cùng luồng) |
|---|---|---|
| Anh Tuấn Thợ Điện | Thông báo 22:58 "không để bà ấy biết đâu"; chuyển "Coc" 1,5tr lúc 15:30 | Luồng Mẹ 13/10 (bình nóng lạnh hỏng), luồng Tuấn 13/10 (lắp làm bất ngờ dịp sinh nhật mẹ), đơn bình nóng lạnh gửi Nguyễn Thị Hòa = SĐT Mẹ |
| Bé Ngọc KTX | Bản xem trước 20:13 "Nhớ là a đừng kể gì nha 🙊"; nhận 1,2tr lúc 20:10 nội dung "CK" | Đọc trọn luồng: trượt Vĩ mô, "mẹ mà biết thì e toi", tiền học lại |
| Lan Anh Kế Toán | Nhận 500k lúc 20:30 giữa buổi tối, nội dung "CK" | Luồng Lan Anh: quỹ sinh nhật anh Tuấn Anh, Thịnh "ứng luôn cho cả nhóm" |
| Thảo PT California | 18:20 "A tới chưa? E đợi a nãy giờ 😤" | Luồng Thảo 13/10 chốt buổi đánh giá cột sống 18:00; SMS California Fitness 19:05 báo vắng mặt |
| Mai Lễ Tân | Đơn lẵng hoa sáp người nhận "Đỗ Thị Mai" kèm thiệp sinh nhật | Luồng Lan Anh 14/10 dặn để tên Mai nhận; chat shop hoa: thiệp "Chúc mừng sinh nhật! - Team Dev"; luồng Mai: hoa cất kho tới thứ Hai |

- **Thứ tự gợi ý Giác quan thứ 6**: theo `sixthSense` trong `src/data/cases/husband_01/level_01/meta.json`: đơn hàng Shopoo -> tin HR cảm ơn (nhóm công ty) -> chat đồng nghiệp -> chat shop ghi thiệp -> tin nhắc một tháng -> tin hẹn ăn -> giao dịch ngân hàng. Không gợi ý luồng "Anh Tuấn Thợ Điện".
- **Đặc tả bố cục Bảng Điều tra Nối dây**: Tuân thủ [US-015](../../output/epic-03-wife-notebook-verdict-social-sharing/us-015-wife-split-section-investigation-notebook-suspect-evidence-linkage-hub.md#corkboard-canvas-layout--swimlane-architecture).

---

## 7. Bàn giao Kỹ thuật cho Lead Dev Agent

### 7.1. File Cấu hình Đích
`src/data/cases/husband_01/level_01/` gồm `meta.json` (chứa `knowledgeGraph` ở mục 5.2), `contacts.json`, `confrontation.json` (mục 3.3 và 3.4) và `apps/*.json`; tên và lời giới thiệu màn nằm ở `meta.json` (`catalog.title`, `catalog.snippet`).

### 7.2. Yêu cầu Cấu trúc Mock Data & Chuẩn Gói 3 File Theo Màn (+ 1 File Hồ sơ Chồng)
- Hồ sơ gốc [husband-profile.md](husband-profile.md) đã cập nhật: vỏ bọc Màn 1 là "Khoa BE"; tên, SĐT, sinh nhật Mẹ.
- Mỗi màn gồm đúng 3 file: [level-01-storyboard.md](level-01-storyboard.md), `level-01.md` (file này), [level-01-phone-data.md](level-01-phone-data.md). Không tạo `history.md`.
- Lời thoại tuân thủ chuẩn xưng hô theo nhân khẩu học tại Mục 1 của storyboard.
- **Thay đổi so với bản cũ cần dọn trong runtime**: bỏ `tx_02` (hoàn tiền 160k), `photo_dinner_claypot` làm manh mối, alias thợ điện cho Hương, SMS liên hệ thợ điện của Hương (`thread_025` cũ); đổi `contact_011` thành "Khoa BE"; thêm `contact_013` thợ điện thật; thêm luồng nhóm `thread_012`.

### 7.3. Tiêu chí Nghiệm thu Pháp y
1. Chạy lệnh kiểm tra hồ sơ cốt truyện:
   ```bash
   python -B .agents/skills/level-designer/scripts/sync_clues.py verify-spec ".agent-artifacts/requirements/stories/husband-01/level-01.md"
   python -B .agents/skills/level-designer/scripts/sync_clues.py validate --file ".agent-artifacts/requirements/stories/husband-01/level-01.md"
   ```
2. Clue IDs dùng trong màn: `CLUE-ZOLA-01`, `CLUE-ZOLA-08`, `CLUE-ZOLA-09`, `CLUE-ZOLA-10`, `CLUE-ZOLA-11`, `CLUE-POSH-05`, `CLUE-POSH-06`, `CLUE-BANK-07`, `CLUE-PHONE-01`, `CLUE-MSG-02`, `CLUE-BROW-05` (`hist_026` xem bảng size S trước giờ đặt đơn).
3. Huy hiệu đỏ (badge) chỉ phản ánh dữ liệu chưa đọc thật: Zola = 8 (Cư dân 2, Team Dev 2, Poker 3, thợ điện 1), các app khác 0. "Khoa BE" không bao giờ có tin chưa đọc.
3. Kết quả đọc duyệt ngữ nghĩa: đã đi xuôi dòng thời gian và ngược từ hai thông báo; không có bản ghi sau 23:45 D; giờ hai thông báo trùng giờ tin trong luồng; số `0988886677` chỉ thuộc "Khoa BE" và người nhận `order_005`; xưng hô `em - anh` với thợ điện và `con - mẹ` với Mẹ đã kiểm. Khoảng trống có chủ đích: vị trí Thịnh 18:00 - 19:20 không được app nào ghi.
4. Ca kiểm tra bàn giao cho đọc duyệt triển khai: ca đạt/không đạt ở bảng Edges; bộ chọn nghi phạm không lộ tên thật trước `evidence_identity`; tên người gửi trong nhóm hiện theo danh bạ; thông báo hậu kết `+1.000 đ` chỉ hiện sau bước `ending` (cần xác nhận runtime hỗ trợ thông báo hậu kết).
