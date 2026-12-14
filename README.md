# DMX – Landing page thu thập khách hàng điện máy

Bản mobile-first, không có giỏ hàng/thanh toán. Luồng: chọn danh mục → câu hỏi theo ngành hàng → thông tin liên hệ/địa chỉ → gửi yêu cầu. Backend: Cloudflare Pages Function → Google Apps Script → Google Sheets; Telegram thông báo là tùy chọn.

## 1) Chạy thử trên máy tính

- Mở `index.html` trực tiếp hoặc chạy một web server tĩnh (khuyến nghị).
- `config.js` dùng API cùng origin `/api/lead`. Khi chạy local không có Pages Functions, cần dùng Cloudflare Pages dev hoặc đặt `DEMO_MODE: true` để chỉ kiểm tra giao diện.
- Muốn kiểm tra backend: cài Node.js 20+, mở Terminal tại thư mục này, chạy `npm run check`.

## 2) Tạo Google Sheet

1. Tạo một Google Sheets mới, đặt tên ví dụ `DMX Leads`.
2. Sao chép ID nằm giữa `/d/` và `/edit` trong URL.
3. Vào https://script.google.com/ → New project.
4. Mở `google-apps-script/Code.gs`, sao chép toàn bộ nội dung vào `Code.gs`.
5. Trong Apps Script → Project Settings → Script Properties, thêm:
   - `SPREADSHEET_ID`: ID Google Sheets vừa tạo.
   - `TELEGRAM_BOT_TOKEN`: token bot (không bắt buộc).
   - `TELEGRAM_CHAT_ID`: chat ID/group ID (không bắt buộc).
6. Deploy → New deployment → loại Web app.
7. Execute as: Me. Who has access: Anyone (nếu tài khoản/Workspace cho phép). Cấp quyền truy cập Sheet khi được hỏi.
8. Deploy và sao chép URL có đuôi `/exec`.

## 3) Deploy lên Cloudflare Pages

1. Đăng nhập https://dash.cloudflare.com/.
2. Workers & Pages → Create → Pages → Direct Upload (hoặc kết nối Git repository).
3. Tải lên toàn bộ nội dung thư mục này. Giữ nguyên thư mục `functions/api/lead.js` để Cloudflare nhận diện Pages Function. Nếu Direct Upload không nhận Functions từ ZIP trong giao diện của bạn, kết nối Git repository để deploy project có thư mục `functions/`.
4. Vào Pages project → Settings → Variables and Secrets → Preview, thêm `GOOGLE_SCRIPT_URL` trỏ tới Apps Script STAGING dùng một Google Sheet kiểm thử riêng. Không trỏ Preview vào Sheet khách hàng thật.
5. Deploy lại.
6. Với Production, chỉ cấu hình `GOOGLE_SCRIPT_URL` trong môi trường Production sau khi duyệt và kiểm thử; không cần đưa URL Apps Script vào frontend.
7. Kiểm thử Preview bằng dữ liệu giả trên Sheet staging. Không dùng thông tin khách hàng thật.

**Quan trọng:** Không đưa `GOOGLE_SCRIPT_URL` bí mật (URL này cũng không phải khóa xác thực) hay Telegram token vào `config.js`. Telegram token chỉ lưu trong Script Properties. Apps Script web app phải cho phép Cloudflare gọi; chỉ cấp quyền truy cập cần thiết.

## 4) Cấu hình thương hiệu

- Thay hotline mẫu `1900000000` trong `index.html` và `config.js` bằng hotline thực tế.
- Thay chữ DMX và nội dung giới thiệu theo thương hiệu/đơn vị mà bạn có quyền sử dụng. Không dùng logo chính thức nếu chưa được phép.
- Rà soát thông báo quyền riêng tư, mục đích xử lý dữ liệu và thời hạn lưu dữ liệu trước khi thu thập thông tin khách hàng thật.

## 5) Địa chỉ

- Tỉnh/thành phố và xã/phường có ô tìm kiếm riêng, hỗ trợ tìm không dấu (ví dụ `ba dinh` tìm được `Phường Ba Đình`); kết quả chọn bằng cách chạm/click hoặc dùng phím mũi tên + Enter.
- Danh sách tỉnh/thành được tìm trên toàn quốc; danh sách xã/phường chỉ hiển thị sau khi chọn tỉnh và tự lọc theo tỉnh/thành đã chọn.
- Dữ liệu lựa chọn phải được chọn từ kết quả hợp lệ, không chấp nhận chuỗi tìm kiếm chưa chọn.
- Khách chỉ cần chọn tỉnh/thành phố; xã/phường và địa chỉ chi tiết là tùy chọn.
- Để giao diện gọn hơn, trường thôn/xóm/khu phố đã được bỏ khỏi form; backend vẫn giữ cột dữ liệu cũ và nhận giá trị rỗng.
- Danh mục gồm 34 tỉnh/thành và 3.321 xã/phường/đặc khu; dữ liệu hành chính tham chiếu theo văn bản có hiệu lực đến 20/09/2026, công bố 02/11/2026.
- Nguồn dữ liệu: Địa Chỉ Việt (https://diachiviet.com/du-lieu-mo/), giấy phép CC BY 4.0; dữ liệu được đối chiếu với danh mục mã tỉnh/thành do Cổng Thông tin Chính phủ công bố. Mã tỉnh dùng để liên kết danh sách xã, không suy luận cấp tỉnh từ nhãn trong bộ dữ liệu.
- Cần rà soát/cập nhật tệp JSON khi có nghị quyết hoặc danh mục mã hành chính mới.

## 6) Kiểm thử

Chạy `npm run check`. Bộ test tự động kiểm tra cú pháp JS và API: JSON lỗi, thiếu trường, số điện thoại sai, thiếu đồng ý, backend chưa cấu hình, honeypot, và luồng gọi Apps Script thành công giả lập.

Các kiểm tra tích hợp vẫn phải thực hiện trên môi trường của bạn: quyền Apps Script, ghi Google Sheets thật, Telegram thật, HTTPS/đường dẫn Cloudflare, kiểm thử trên iPhone/Android và quy trình xử lý dữ liệu. Bộ test tự động không thể chứng minh các tài khoản bên ngoài đã được cấu hình đúng.


## 7) Preview DMX Balanced v2 và dashboard chủ sở hữu

Nhánh triển khai: `feature/dmx-balanced-v2`. Cloudflare Pages tạo Preview từ nhánh nếu Git integration đang bật; không merge vào `main` và không deploy Production từ nhánh này.

### Biến môi trường Cloudflare Pages (Preview)

- `GOOGLE_SCRIPT_URL`: URL Web App Apps Script hiện dùng.
- `DMX_ADMIN_API_SECRET`: chuỗi bí mật dài, ngẫu nhiên; phải trùng với Script Property `DMX_ADMIN_API_SECRET` trong Apps Script.
- `CF_ACCESS_TEAM_DOMAIN`: tên miền team Cloudflare Access, ví dụ `ten-team.cloudflareaccess.com`.
- `CF_ACCESS_AUD`: Application Audience (AUD) Tag của ứng dụng Access bảo vệ DMX Admin.
- `DMX_ADMIN_EMAILS`: danh sách email chủ sở hữu được phép, phân cách bằng dấu phẩy.
- Tuỳ chọn `DMX_RATE_LIMITER`: Cloudflare Rate Limiting binding; nếu cấu hình, API lead sẽ dùng binding. Nếu chưa có binding, hãy tạo WAF Rate Limiting Rule trên Cloudflare cho đường dẫn `/api/lead` trước khi mở form công khai.

### Bật dashboard owner-only

1. Tạo Cloudflare Zero Trust Access Application loại Self-hosted, hostname Preview và path `/admin.html*` cùng `/api/admin/*` (hoặc bảo vệ toàn bộ hostname Preview).
2. Tạo policy Allow chỉ chứa email chủ sở hữu. Không dùng policy Allow Everyone.
3. Đặt các biến môi trường Preview nêu trên; không đặt secret vào `config.js` hay HTML.
4. Trong Apps Script → Project Settings → Script Properties, thêm `DMX_ADMIN_API_SECRET` cùng giá trị với Cloudflare.
5. Deploy phiên bản Apps Script đã cập nhật và kiểm tra quyền truy cập Google Sheet.
6. Mở `/admin.html` trên hostname Preview sau khi đăng nhập Cloudflare Access.

Các endpoint quản trị tự xác minh chữ ký JWT Cloudflare Access, audience, issuer, thời hạn và email allowlist; Apps Script còn kiểm tra secret dùng giữa máy chủ. Nếu thiếu cấu hình, dashboard sẽ từ chối truy cập thay vì mở dữ liệu công khai.

### Luồng gửi lead

Trình duyệt chỉ gọi `/api/lead`; Cloudflare Pages Function xác thực, giới hạn payload và chuyển tiếp tới Apps Script. Không gọi Apps Script trực tiếp từ trình duyệt. Dữ liệu mã tỉnh/xã được lưu bổ sung ở cột 19–20, giữ nguyên 18 cột cũ. Preview bắt buộc dùng Sheet staging; không dùng endpoint Production.
