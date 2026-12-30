# Ngày Mình Yêu · Đánh giá giao diện ngày 30/12/2026

[Đối chiếu 14 cặp ảnh chụp Chrome](index.html)

## Định hướng

Cặp đôi thường mở ứng dụng để trò chuyện, xem số ngày bên nhau, ghi lại một kỷ niệm hoặc xem lịch. Giữ ảnh bìa, màu rượu vang và Lora cho tiêu đề cá nhân. Dùng Be Vietnam Pro cho thao tác, biểu mẫu và dữ liệu. Khu vực quản trị ưu tiên so sánh số liệu, tìm tài khoản và chuyển mục.

Ảnh và cách phân nhóm trên [Airbnb](https://news.airbnb.com/product-releases/airbnb-2025-summer-release) phù hợp nhất với phần cá nhân. Tham khảo [Apple](https://developer.apple.com/design/human-interface-guidelines/typography) cho độ đậm chữ, [Notion](https://www.notion.com/help/navigate-with-the-sidebar) cho điều hướng bên và [Figma](https://www.figma.com/blog/making-the-move-to-ui3-a-guide-to-figmas-next-chapter/) cho cách đặt thao tác gần nội dung. Đối chiếu mật độ quản trị với [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui), cách tổ chức thành phần với [Stripe](https://docs.stripe.com/stripe-apps/design) và [Geist](https://vercel.com/geist/introduction).

## Phát hiện và xử lý

| Mức | Hiện tượng và nguyên nhân | Thay đổi |
|---|---|---|
| Cao | Khung ảnh tối thiểu 215px và khoảng cách lớn đẩy nút đăng nhập ra dưới mép 320×568 | Thu chiều cao ảnh theo viewport, rút gọn chữ và khoảng cách. Ảnh cuối hiển thị cả Đăng ký |
| Cao | Tất cả chỉ xóa danh mục, vẫn lọc theo yêu thích | Bỏ cả hai điều kiện khi chọn Tất cả. Nút Xóa bộ lọc còn đặt lại từ khóa, tháng và năm |
| Vừa | Tám mục Kỷ niệm đặt ngang chiếm hai hàng trên điện thoại, rộng hơn nội dung trên máy tính | Dùng bộ chọn ở chiều rộng đến 600px, lưới trên tablet và cột bên từ 981px |
| Vừa | Mười mục quản trị co chữ nhỏ trên điện thoại | Dùng bộ chọn hệ thống tới 1080px. Căn trái, chia nhóm trên desktop |
| Vừa | Hành động nhanh nằm sau danh sách nhắc có độ dài thay đổi | Đặt thanh thêm ảnh, viết nhật ký, tạo lịch ngay sau ảnh bìa |
| Vừa | Thông báo trống giống nhau giữa các mục, khó phân biệt do bộ lọc | Viết riêng cho từng mục, hiển thị cách xóa lọc khi thích hợp |
| Nhẹ | Nhiều khung và màu cạnh tranh, biểu tượng lặp | Gộp chỉ số quản trị, giản lược khung tài khoản, nền chat, nhãn trang đăng nhập và hiệu ứng trái tim |
| Nhẹ | Hai định dạng tải bản lưu không nằm cùng nhóm | Nhóm liên kết, cho phép xuống hàng |

Vòng hai dựa trên ảnh 320px và 1440px. Thu thêm phần đếm ngày, thay lưới Kỷ niệm trên điện thoại bằng SectionPicker dùng chung, sửa lưới bên quản trị bị căn giữa do quy tắc nav toàn cục.

## Phạm vi và bằng chứng

- Layout chung và / gồm đăng nhập, đăng ký, khôi phục, hồ sơ, mời ghép đôi, trang chủ, sáng tối, trò chuyện, tìm tin, lịch sử gọi, album, dòng thời gian, điều ước, lời nhắn, nhật ký, thư hẹn giờ, lịch chung, thùng rác, hộp tạo, năm mục tài khoản, khóa và mở PIN.
- /admin gồm từ chối truy cập, tổng quan, tài khoản, chi tiết, quản trị viên, tạm khóa, dung lượng, cặp đôi, báo cáo, đổi kỳ, nhật ký, hệ thống, cấu hình và hộp chỉnh cấu hình. /archive gồm lỗi và bản lưu có dữ liệu. Mở trực tiếp /offline.html.
- Next dev chụp trước, hai vòng build riêng chụp sau. Dùng PostgreSQL QA 55449, tài khoản thử và dữ liệu kiểm thử qua API và Prisma, không dùng dữ liệu chính. Có trường hợp trống, chuỗi dài không khoảng trắng, 52 nhật ký và 52 cuộc gọi.
- Playwright Chrome chạy 46 trạng thái × 21 viewport. Chiều rộng 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920, 2560, thêm 568×320, 720×380, 844×390, 980×600, 981×620, 1081×650, 1152×720, 960×600, 720×450. Edge chạy 46 trạng thái × 4 viewport ở 320, 390, 1024, 1440.
- Không phát hiện tràn ngang toàn trang, tràn các phần tử đã dò, vùng soạn tin bị cắt hoặc tâm nút bị che tại các nhóm kiểm tra. Có loại trừ vùng cuộn nội bộ, tệp, nội dung chủ đích rút gọn. Thao tác chuyển cả 8 mục kỷ niệm và 10 mục quản trị bằng bộ chọn, xóa bộ lọc, đóng hộp bằng Escape. Không phải mọi thao tác đều được lặp ở từng kích thước.
- Không ghi nhận pageerror. Console ghi HTTP 423 khi chủ động khóa PIN, mở lại thành công. Bộ ghi bỏ qua thông báo 401 và 403 khi chưa đăng nhập.
- TypeScript tsc --noEmit đạt. next build đạt sau khi giải phóng bộ nhớ của máy chủ thử. npm test đạt 4/4 với bản sao kiểm thử đổi cổng 3000 thành 3015. Không có script lint riêng.
- Chưa xác minh Safari, iOS thật, bàn phím ảo, cài đặt PWA, zoom trình duyệt thật, trình đọc màn hình, toàn bộ tương phản WCAG AA, Core Web Vitals hoặc luồng gọi qua Internet. Không chạy thao tác phá hủy trên dữ liệu thật. Không triển khai.

## Đánh giá nội bộ

| Tiêu chí | /10 | Cơ sở |
|---|---:|---|
| Phân cấp thị giác | 9 | Nút đăng nhập và đăng ký cùng xuất hiện ở 320×568 |
| Cân bằng bố cục | 8 | Cột bên và nội dung thẳng hàng, trang album trống trên desktop còn nhiều khoảng trắng |
| Typography | 8 | Hai họ chữ hiển thị tiếng Việt, chữ phụ nhỏ ở 320px |
| Hài hòa màu | 8 | Giảm nền màu thẻ quản trị, chưa đo mọi màu tùy chọn |
| Nhất quán | 8 | Chung bộ chọn, bán kính và vùng chạm. Một số quy tắc CSS cũ còn chồng nhau |
| Chuyên nghiệp | 8 | Tác vụ và bảng rõ hơn, chưa có thử nghiệm với quản trị viên thật |
| Bản sắc | 8 | Giữ ảnh bìa và sắc thương hiệu, chưa đánh giá với ảnh cá nhân đa dạng |
| UX | 8 | Xóa lọc và chuyển mục hoạt động. Bộ chọn nhỏ cần thêm một thao tác |
| Di động | 8 | Đã kiểm tra dọc ngang trên Chromium, thiếu thiết bị thật |
| Accessibility | 7 | Có nhãn, trạng thái chọn, Escape. Thiếu đánh giá công nghệ hỗ trợ |
| Responsive | 9 | 1.150 lượt kiểm tra trạng thái và kích thước qua hai trình duyệt cùng engine |
| Hiệu năng | 7 | JS tải lần đầu khoảng 130 kB ở trang chính. Chưa đo tốc độ trên máy yếu |
| Tính tự nhiên | 8 | Bỏ biểu tượng lặp, giảm thẻ và dùng thông báo theo ngữ cảnh. Đây là nhận xét thiết kế |

## Tệp thay đổi trong vòng này

- app/page.tsx, app/ui.tsx, app/chat.tsx, app/archive/page.tsx
- app/admin/page.tsx, app/admin/admin.css
- app/style.css, app/studio.css, app/system.css, public/offline.html
- docs/ui-review/atelier/ gồm báo cáo, trang đối chiếu và 28 ảnh.
