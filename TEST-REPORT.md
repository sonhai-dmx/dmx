# Báo cáo kiểm thử source DMX – feature/dmx-balanced

## Thay đổi đã thực hiện
- Tỉnh/thành phố vẫn là trường bắt buộc.
- Xã/phường được chọn từ danh sách mới, tự lọc theo tỉnh/thành; xã/phường và địa chỉ chi tiết vẫn tùy chọn.
- Danh mục địa chỉ tĩnh gồm 34 tỉnh/thành và 3.321 xã/phường/đặc khu trong `vietnam-admin-units.json`; mã xã giữ dạng chuỗi 5 chữ số.
- Đã bỏ trường thôn/xóm/khu phố khỏi giao diện để form gọn hơn; backend vẫn giữ cột cũ với giá trị rỗng.
- Bỏ trạng thái đồng ý được tick sẵn; khách phải chủ động tích chọn.
- Frontend không còn chặn gửi khi xã/phường hoặc địa chỉ chi tiết để trống.
- Cloudflare Pages Function và Google Apps Script chỉ bắt buộc category, name, phone, province; vẫn giữ các cột địa chỉ cũ để tương thích dữ liệu.
- Chuẩn hóa ward/address thiếu thành chuỗi rỗng trước khi chuyển tiếp.
- Thêm kiểm thử API và kiểm tra dữ liệu danh mục: số lượng tỉnh/xã, mã duy nhất, quan hệ tỉnh-xã và dữ liệu mẫu Hà Nội.

## Kiểm thử tự động
Bộ test `tests/lead-api.test.js` bao gồm:
- JSON sai định dạng.
- Thiếu trường bắt buộc.
- Thiếu tỉnh/thành phố.
- Số điện thoại không hợp lệ.
- Thiếu consent.
- Ward và địa chỉ chi tiết để trống vẫn được chấp nhận.
- Lead cũ có ward/address vẫn được chấp nhận.
- Backend chưa cấu hình trả 503.
- Honeypot không tạo lead.
- Luồng chuyển tiếp Apps Script giả lập trả mã tham chiếu.

**Trạng thái thực thi:** Chưa chạy được `npm run check` trong môi trường hiện tại. Các trường hợp trên đã được bổ sung vào mã test nhưng chưa được xác nhận là PASS bằng một lần chạy Node.js thực tế.

## Chưa triển khai / cần làm tiếp
- Dashboard quản trị owner-only chưa được triển khai. Không tạo dashboard đọc Google Sheets qua endpoint công khai; cần thiết kế API quản trị có xác thực và phân quyền an toàn trước.
- Chưa kiểm tra tích hợp với Google Sheets và Telegram thật.
- Chưa kiểm tra DNS/domain, HTTPS và biến môi trường Cloudflare.
- Cần UAT trên iPhone/Android và kiểm tra toàn bộ hành trình gửi lead.
- Chưa triển khai production và chưa merge vào main.

## Nguồn danh mục địa chỉ
- Địa Chỉ Việt, dữ liệu mở đơn vị hành chính (CC BY 4.0), bản dựng 02/11/2026, dữ liệu theo văn bản đến 20/09/2026: https://diachiviet.com/du-lieu-mo/.
- Tên/mã 34 tỉnh được đối chiếu theo danh mục công bố trên Cổng Thông tin Chính phủ: https://xaydungchinhsach.chinhphu.vn/bang-danh-muc-va-ma-so-cua-34-tinh-thanh-moi-cac-don-vi-hanh-chinh-cap-xa-moi-11925070418263625.htm.
- Nguồn dữ liệu hành chính chính thức để tra cứu/đối chiếu: https://danhmuchanhchinh.nso.gov.vn/.

## Lưu ý
Giữ nguyên cấu trúc 18 cột hiện tại của Google Sheets để không làm hỏng dữ liệu cũ. Các trường ward, hamlet, address được ghi rỗng nếu khách không cung cấp.


## Bản nâng cấp Balanced v2 (Preview)

- Frontend gửi lead qua cùng origin `/api/lead`, không gọi Apps Script trực tiếp.
- Có timeout khi gửi và reset đầy đủ trạng thái tỉnh/xã khi tạo yêu cầu mới.
- API giới hạn payload 16 KB, allowlist danh mục, chuẩn hóa và giới hạn trường dữ liệu; hỗ trợ Cloudflare Rate Limiting binding nếu cấu hình.
- Lưu mã tỉnh và mã xã/phường song song với tên để đối soát.
- Dashboard owner-only gồm tìm kiếm, lọc, thống kê, trạng thái chăm sóc, lịch gọi lại và ghi chú nội bộ.
- API dashboard xác minh Cloudflare Access JWT và email allowlist; Apps Script kiểm tra shared secret trước thao tác đọc/cập nhật.
- GitHub Actions `DMX checks` đã chạy thành công trên commit Preview `3472c605f4a98ee30cbd4a0baf9cc1b465125b7d`: cú pháp JS và toàn bộ test Node đều PASS.
- Chưa cấu hình Cloudflare Access, biến môi trường Preview hoặc Script Property; dashboard sẽ trả lỗi cấu hình và không hiển thị dữ liệu cho đến khi hoàn tất.
- Không merge main và không thay đổi Production.


## Điều kiện trước khi kiểm thử Preview có dữ liệu
- Cần cấu hình một Google Sheet + Apps Script staging riêng; tuyệt đối không trỏ Preview về Sheet khách hàng Production.
- Cần cấu hình Cloudflare Access application và email owner allowlist.
- Cần thêm WAF Rate Limiting Rule hoặc binding `DMX_RATE_LIMITER` trước khi công khai form.
- Cần kiểm thử trực tiếp trên thiết bị di động, gửi lead giả, xác minh dữ liệu Sheet staging và thử chặn truy cập dashboard bằng tài khoản không được phép.
