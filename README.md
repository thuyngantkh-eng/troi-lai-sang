# TRỜI LẠI SÁNG

## Quản trị từ điển

Trang chủ có nút **Quản trị thuật ngữ** hoặc mở `/glossary-admin.html`. Người quản trị đăng nhập bằng mật khẩu cấu hình phía máy chủ, sau đó có thể thêm, sửa, ẩn, xóa, nhập Excel và tải bản Excel sao lưu. Thay đổi được ghi vào Google Sheets; trang công khai tải dữ liệu mới khi được mở lại.

### Kết nối Google Sheets

1. Tạo Google Sheet và tab tên `Thuật ngữ`. Các cột theo thứ tự: `Thuật ngữ`, `Tiếng Anh`, `Chủ đề`, `Định nghĩa`, `Hiển thị`, `Ví dụ thực tế (Bối cảnh Việt Nam)`.
2. Trong Sheet, chọn **Tiện ích mở rộng → Apps Script**, dán nội dung từ [`google-apps-script/Code.gs`](./google-apps-script/Code.gs).
3. Trong Apps Script, vào **Project Settings → Script properties**, thêm `GLOSSARY_TOKEN` với một chuỗi ngẫu nhiên bí mật. Dùng cùng giá trị cho biến `GOOGLE_APPS_SCRIPT_TOKEN` ở bước sau. Có thể tạo chuỗi bằng `openssl rand -hex 32`.
4. Chọn **Deploy → New deployment → Web app**, chạy ứng dụng dưới tài khoản của bạn và cho phép truy cập **Anyone**. Sao chép URL Web App `/exec`.
5. Trong Vercel → Project → Settings → Environment Variables, cấu hình:
   - `GOOGLE_APPS_SCRIPT_URL`: URL Web App.
   - `GOOGLE_APPS_SCRIPT_TOKEN`: token ở bước 3.
   - `ADMIN_PASSWORD`: mật khẩu quản trị dài ít nhất 12 ký tự.
   - `ADMIN_SESSION_SECRET`: secret ngẫu nhiên dài ít nhất 32 ký tự; tạo bằng `openssl rand -base64 48`.
6. Redeploy project rồi mở `/glossary-admin.html` để đăng nhập và quản lý thuật ngữ.

URL Apps Script phục vụ dữ liệu công khai; token chỉ nằm ở máy chủ và không được đưa vào HTML. Đăng nhập quản trị dùng cookie `HttpOnly`, `SameSite=Strict`, thời hạn 8 giờ.

### Nhập và xuất Excel

Trang quản trị chấp nhận workbook `.xlsx`/`.xls` có các cột tiếng Việt. Nếu có hai tab `Thuật ngữ` và `Ví dụ thực tế VN`, ví dụ được ghép theo tên tiếng Anh hoặc tiếng Việt. Mặc định file được gộp vào danh sách; có thể chọn thay toàn bộ trước khi nhập. Nút **Tải Excel** xuất hai tab để sao lưu hoặc chỉnh sửa.

## Dữ liệu dự phòng và CMS nội dung

`glossary.json` là bản dữ liệu tĩnh dự phòng khi Google Sheets chưa kết nối. Có thể tạo bản tĩnh bằng `npm run build`; build kiểm tra dữ liệu và chép website vào `public`.

`/admin.html` là một CMS riêng cho nội dung dự án, không phải trang quản trị từ điển. Đồng bộ CMS đó với cơ sở dữ liệu PostgreSQL được cấu hình riêng theo các biến trong `.env.example`.
