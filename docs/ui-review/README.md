# Rà soát giao diện Ngày Mình Yêu

[Đối chiếu 7 cặp ảnh trước và sau, cùng 6 ảnh bổ sung](index.html)

## Phạm vi

Ứng dụng dùng Next.js 15, React 19, TypeScript, Tailwind và CSS riêng, với máy chủ Node tùy chỉnh. Playwright chạy Chrome trên Windows, bản development ở cổng 3010 và PostgreSQL thử nghiệm ở cổng 55449. Bản cổng 3000 và database chính được giữ nguyên. Các thao tác tạo dữ liệu, khóa PIN, tạo bản lưu và ghép đôi chỉ diễn ra trong môi trường thử nghiệm.

- **Trang chính /** gồm đăng nhập, đăng ký, khôi phục mật khẩu, tạo hồ sơ, lời mời, trang chủ sáng và tối, tin nhắn, tìm kiếm, lịch sử cuộc gọi, tệp chung, album, dòng thời gian, điều ước, lời nhắn, nhật ký, thư hẹn giờ, lịch chung và thùng rác.
- **Tài khoản** gồm hồ sơ, kết nối, giao diện, nhắc hẹn, lưu trữ, thiết bị, PIN và màn hình khóa. Các chức năng xóa dữ liệu thật không được kích hoạt.
- **Quản trị /admin** gồm chặn truy cập chưa đăng nhập, tổng quan, tài khoản, quản trị viên, tạm khóa, dung lượng, cặp đôi, báo cáo, nhật ký, hệ thống, cấu hình, bộ lọc và hộp thoại.
- **Trang phụ** gồm bản lưu chỉ đọc /archive, lỗi mở bản lưu, trang ngoại tuyến /offline.html và thử kết nối lại.

## Phát hiện và thay đổi

| Mức | Nguyên nhân và biểu hiện | Thay đổi |
| --- | --- | --- |
| Cao | Lịch sử cuộc gọi bị giới hạn chiều cao theo phần trăm trong hàng co giãn. Mở cùng tìm kiếm ở 720 × 380 làm vùng tin nhắn chỉ còn khoảng 24 px. | Tách lịch sử thành hộp thoại có cuộn riêng. Giữ nút mở lịch sử và tệp chung cùng hàng. |
| Cao | Thanh dưới cố định và nhiều công thức chiều cao cùng trừ khoảng trống cho bàn phím và điều hướng. | Dùng lưới có hàng điều hướng riêng, vùng làm việc cuộn độc lập, cập nhật chiều cao theo visualViewport và chừa vùng an toàn. |
| Cao | Bản development có hai nơi xử lý WebSocket. Chat có thể ngắt sau thông báo trực tuyến, trước khi nhận lịch sử. | Tách trình nghe tự động của Next trong development, chuyển tiếp kết nối cập nhật mã riêng. Giữ nguyên đường dẫn, xác thực và giao thức chat. Bỏ lần mở kết nối thừa khi React chạy lại effect. |
| Cao | Bộ đếm trang chủ tự nhảy xuống sau dòng nội dung đã được đặt cố định trong lưới. | Đặt rõ hàng cho lời chào, bộ đếm và hai cột nội dung. |
| Vừa | Các mục cuối thanh kỷ niệm nằm ngoài vùng nhìn thấy. | Hiển thị cả tám mục thành một hoặc hai hàng tùy chiều rộng. |
| Vừa | Hộp ảnh, cuộc gọi và biểu mẫu tự quản lý lớp phủ, bàn phím có thể mất tiêu điểm sau khi đóng. | Dùng dialog gốc của trình duyệt, trả tiêu điểm về nút mở khi còn trên trang. Cuộc gọi có nút kết thúc riêng để tránh gác máy khi bấm Escape. |
| Vừa | Mã dài, tên dài, bảng quản trị và nội dung bản lưu khó đọc trên màn hình nhỏ. | Cho phép xuống dòng, phân hàng lại trong thẻ tài khoản, cho phép chọn toàn bộ mã. Tăng vùng chạm và giữ tiêu đề của hộp thoại khi cuộn. |
| Vừa | Cột biểu đồ quá nhỏ khi có 30 ngày, màu chữ phụ và trạng thái focus chưa đồng nhất. | Cho biểu đồ cuộn theo chiều ngang, mở ở kỳ gần nhất, ghi ngày dưới cột. Dùng token màu, bán kính, khoảng cách, vùng chạm và trạng thái focus chung. |
| Thấp | Thiếu favicon gây lỗi 404, một số quy tắc CSS cũ ghi đè lẫn nhau. | Dùng biểu tượng sẵn có và gỡ quy tắc dư sau khi kiểm tra. Bổ sung trạng thái tải, rỗng, cảnh báo và giảm chuyển động. |

## Kết quả kiểm thử

- Quét **46 trạng thái × 21 khung nhìn** bằng Playwright. Đo chiều rộng tài liệu, khung và nội dung các phần tử, vị trí thanh soạn tin, trật tự bộ đếm, kiểm tra điểm bấm trên các thanh công cụ. Không còn trường hợp vi phạm các phép đo này ở lượt cuối. Không phải mọi nút đều được bấm ở từng kích thước.
- Kích thước CSS đã chạy gồm 320 × 568, 360 × 740, 375 × 667, 390 × 844, 414 × 896, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440, 568 × 320, 720 × 380, 844 × 390, 980 × 600, 981 × 620, 1081 × 650, 1152 × 720, 960 × 600 và 720 × 450.
- Kiểm tra thu phóng tương đương 125%, 150% và 200% bằng Chrome DevTools Protocol, điều chỉnh cả chiều rộng CSS và tỷ lệ điểm ảnh từ khung 1440 × 900. Đã thử trên đăng nhập, trang chủ, tin nhắn, kỷ niệm, tạo mới, quản trị và chi tiết tài khoản. Không điều khiển trực tiếp menu zoom của trình duyệt.
- Dữ liệu kiểm thử gồm danh sách rỗng, 52 tin nhắn, 52 nhật ký, 52 cuộc gọi với 50 mục gần nhất hiển thị, chuỗi dài không dấu cách, nhiều dòng quản trị và bản lưu chỉ đọc. Ảnh chụp có thể khác số lượng tài khoản do tạo và dọn tài khoản thử nghiệm giữa các lượt.
- Thử Tab qua trường nhập, tệp, ngày và nút lưu ở 320 × 440. Escape đóng hộp thoại và trả focus về nút Tạo mới. Kiểm tra PIN sai, bật, khóa, mở, tắt, thay đổi bộ lọc quản trị rồi tải lại. Đã mở hộp thoại tạm khóa, chọn thời hạn và hủy, nhập hạn mức rồi hủy ở 320 × 478.
- Hai phiên Chrome thử ghép đôi, nhắn tin, mất mạng và kết nối lại, vuốt trả lời, lịch sử cuộc gọi nhỡ, gọi thoại và video với camera và micro mô phỏng, ghi âm, WebM, ảnh, trình chiếu, bản nháp có ảnh, khôi phục từ thùng rác, ZIP và ngoại tuyến.
- Không ghi nhận lỗi JavaScript chưa xử lý trong lượt quét cuối. API trả 401 khi chưa đăng nhập và 423 khi đã khóa theo thiết kế. Không thay đổi cách xử lý xác thực để loại các mã này khỏi console.
- Đo một số cặp màu theo độ chói tương đối. Chữ chính trên nền sáng đạt 13,76:1, chữ phụ 6,40:1, màu chủ đạo trên nền hồng nhạt 6,01:1, màu nhấn tối 6,08:1, chữ phụ quản trị 5,77:1. Đây là kiểm tra mẫu. Chưa chứng nhận toàn bộ WCAG 2.2 AA.

| Kiểm tra kỹ thuật | Kết quả |
| --- | --- |
| TypeScript không phát sinh tệp | Đạt |
| Kiểm tra cú pháp server.cjs và git diff --check | Đạt |
| npm test | 4/4 nhóm đạt trên bản sao dùng cổng 3010, gồm phân quyền, WebSocket và tệp, proxy HTTPS giả lập, không gian hai người |
| npm run build | Đạt trên bản sao riêng, Prisma Client tạo thành công, Next tạo 8/8 trang tĩnh. Lần thử đầu thiếu Prisma cục bộ trong bản sao, đã dừng tác vụ tự cài và dùng lại Prisma đã có. |
| Lint | Không có script lint hoặc bộ ESLint cục bộ riêng. Next hoàn tất bước kiểm tra trong build. |

## Tệp sửa trong đợt này

- app/layout.tsx, app/ui.tsx, app/system.css, app/style.css và app/studio.css cho viewport, dialog, loading, điều hướng, biểu mẫu, nút, thẻ và bố cục dùng chung.
- app/page.tsx, app/counter.tsx, app/features.tsx, app/chat.tsx và app/call.tsx cho giao diện người dùng.
- app/admin/page.tsx, app/admin/panels.tsx và app/admin/admin.css cho quản trị.
- app/archive/page.tsx và public/offline.html cho trang phụ.
- server.cjs cho phân luồng nâng cấp kết nối trong development.
- docs/ui-review/ cho báo cáo và ảnh chụp. Không thêm thư viện, sửa API, schema, mã xác thực hoặc dữ liệu thật.

## Giới hạn

Chưa thử trực tiếp iPhone có tai thỏ, bàn phím ảo iOS và Android, Safari, Firefox, trình đọc màn hình hoặc cuộc gọi qua mạng Internet thực. Nền ảnh do người dùng chọn có thể làm thay đổi tương phản. Email, thông báo đẩy, sao lưu tự động và môi trường tên miền thật nằm ngoài lượt kiểm tra này. Không triển khai production.
