# Kế hoạch: Chứng cứ, nối thẻ và đối chất

**Trạng thái:** Chờ duyệt. Chưa sửa gì trong game.

## 1. Mục tiêu

- Thiếu chứng cứ thì chồng luôn chối được. Đủ chứng cứ thì chồng hết đường chối.
- Lời chối phải khớp với những gì người chơi đã nối.
- Cách làm này dùng được cho mọi màn sau.

## 2. Vấn đề hiện tại

1. Có 28 dây đúng trong Màn 0, 1 và 2, nhưng chỉ 13 dây được tính. Nếu nối một dây đúng khác, bảng báo "chưa khớp".
2. Chồng có lúc chối ngược lại điều người chơi vừa nối, ví dụ cuộc họp đã hủy ở Màn 1.
3. Câu hỏi 1 và 2 của Màn 1 gần như hỏi cùng một chuyện.
4. Game chưa hiểu bắc cầu, nên người viết màn phải liệt kê từng cặp thẻ.
5. Một phần nội dung Màn 1 nằm trong phần dùng chung của game.

## 3. Khái niệm

| Khái niệm | Nghĩa |
|---|---|
| **Thẻ** | Một thứ người chơi ghim, ví dụ đơn váy hoặc tin nhắn |
| **Dây** | Cách người chơi nối hai thẻ |
| **Chứng cứ** | Một sự thật được chứng minh khi các thẻ cần thiết nằm chung một nhóm |

Game tính theo **chứng cứ**, không tính theo số dây.

## 4. Quy tắc

1. Mỗi câu hỏi cần 1 chứng cứ không thể chối cãi.
2. **Bắc cầu:** nếu A nối B và B nối C thì A và C chung nhóm. Ba thẻ chỉ cần 2 dây và được tính là 1 chứng cứ.
3. Chỉ dây đúng, **thuộc cùng một câu hỏi**, mới bắc cầu được. Nếu không có giới hạn này, một nhóm lớn có thể vô tình thắng một câu hỏi khác.
4. Người viết màn có thể ghép 2 chứng cứ chối được, cùng một câu hỏi, thành 1 chứng cứ không thể chối cãi. Hai chứng cứ này không cần nối với nhau.
5. Nếu thiếu chứng cứ, chồng luôn chối được và người chơi mất 1 lượt. Màn 0 vẫn không trừ lượt.
6. Nếu có chứng cứ chối được, chồng thừa nhận phần đó rồi đổi cớ. Cớ mới gợi ý phần còn thiếu.
7. Vợ chỉ nói những điều người chơi đã nối.

### Số chứng cứ không thể chối cãi mỗi màn

| Màn | 0 | 1 | 2 | 3 (chưa có) |
|---|---|---|---|---|
| Số chứng cứ | 2 | 3 | 4 | 5 (tối đa) |

## 5. Bảng điều tra

### Thông báo khi nối

| Trường hợp | Thông báo |
|---|---|
| Đủ chứng cứ không thể chối cãi | "Khớp. Chứng cứ này anh ta không chối được." |
| Dây đúng nhưng còn chối được | "Có liên quan, nhưng anh ta vẫn chối được." |
| Ghép đủ 2 chứng cứ chối được | "Hai manh mối này ghép lại thì hết đường chối." |
| Không liên quan | "Hai manh mối này chưa khớp." |

### Highlight nhóm bắc cầu (mới)

- **Khi nhóm vừa đủ chứng cứ:** các thẻ và dây trong nhóm sáng lên cùng lúc trong khoảng 1 giây. Sau đó dây giữ màu đỏ.
- **Khi chạm một thẻ:** cả nhóm của thẻ đó sáng lên và các thẻ khác mờ đi. Người chơi thấy ngay thẻ nào đang chung nhóm.
- **Nhãn nhỏ trên nhóm:** "Không chối được" hoặc "Còn chối được". Nhãn giúp người khó phân biệt màu vẫn hiểu.
- **Nếu một thẻ thuộc hai chứng cứ:** mỗi chứng cứ là một nhóm riêng và có nhãn riêng.
- **Không tô sáng mọi nhóm liên tục.** Bảng có nhiều thẻ sẽ bị rối trên điện thoại.
- Nếu máy bật chế độ giảm chuyển động, nhóm chỉ đổi màu, không có hiệu ứng.

**Lưu ý:** Highlight chỉ dùng dây người chơi đã nối. Nó không gợi ý thẻ còn thiếu.

## 6. Màn 1

### Ba câu hỏi mới

| Câu hỏi | Chứng cứ không thể chối cãi |
|---|---|
| 1. Khoa BE là ai? | Đơn váy + số của Khoa BE (danh bạ hoặc cuộc gọi), **hoặc** chat Khoa BE + tin chào mừng Hương trong nhóm công ty |
| 2. Chỉ là đồng nghiệp thôi à? | Thiệp "15/09 - 15/10 ♡" + tin "Thứ 5 tròn 1 tháng rồi đó a" |
| 3. Tối nay anh ở đâu? | Tin 20:46 "sếp Tuấn Anh đang chốt nốt" + thanh toán 20:48 ở Cơm Niêu Phố Cổ |

### Chứng cứ chối được

| Câu hỏi | Chứng cứ | Tác dụng |
|---|---|---|
| 1 | Đơn váy + nhóm công ty | Cho thấy người nhận váy là Hương, chưa cho thấy cô ấy là Khoa BE |
| 1 | Chat, danh bạ và cuộc gọi của Khoa BE | Dùng để bắc cầu |
| 3 | (a) Họp đã hủy lúc 17:30 + tin 18:55 "họp sprint với cả team" | Có lời chối riêng |
| 3 | (b) Đặt chỗ 7h30 + thanh toán 20:48 | Có lời chối riêng |
| 3 | **(a) + (b)** | **Thành không thể chối cãi** |

### Lời thoại nháp

**Câu 1**
- Vợ, đủ chứng cứ: "'Khoa BE' thật ra là Nguyễn Thị Thu Hương, đúng không?"
- Chồng: "Thì... là Hương bên Marketing. Anh lưu tên vậy vì sợ em hiểu lầm thôi, chỉ là đồng nghiệp!"
- Thiếu chứng cứ: giữ lời thoại hiện tại.

**Câu 2**
- Vợ, thiếu chứng cứ: "Đồng nghiệp bình thường mà anh phải đổi tên người ta à?"
- Chồng chối: "Anh sợ em ghen nên mới đổi. Em xem, em ghen thật đấy thôi!"
- Vợ, đủ chứng cứ: "Thiệp anh ghi 15/09 - 15/10 kèm trái tim. Cô ta nhắn 'Thứ 5 tròn 1 tháng rồi đó'. Đồng nghiệp nào kỷ niệm tròn một tháng?"
- Chồng: "Thì... tròn một tháng làm chung dự án! Trái tim là anh gõ nhầm. Tối nay anh còn bận họp mà!"

**Câu 3**
- Vợ, đủ chứng cứ: "20:46 anh nhắn sếp Tuấn Anh đang chốt nốt. 20:48 thẻ anh quẹt 640 nghìn ở Cơm Niêu Phố Cổ. Sếp anh họp trong quán cơm à?"
- Vợ, ghép (a) + (b): "Họp dời sang thứ Hai từ 17:30. Khoa BE đặt chỗ 7h30, 20:48 anh trả tiền quán cơm. Anh họp với ai?"
- Chồng, chỉ có (a): "Thì... lịch dời nhưng anh với Nam vẫn ngồi lại làm tiếp mà!"
- Chồng, chỉ có (b): "Thì họp xong anh có ăn với Hương. Đồng nghiệp khao nhau một bữa thôi mà!"
- Chồng, nhận tội: giữ lời thoại hiện tại.

## 7. Màn 2

Bốn câu hỏi và bốn chứng cứ không thể chối cãi giữ nguyên.

| Câu hỏi | Thay đổi |
|---|---|
| 1. Số lạ là ai? | Người viết màn không cần liệt kê từng cặp nữa, vì đã có bắc cầu |
| 2. Khoản tiền khác? | Không đổi |
| 3. Đồng hồ ở đâu ra? | Lời chối mới khi đã nối ảnh đồng hồ với giao dịch 18,5 triệu hoặc lịch sử tìm kiếm: "Thì... đồng hồ thật, anh mua bằng tiền thưởng dự án. Anh sợ em xót tiền nên mới giấu!" |
| 4. Tối đó ở đâu? | Lời chối mới khi đã nối video 21:25 với clip gốc 18:12: "Clip đó anh quay từ chiều, gửi cho em yên tâm thôi. Nhưng tối anh vẫn ở công ty mà!" |

Ở câu 4, nếu người chơi nối video 21:25 với clip 18:12, rồi nối clip 18:12 với chuyến Grap, ba thẻ này bắc cầu thành chứng cứ không thể chối cãi. Vì vậy câu này không cần ghép riêng.

## 8. Nền tảng cho màn sau

| Phần | Nơi đặt |
|---|---|
| Quy tắc của game (bản gốc) | Tài liệu yêu cầu US-015 và US-016 trong `detective-wifey` |
| Cách viết một màn | Skill `level-designer` trong `ultimate-harness`, có dẫn tới bản gốc |
| Kiểm tra mọi màn | Một bài kiểm tra tự động trong `detective-wifey` |

- Chuyển nội dung riêng của Màn 1 ra khỏi phần dùng chung của game.
- Nếu một màn thiếu dữ liệu chứng cứ, game báo lỗi thay vì âm thầm dùng dữ liệu Màn 1.
- Sửa các chỗ tài liệu đang khác với game, ví dụ số câu mở đầu và danh sách dây của Màn 2.

### Bài kiểm tra tự động báo lỗi khi

1. Một dây đúng không thuộc câu hỏi nào.
2. Hai câu hỏi dùng cùng một chứng cứ.
3. Một câu hỏi không có chứng cứ không thể chối cãi, hoặc thiếu lời đáp.
4. Hai chứng cứ được ghép không thuộc cùng một câu hỏi.
5. Chỉ nối dây chối được mà vẫn thắng, trừ khi người viết màn đã cho phép.

Bài kiểm tra không đánh giá được lời thoại có hợp lý hay lộ quá sớm không. Phần này vẫn cần người đọc duyệt.

## 9. Không thay đổi

Dữ liệu trong điện thoại, số lượt, nghi phạm vô tội, kết thúc, và cách chơi của Màn 0. Màn 0 chỉ có thêm thông báo và highlight mới.

## 10. Rủi ro

- **Giọng đọc:** cần thu mới khoảng 12 câu: 10 câu cho Màn 1 và 2 câu cho Màn 2. Bài kiểm tra âm thanh hiện có sẽ báo lỗi cho tới khi có đủ file.
- **Màn đang chơi dở:** bảng Màn 1 đã lưu có thể mất điểm của dây đơn váy + nhóm công ty.
- **Độ khó:** có thêm đường thắng nên màn dễ hơn một chút. Ngược lại, chứng cứ mới ở câu 2 của Màn 1 có thể khó tìm hơn.
- **Chưa kiểm chứng:** tôi cần xác nhận người chơi ghim được tin nhắn về thiệp trong chat với shop. Nếu không được, tôi sẽ báo lại trước khi làm tiếp.

## 11. Thứ tự làm

1. Làm cách tính chứng cứ, bắc cầu, thông báo và highlight.
2. Làm lời thoại Màn 1 và lời chối mới của Màn 2.
3. Gửi bản xem thử và **chờ bạn duyệt**.
4. Thêm bài kiểm tra tự động và chạy các bài kiểm tra liên quan.
5. Cập nhật tài liệu và skill `level-designer`.
6. Báo kết quả. Chỉ gộp hoặc phát hành khi bạn xác nhận.
