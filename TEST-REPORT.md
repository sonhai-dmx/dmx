# Báo cáo kiểm thử source DMX

## Phạm vi kiểm thử tự động
- Cú pháp `app.js`, `config.js`, Cloudflare Pages Function.
- API từ chối JSON lỗi, thiếu trường bắt buộc, số điện thoại sai, thiếu consent.
- API trả 503 khi chưa cấu hình Google Apps Script.
- Honeypot không tạo lead.
- API chuyển tiếp dữ liệu hợp lệ tới Apps Script giả lập và nhận mã tham chiếu.

## Chưa thể xác nhận trong môi trường đóng gói
- Google Apps Script có quyền ghi vào Sheet thực tế.
- Telegram bot/chat ID có hợp lệ và nhận thông báo thực tế.
- DNS/domain, HTTPS, Cloudflare project và biến môi trường của tài khoản người dùng.
- Khả năng hiển thị trên mọi thiết bị thực tế; cần kiểm tra UAT trên điện thoại.

## Giới hạn cần biết
- Chế độ mặc định là DEMO, không lưu dữ liệu thật cho tới khi cấu hình backend và đặt `DEMO_MODE:false`.
- Danh sách tỉnh/thành được nhúng để chọn; xã/phường nhập tay để không phụ thuộc dịch vụ địa giới bên thứ ba.
- Chưa có CRM/admin dashboard, đăng nhập nhân viên, phân quyền, captcha hoặc giới hạn tốc độ phân tán. Không chạy quảng cáo quy mô lớn trước khi bổ sung chống spam và hoàn tất kiểm thử tích hợp.
