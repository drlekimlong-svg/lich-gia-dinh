# Nối app với Google Sheet của gia đình

Làm một lần, trên máy tính.

1. Mở https://sheets.new, đặt tên bảng tính, ví dụ "Ngày giỗ gia đình". Không cần chia sẻ bảng này cho ai.
2. Vào **Tiện ích → Apps Script**. Xóa hết chữ có sẵn, dán toàn bộ nội dung tệp `Code.gs`, bấm biểu tượng **Lưu**.
3. Quay lại bảng tính, tải lại trang. Chờ vài giây, trên thanh menu hiện mục **Lịch gia đình**. Bấm **Lịch gia đình → Đặt mã gia đình**.
   - Lần đầu Google hỏi quyền. Nếu báo ứng dụng chưa được xác minh thì bấm **Nâng cao**, rồi chọn đi tới dự án: đây là mã do chính mình vừa dán, và chỉ xin quyền trên đúng bảng tính này.
   - Cấp quyền xong, bấm lại **Đặt mã gia đình** rồi nhập mã, ít nhất 8 ký tự. Không phân biệt chữ hoa và khoảng trắng.
4. Quay lại Apps Script, bấm **Triển khai → Tùy chọn triển khai mới**, chọn loại **Ứng dụng web**:
   - Thực thi bằng tên: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai** (không chọn "Bất kỳ ai có Tài khoản Google", vì app sẽ không đọc được)
5. Bấm **Triển khai**, chép địa chỉ ứng dụng web (kết thúc bằng `/exec`) và dán vào `cau-hinh.js`.

## Về sau

- **Đổi mã:** menu **Lịch gia đình → Đặt mã gia đình**. Các máy sẽ hỏi mã mới.
- **Nhập nhiều ngày một lúc:** gõ thẳng vào trang "Ngày giỗ", "Sinh nhật" hoặc "Ngày cưới", để trống từ cột "Đã ẩn" trở đi. Ở trang "Sinh nhật" và "Ngày cưới", cột "Theo lịch" ghi `dương` hoặc `âm`, để trống là dương.
- **Xem ai đã sửa gì:** trang "Nhật ký", có cả nội dung trước khi sửa.
- **Thay `Code.gs` bản mới** (trên máy tính, địa chỉ `/exec` giữ nguyên):
  1. Mở bảng tính, vào **Tiện ích → Apps Script**. Bấm tệp mã có sẵn ở cột trái; máy tiếng Việt thường đặt tên là `Mã.gs`.
  2. Bấm vào vùng mã, nhấn Ctrl+A rồi Delete cho trống hẳn, dán mã mới, bấm hình đĩa mềm để lưu.
  3. Bấm **Triển khai → Quản lý các tùy chọn triển khai**, rồi bấm hình cây bút chì. Đừng bấm hình cái hộp bên cạnh: nút đó làm app mất kết nối.
  4. Ở ô **Phiên bản** chọn **Phiên bản mới**, rồi bấm **Triển khai**.
  5. Mở địa chỉ `/exec`, thấy chữ "đang chạy, có sinh nhật và ngày cưới" là được. Hai trang "Sinh nhật" và "Ngày cưới" tự được tạo ở lần app kết nối đầu tiên.
- **Quay về bản `Code.gs` cũ:** làm lại bước 3 và 4 ở trên, nhưng ở ô **Phiên bản** chọn số phiên bản cũ. Xong thì nhắc cả nhà đóng hẳn app rồi mở lại.
