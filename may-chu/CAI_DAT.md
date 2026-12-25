# Nối app với Google Sheet của gia đình

Làm một lần, trên máy tính.

1. Mở https://sheets.new, đặt tên bảng tính, ví dụ "Ngày giỗ gia đình". Không cần chia sẻ bảng này cho ai.
2. Vào **Tiện ích mở rộng → Apps Script**. Xóa hết chữ có sẵn, dán toàn bộ nội dung tệp `Code.gs`, bấm biểu tượng **Lưu**.
3. Quay lại bảng tính, tải lại trang. Chờ vài giây, trên thanh menu hiện mục **Lịch gia đình**. Bấm **Lịch gia đình → Đặt mã gia đình**.
   - Lần đầu Google hỏi quyền. Nếu báo ứng dụng chưa được xác minh thì bấm **Nâng cao**, rồi chọn đi tới dự án: đây là mã do chính mình vừa dán, và chỉ xin quyền trên đúng bảng tính này.
   - Cấp quyền xong, bấm lại **Đặt mã gia đình** rồi nhập mã, ít nhất 8 ký tự. Không phân biệt chữ hoa và khoảng trắng.
4. Quay lại Apps Script, bấm **Triển khai → Tùy chọn triển khai mới**, chọn loại **Ứng dụng web**:
   - Thực thi bằng tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai** (không chọn "Bất kỳ ai có Tài khoản Google", vì app sẽ không đọc được)
5. Bấm **Triển khai**, chép địa chỉ ứng dụng web (kết thúc bằng `/exec`) và dán vào `cau-hinh.js`.

## Về sau

- **Đổi mã:** menu **Lịch gia đình → Đặt mã gia đình**. Các máy sẽ hỏi mã mới.
- **Nhập nhiều ngày một lúc:** gõ thẳng vào trang "Ngày giỗ" hoặc "Sinh nhật", để trống ba cột cuối. Ở trang "Sinh nhật", cột "Theo lịch" ghi `dương` hoặc `âm`, để trống là dương.
- **Xem ai đã sửa gì:** trang "Nhật ký", có cả nội dung trước khi sửa.
- **Thay `Code.gs` bản mới:** dán đè, lưu, rồi **Triển khai → Quản lý các tùy chọn triển khai → Sửa → Phiên bản mới**. Địa chỉ giữ nguyên. Bản có sinh nhật: mở địa chỉ `/exec` sẽ thấy chữ "đang chạy, có sinh nhật"; trang "Sinh nhật" tự được tạo ở lần app kết nối đầu tiên.
