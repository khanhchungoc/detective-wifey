 ---
husband: husband_01
---

# Hồ sơ Nhân vật & Vũ trụ Cốt truyện - Người Chồng: Nguyễn Huy Thịnh

> **Thẩm quyền Tác giả**: Được thiết kế bởi `level-designer`. Là nguồn dữ liệu gốc duy nhất (SSOT) cho chân dung người chồng, ảnh đại diện gốc, mỏ neo thông tin người vợ và dàn nhân vật phụ cố định xuyên suốt các màn chơi (`level-01`, `level-02`, `level-03`; Màn 2 đặc tả tại [LEVEL_2_SCRIPT](../../../plans/LEVEL_2_SCRIPT.md)).

---

## 1. Chân dung Người Chồng (Husband Persona & Avatar SSOT)

- **Mã định danh (`husbandId`)**: `husband_01`
- **Họ và Tên Pháp lý**: Nguyễn Huy Thịnh (không dấu trên Bank: `NGUYEN HUY THINH`)
- **Biệt danh Thường gọi**: Thịnh Doom, Thịnh, Anh Thịnh IT
- **Tuổi & Năm sinh**: 31 tuổi ở Màn 0-1 (2026), 32 tuổi ở Màn 2-3 (2027); sinh năm 1995
- **Nghề nghiệp & Chức danh**: Senior Full-stack Developer / Tech Lead tại Technosoft (28 Duy Tân, Cầu Giấy, Hà Nội)
- **Số điện thoại Cá nhân**: `0901236789`
- **Nhóm tuổi & Thế hệ (`generationTag`)**: Millennial (26-35) (31 tuổi, dân kỹ thuật IT / Tech Lead)
- **Khẩu khí & Văn phong Chat (`chatTone`)**: Nửa đùa nửa thật, luôn miệng nịnh vợ để che giấu bí mật, dùng tiếng lóng công sở IT (*"sprint"*, *"OT"*, *"fix bug"*, *"deploy"*, *"chốt task"*, *"feedback"*, *"confirm"*). Nhắn tin có dấu chỉnh tề nhưng khéo léo lồng ghép thuật ngữ công việc khi viện cớ bận họp đột xuất. Viết tắt đời thường tự nhiên (`a/e`, `ko`, `vs`, `ms`, `đc`, `rùi`).
- **Thói quen Ứng dụng & Lối sống (`lifestyleHabits`)**: Banking Techcombank kiểm tra lương thưởng và quỹ đen, Shopee áp mã Freeship Extra giao giờ hành chính, GrapCar đi làm, NetSurf đọc tin công nghệ/thể thao, ghi chú bảo dưỡng xe máy. Vỏ bọc ngụy trang bồ nhí ở Màn 1 là danh bạ đồng nghiệp nam "Khoa BE" (lập trình viên backend giả); "Anh Tuấn Thợ Điện" trong máy là thợ điện thật ở quê.
- **Tính cách Đặc trưng**: Vẻ ngoài hiền lành, mẫu mực, luôn miệng khen cơm vợ nấu ngon nhất trần đời, tự nhận là người "sợ vợ số một thiên hạ", lương tháng nộp đủ 90% (31.500.000đ / 35.000.000đ). Tuy nhiên có tật xấu che giấu: hay úp màn hình điện thoại xuống mặt bàn mỗi khi ngồi cạnh vợ, hay mang máy vào phòng tắm "ngâm" hàng tiếng đồng hồ, và thường xuyên viện cớ "thức đêm ôm laptop fix bug giỏ hàng gấp cho kịp sprint".
- **Ảnh Đại diện Chuẩn (`husbandAvatar`)**:
  - **Đường dẫn Asset**: `src/shell/assets/husband-01-technosoft-selfie-wallpaper.jpg`
  - **Mô tả Chân dung & Bối cảnh Ảnh**: Chân dung đời thường nam 31 tuổi, phong cách IT công sở, áo polo hoặc thun tối màu, đeo kính cận gọng mảnh, biểu cảm hiền lành, chụp tự nhiên tại văn phòng Technosoft.
  - **Cơ chế Avatar Hệ thống**: Tích hợp qua component `ContactAvatar.tsx` sử dụng sprite sheet dùng chung `src/shared/assets/contact-avatar-persona-sheet.webp` (Index `0..15`), `src/shared/assets/contact-avatar-community-sheet.webp` (Index `16..27`) và bảng ảnh chân dung riêng `standaloneAvatarByIndex` cho nghi phạm/nhân vật chủ chốt (Index `15`: `src/shared/assets/nguyen-thi-thu-huong-avatar.webp`, Index `29`: `src/shared/assets/tran-kieu-oanh-avatar.webp`).

---

## 2. Hồ sơ Người Vợ & Mỏ neo Pháp y ("Nóc Nhà" Profile & Physical Anchors)

*Dữ liệu mỏ neo giúp người chơi đối chiếu và phát hiện điểm bất thường (sai cỡ quần áo/giày, dị ứng món ăn, sai địa chỉ nhà, sai ngày kỷ niệm) mà không cần đoán mò:*

- **Tên Hiển thị trong Máy Chồng**: "Vợ" (Person ID: `person_001`, Contact ID: `contact_010`, SĐT: `0900112233`)
- **Họ tên & Tuổi**: Trần Minh Thư, 25 tuổi ở Màn 0-1, 26 ở Màn 2-3 (sinh năm 2001, nghề: "Marketing · Vợ hợp pháp", nhỏ hơn chồng 6 tuổi - xưng hô chuẩn: `anh` - `em`)
- **Nghề nghiệp**: Nhân viên văn phòng / Kế toán
- **Địa chỉ Nhà Chung**: Căn hộ 1206, tòa CT2, chung cư An Bình, 18 ngõ 68 Trung Kính, Cầu Giấy, Hà Nội
- **Kích cỡ Trang phục & Giày dép**: Áo/váy size M, giày size 37 (Tiểu tam Hương mặc size S: `order_005` váy lụa size S)
- **Sở thích & Dị ứng Đồ ăn/Thức uống**: Thích ăn cơm nhà nấu, thích canh nóng để phần; thói quen nhắc chồng về ăn cơm; không thích chồng nhậu nhẹt khuya.
- **Mốc Kỷ niệm & Quy tắc Gia đình**: Nộp lương 90% (31.500.000đ) vào tài khoản chung của vợ mỗi ngày 10 hàng tháng (giao dịch `tx_019`); ngày kỷ niệm cưới được bảo lưu.

---

## 3. Vòng tròn Nhân vật Cố định Xuyên Màn (Recurring Cast)

*Các nhân vật xuất hiện lặp lại qua nhiều màn chơi của cùng người chồng để tạo cảm giác chiếc điện thoại sống động, liền mạch:*

| Character ID | Họ tên & Tên lưu trong máy | Tuổi & Giới tính | Quan hệ với Chồng | Khẩu khí & Văn phong | Ánh xạ Avatar (`ContactAvatar` Sprite Sheet) |
|---|---|---|---|---|---|
| `char_wife` (`person_001`) | Vợ (Trần Minh Thư) | 25-26 tuổi, Nữ | Marketing · Vợ hợp pháp | Quan tâm gia đình, nhắc nhở việc nhà, xưng hô `anh - em` | `contact-avatar-persona-sheet.webp` (Index 6) |
| `char_mom` (`person_002`) | Mẹ (Nguyễn Thị Hòa, SĐT `0915220011`, sinh nhật 18/10) | 56 tuổi, Nữ | Mẹ ruột Thịnh, quê Nam Định | Mẫu mực, chu đáo, chính tả chuẩn mực, không viết tắt; chồng xưng `con` gọi `mẹ` | `contact-avatar-persona-sheet.webp` (Index 5) |
| `char_best_friend` (`person_009`) | Tuấn Chó (Nguyễn Tuấn, xem [friend-aliases](../friend-aliases.md)) | 29 tuổi (1997), Nam | Bạn thân chí cốt, kém 2 tuổi | Suồng sã, trẻ con, xưng hô `tôi - ông`, hẹn đá bóng sân cỏ nhân tạo | `contact-avatar-persona-sheet.webp` (Index 7) |
| `char_boss` (`person_010`) | Nam Dev | 30 tuổi, Nam | Đồng nghiệp / Tech Lead bạn cùng nhóm Technosoft | Lịch sự công việc, từ lóng dev, xưng hô `ông - tôi` / `anh - em` | `contact-avatar-persona-sheet.webp` (Index 8) |

---

## 4. Lộ trình Tiến hóa Chiêu trò Qua Các Màn (Cross-Level Escalation Arc)

| Màn chơi | Chủ đề Kịch bản | Cấp độ Tinh vi & Thay đổi Hành vi Che giấu | Kết luận (`verdict`) |
|---|---|---|---|
| **Màn 0 (Hướng dẫn)** | Tăng ca tối thứ Bảy | Tiền truyện hướng dẫn (3 app: `internet-messaging`, `phone`, `photos`; 0 khóa): lưu số Lê Ngọc Vy thành `"Tùng Sửa Xe"` nhưng quên xóa ghi chú danh bạ `"Lê Ngọc Vy - 45 Nguyễn Khang"`; nói dối vợ ngồi công ty lúc 20:10 nhưng chụp ảnh bàn 2 ly nước lúc 20:25 | `cheating` |
| **Màn 1** | Cuộc gọi từ phòng tắm | Ngụy trang danh bạ cơ bản: lưu bồ thành đồng nghiệp nam "Khoa BE" (xưng `em` tự nhiên); lộ sơ hở qua số người nhận đơn váy size S, tên hiện trong nhóm chat công ty và biên lai ăn tối Cơm Niêu Phố Cổ trái lời khai họp; 0 khóa. Kết màn: Hương đổi kênh sang chuyển khoản 1.000đ kèm lời nhắn | `cheating` |
| **Màn 2** (8/3/2027) | Bó hoa thứ hai | Vy (Màn 0) dùng số thứ hai lưu "Lừa Đảo - Đừng Nghe", khóa PIN chat ẩn, tin đuổi dựng sẵn, dấu vết hoa và Grap. Hương chuyển vào TP.HCM (chỉ là bẫy) | `cheating` |
| **Màn 3** (30/10/2027) | Chiếc đồng hồ 300k | Khóa PIN dùng chung, thẻ phụ, hợp đồng bình phong, ảnh đồng hồ và video OT | `sugar_relationship` |

Màn 1 nối tiếp điện thoại Màn 0: "Tùng Sửa Xe" đổi thành "Vy Góc Phố - Đừng Nghe". Một mã liên hệ chỉ một người ở mọi màn.
