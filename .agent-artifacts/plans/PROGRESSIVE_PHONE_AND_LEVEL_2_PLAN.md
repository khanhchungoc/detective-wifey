# Kế hoạch: Điện thoại nối tiếp và Màn 2 mới

**Trạng thái:** Chờ duyệt. Chưa sửa game.

## 1. Mục tiêu

- Màn sau chứa nội dung của màn trước, ở mọi app. Người chơi thấy cùng một chiếc điện thoại lớn dần lên.
- Cơ chế này dùng được cho mọi người chồng và mọi vụ án sau, không chỉ cho Thịnh.
- Màn 2 mới dễ hiểu hơn: Thu Hương ("Khoa BE") quay lại dưới tên giả mới.
- Chuyện sugar baby chuyển thành Màn 3.

## 2. Vấn đề hiện tại

1. Mỗi màn là một điện thoại viết riêng. Mẹ và em gái có ở Màn 1 nhưng biến mất ở màn sugar baby.
2. Cùng một mã liên hệ chỉ hai người khác nhau. Ví dụ `contact_003` là Mẹ ở Màn 0, nhưng là Bé Ngọc ở Màn 1. Có 4 mã bị trùng như vậy.
3. Tiền không khớp. Màn 1 có 80 triệu tiết kiệm, màn sugar baby thì không có khoản nào.
4. Màn sugar baby có "Quỹ Sắm Đồ Em Bé" mở ngày 12/10. Đến 15/10 chồng mới biết vợ có thai.
5. App Ảnh mở ở Màn 0, bị khóa ở Màn 1, rồi mở lại ở màn sugar baby.
6. Danh sách màn, số lượt sai và thư mục giọng nói đang viết cứng cho Thịnh. Thêm người chồng mới phải sửa nhiều chỗ trong game.

## 3. Cơ chế "điện thoại nối tiếp"

### 3.1. Cách hoạt động

Người viết màn không chép lại điện thoại cũ. Mỗi màn chỉ khai báo 3 thứ:

| Phần | Nội dung | Ví dụ ở Màn 2 mới |
|---|---|---|
| **Nối từ màn nào** | Màn đứng trước, hoặc "bắt đầu mới" | Nối từ Màn 1 |
| **Phần thêm** | Bản ghi mới. Tin mới trong chat cũ tự nối vào cuối chat đó | Vợ nhắn thêm ngày 20/10 |
| **Phần đổi** | Bản ghi cũ bị xóa hoặc đổi tên. Bắt buộc ghi lý do | Xóa chat "Khoa BE", lý do: vợ bắt chặn số |

Game tự ghép: **điện thoại màn này = điện thoại màn trước + phần thêm + phần đổi**.

### 3.2. Dùng cho vụ án khác

- Mỗi người chồng có một chuỗi màn riêng. Hai chuỗi không lẫn dữ liệu.
- Một vụ án đơn lẻ, không có màn trước, chọn "bắt đầu mới".
- Phần ghép là phần dùng chung, không chứa tên người hay tên màn.
- Danh sách màn, tên màn, số lượt sai và giọng nói lấy từ dữ liệu của từng màn. Thêm vụ án mới nghĩa là thêm một thư mục dữ liệu và một dòng đăng ký.
- Một người chồng giả, chỉ dùng để kiểm tra, sẽ chạy qua 2 màn. Việc này chứng minh cơ chế không phụ thuộc vào Thịnh.

### 3.3. Quy tắc cho mọi màn

1. Màn sau giữ toàn bộ nội dung màn trước. Nội dung mới nằm trên cùng theo thời gian.
2. Nội dung chỉ mất hoặc đổi tên khi truyện có lý do.
3. Chứng cứ cũ không tính cho câu hỏi mới, trừ khi màn đó khai báo dùng lại.
4. App đã mở thì không khóa lại. Mỗi màn chỉ mở thêm.
5. Một người giữ một mã trong mọi màn của cùng người chồng.
6. Bản ghi mới phải có ngày sau màn trước. Nếu ngày cũ hơn, phải ghi lý do trước đó người chơi không thấy.
7. Màn sau coi như vợ đã tha thứ ở màn trước. Quy tắc này đã có sẵn trong truyện hiện tại.
8. Tin cũ được tính là đã đọc. Chỉ nội dung mới có dấu chưa đọc.

### 3.4. Kiểm tra tự động

Khi một màn vi phạm, bản dựng báo lỗi và nêu rõ bản ghi sai:

- Bản ghi cũ biến mất mà không có lý do.
- Mã trùng hoặc một mã chỉ hai người.
- Ngày sai thứ tự, hoặc xảy ra sau giờ mở màn.
- App đã mở lại bị khóa.
- Chứng cứ cũ vô tình thắng câu hỏi mới.
- Số dư ngân hàng không khớp với các giao dịch.

## 4. Dòng thời gian mới

| Màn | Ngày | Truyện | Tên giả |
|---|---|---|---|
| 0 | 12/09 | Cà phê với Lê Ngọc Vy | "Tùng Gara" |
| 1 | 15/10 | Ăn tối kỷ niệm với Thu Hương | "Khoa BE" |
| **2 (mới)** | **20/10** | **Thu Hương quay lại, có hai bó hoa** | **"Lừa Đảo - Đừng Nghe"** |
| 3 (Màn 2 cũ) | 30/10 | Sugar baby của chị Oanh | Số lạ, không lưu tên |

Chiêu giấu tên khó dần: tên thợ, tên đồng nghiệp, tên số lừa đảo, rồi không lưu tên.

## 5. Màn 2 mới: "Bó hoa thứ hai"

### 5.1. Mở màn

- **21:50, Thứ Ba 20/10/2026.** Chồng về muộn, tặng vợ một bó hoa nhỏ và nói bị kẹt xe. Anh ta xin rửa bát để ghi điểm, nên để điện thoại trên bàn.
- **Thông báo sáng lên:** "Cảm ơn anh đã đặt 2 bó hoa!" Vợ chỉ nhận một bó.
- **Sự thật:** Sau Màn 1, chồng chặn số cũ của Hương trước mặt vợ. Hương đổi số mới. Chồng lưu số đó là "Lừa Đảo - Đừng Nghe" để vợ không để ý.
- **Cú lừa chính:** Sáng 17/10, chồng chuyển trả Hương 1.000đ với lời "Đừng làm phiền gia đình tôi nữa". Anh ta diễn cho vợ xem.

### 5.2. Ba câu hỏi

| Câu hỏi | Cách thắng | Điểm chung nhìn thấy được | Nếu thiếu, chồng chối |
|---|---|---|---|
| **1. "Lừa Đảo - Đừng Nghe" là ai?** | Cuộc gọi 14 phút + tin nhóm công ty báo số mới của Hương | Cùng số điện thoại | "Số lừa đảo gọi suốt, anh nghe để chửi nó!" |
| **2. Anh cắt đứt với cô ấy chưa?** | Cách A: lời chuyển khoản 17/10 + chat ẩn. Cách B: đơn hoa thứ hai + chat ẩn | A: cùng khoản 1.000đ. B: cùng bó 20 bông hồng đỏ | "Anh trả lại tiền, bảo đừng làm phiền rồi mà!" hoặc "Bó kia anh mua hộ sếp." |
| **3. Tối nay anh ở đâu?** | Lời "kẹt xe" gửi vợ + chuyến Grap đến quán lẩu + chat ẩn "e tới rồi" | Cùng tên quán lẩu, giờ đến trước giờ nhắn "kẹt xe" | Chỉ có chuyến Grap: "Anh ghé lấy hoa cho em mà!" |

### 5.3. Khóa và độ khó

- **1 khóa:** chat ẩn trong Zola, mã `1509`.
- **Gợi ý mã:** thiệp của bó hoa thứ hai ghi "Vẫn là 15/09 của mình". Người chơi kỹ sẽ nhớ thiệp váy ở Màn 1 cũng có ngày này. Người chưa nhớ vẫn mở được chỉ bằng nội dung Màn 2.
- **4 lượt sai.** Mở 8 app: 7 app của Màn 1 (tính cả Ảnh) và thêm Grap.

### 5.4. Bẫy vô tội

| Người | Vì sao đáng nghi | Vì sao vô tội |
|---|---|---|
| **Lê Ngọc Vy** (Màn 0) | Nhắn đúng ngày 20/10, nhắc chuyện áo khoác | Vy gửi trả áo và báo sắp cưới |
| **Chị Oanh** | Nhận quà 20/10 giá 1.850.000đ | Chồng nói là khách hàng. Màn 2 chưa có chứng cứ khác. Đây là mồi cho Màn 3 |
| **Mai Lễ Tân** | Ký nhận hoa ở sảnh công ty | Chỉ nhận hộ |
| **Bé Ngọc** | Chuyển khoản kèm lời "20/10 của em đâu" | Em gái xin quà |

Lời roast ở Màn 2 không được khẳng định chị Oanh vô tội, vì Màn 3 sẽ lật lại.

## 6. Thay đổi ở các màn khác

### Màn 0
- Không đổi truyện. Chỉ đổi mã liên hệ bị trùng.

### Màn 1
- Thêm nội dung Màn 0: tin nhắn, cuộc gọi và ảnh ngày 10/09 đến 12/09.
- "Tùng Gara" đổi thành "Vy Góc Phố - Đã Chặn", vì vợ đã bắt được ở Màn 0.
- Mở app Ảnh. Chứng cứ, câu hỏi và cách thắng không đổi.

### Màn 3 (sugar baby)
- Giữ cốt truyện, 4 câu hỏi và cách thắng.
- Thêm nội dung Màn 0 đến Màn 2. Xóa chat ẩn của Hương, vì vợ đã bắt được ở Màn 2.
- Mở 10 app: thêm GeeMail và Ghi chú so với Màn 2.
- Thẻ phụ có giao dịch từ 20/10 nhưng chỉ hiện ở Màn 3. Lý do: trước đó chồng ẩn thẻ này.
- Sửa số dư, tiền tiết kiệm và ngày mở quỹ em bé cho khớp.
- Sửa các câu nói "Hương đã dứt khoát từ 17/10", vì Màn 2 đã chứng minh đó là nói dối.
- Số lượt sai giảm từ 4 xuống 3 theo quy định của Màn 3.

## 7. Giọng nói

| Màn | Việc cần làm |
|---|---|
| 1 | Không thu thêm vì kế hoạch này |
| 2 mới | Khoảng 25 đến 30 câu mới |
| 3 | Dùng lại bản thu cũ. Thu lại khoảng 2 đến 4 câu về Hương |

Cộng thêm 15 câu đang thiếu từ trước. Câu chưa có bản thu vẫn hiện chữ bình thường. Tôi sẽ hỏi riêng trước khi thu.

## 8. Thứ tự làm

| Bước | Kết quả | Bạn duyệt gì |
|---|---|---|
| 1 | Cơ chế nối tiếp, kiểm tra tự động, Màn 1 nối từ Màn 0 | Xem thử Màn 1 |
| 2 | Kịch bản đầy đủ Màn 2: tin nhắn, đơn hàng, lời thoại. Kèm danh sách câu sửa ở Màn 3 | Duyệt kịch bản |
| 3 | Đưa Màn 2 mới vào game, chuyển sugar baby thành Màn 3 | Xem thử Màn 2 và Màn 3 |
| 4 | Thu giọng | Duyệt giọng và chi phí |

Ở bước 1, tôi cũng cập nhật skill `level-designer` và mẫu viết màn trong `ultimate-harness`, để mọi vụ án sau theo cùng quy tắc.

## 9. Rủi ro

- **Nhiều nội dung hơn:** Màn 3 có thể làm người chơi ngợp. Nội dung mới luôn nằm trên cùng để giảm việc này.
- **Người đang chơi dở:** Ván đang lưu sẽ bắt đầu lại, vì mã liên hệ đổi. Màn đã mở khóa vẫn giữ. Sao của Màn 2 cũ chuyển sang Màn 3.
- **Sửa màn trước ảnh hưởng màn sau:** Kiểm tra tự động chạy trên cả chuỗi màn, nên lỗi hiện ra ngay.
- **Tốc độ tải:** Dữ liệu màn trước không bị chép lại, nên phần tải thêm ít. Tôi sẽ đo lại ở bước 3.

## 10. Cách kiểm tra

- So sánh Màn 1 trước và sau: chỉ có thêm nội dung Màn 0 và app Ảnh, không mất gì.
- Kiểm tra tự động ở mục 3.4 cho mọi người chồng và mọi màn.
- Chơi hết Màn 1, 2 và 3 trên cỡ iPhone và Android.
- Thử thắng, thử thiếu chứng cứ và thử dùng chứng cứ cũ ở mỗi câu hỏi.
