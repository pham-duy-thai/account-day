# Ngày Mình Yêu

## Truy cập qua thaipham.vannv.online

Bản local dùng APP_ORIGIN=http://localhost:3000 và PUBLIC_ORIGIN=https://thaipham.vannv.online. Đặt cả hai biến thành https://thaipham.vannv.online trên máy chủ chỉ phục vụ tên miền công khai. Đầu proxy phải chuyển tiếp Host của tên miền và Origin nguyên bản cho /api, /chat-file và WebSocket /chat. Không cache các đường dẫn này.

- Nếu dùng Cloudflare Tunnel trên cùng máy, cấu hình public hostname thaipham.vannv.online tới dịch vụ HTTP http://127.0.0.1:3000, giữ nguyên Host. Kiểm tra bản ghi hiện có trước khi thay đổi. Không mở cổng PostgreSQL.
- Nếu dùng VPS, Caddyfile trong dự án dành cho Caddy chạy trên máy chủ cùng ứng dụng. Cần định tuyến DNS tới đúng máy chủ, có kết nối tới cổng 80 và 443, và kiểm tra chứng chỉ TLS.
- npm test chạy trên localhost với cấu hình local. domain.test.mjs mô phỏng proxy qua loopback, kiểm tra cookie Secure, Host, Origin, tải tệp và WebSocket. Kiểm tra thật từ mạng bên ngoài sau khi cấu hình proxy.


Mở http://localhost:3000 trên máy đang chạy. Đăng ký tài khoản đầu tiên với ô mã mời trống, điền hồ sơ và lưu. Trong Tài khoản → Kết nối người ấy, tạo mã mời rồi gửi riêng cho người thứ hai. Người đó nhập mã khi đăng ký hoặc chọn nhập mã tại mục Kết nối người ấy nếu đã có tài khoản riêng. Mã dùng một lần trong 24 giờ. Hai thành viên đều có thể thay đổi hồ sơ và xóa nội dung chung.

Bộ đếm tính số ngày trọn vẹn từ 00 giờ UTC+7. Kỷ niệm 29/2 chuyển sang 28/2 trong năm thường. Dữ liệu chung được đọc lại khi trở về trang, khi có mạng trở lại và mỗi 30 giây khi trang hiển thị. Trong lúc chờ ghép đôi sau khi tạo mã mời, trang kiểm tra số thành viên mỗi 3 giây. Màu và chế độ tối được lưu theo trình duyệt. Ảnh JPG, PNG, WebP tối đa 6 MB mỗi tệp (album tối đa 10 ảnh, tổng 12 MB mỗi lần) được chuyển thành WebP và lưu trong PostgreSQL.

## Tin nhắn riêng

Trên điện thoại, thanh dưới cùng gồm Trang chủ, Tin nhắn, Kỷ niệm và Tài khoản. Phòng chat mở sau khi ghép đôi thành công. Các lời nhắn cũ vẫn ở Kỷ niệm.

- Dùng nút ảnh để gửi JPG, PNG, WebP, MP4 hoặc WebM tối đa 12 MB. Ghi âm tự dừng sau hai phút. Nghe lại rồi bấm gửi hoặc hủy. Bấm dấu × để hủy trước khi gửi. Trình duyệt cần hỗ trợ MediaRecorder, cấp quyền micrô và sử dụng HTTPS hoặc localhost. Khả năng phát phụ thuộc codec của thiết bị, máy chủ không chuyển mã video hay âm thanh.
- Dấu ba chấm mở các thao tác trả lời, thả cảm xúc, ghim, sửa văn bản của mình hoặc thu hồi. Chọn lại cùng cảm xúc để gỡ. Khi thu hồi, máy chủ xóa tệp và nội dung gốc. Bản đã tải xuống trên thiết bị khác vẫn có thể tồn tại.
- Kính lúp tìm nội dung văn bản trong lịch sử. Nút ghim lọc tin đã ghim. Trạng thái đã gửi xuất hiện khi máy chủ lưu tin, đã xem khi người nhận mở cuộc trò chuyện ở cuối danh sách trong cửa sổ đang hoạt động.
- Nhấn chuông để bật thông báo cho trình duyệt hiện tại. Web Push chỉ gửi tín hiệu trống. Thiết bị hiển thị thông báo chung. Trình duyệt chưa đăng ký được Push có thể dùng thông báo trong lúc mở trang.

## Khởi động lại trên máy Windows hiện tại

Giữ nguyên .env và .local/db. Khởi động và dừng PostgreSQL bằng cùng tài khoản Windows có quyền ghi thư mục dữ liệu. Nếu bị báo lỗi postmaster.pid, kiểm tra tiến trình và quyền của tài khoản trước khi khởi động lại. Chạy từ thư mục dự án sau khi khởi động lại máy.

~~~powershell
Start-Process -WindowStyle Hidden -FilePath 'C:\Program Files\PostgreSQL\19\bin\postgres.exe' -ArgumentList '-D .local/db -p 55439 -h 127.0.0.1' -RedirectStandardError .local/pg.log
npm.cmd start -- -H 127.0.0.1
~~~

Dùng đúng tên localhost trong trình duyệt để khớp Origin. Dừng web bằng Ctrl+C và dừng cụm riêng bằng lệnh sau.

~~~powershell
& 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe' -D .local/db stop -m fast
~~~

## Cài mới

Dùng Node.js 24, npm và PostgreSQL. Tạo database trống riêng và tài khoản sở hữu schema. Sao chép .env.example thành .env rồi đặt DATABASE_URL với mật khẩu đã mã hóa URL. APP_ORIGIN phải khớp địa chỉ web, không có dấu / cuối.

~~~sh
npm install --include=optional
node setup-push.cjs
node backup.cjs init
npx prisma db push
npm run dev
~~~

Chạy npm test từ terminal khác khi web đang chạy ở localhost cổng 3000 và dùng cùng database thử nghiệm. Bộ kiểm thử dùng dữ liệu tạm để kiểm tra ngày mở thư và dọn thùng rác quá hạn trong phạm vi cặp đôi thử nghiệm. Các kiểm thử tạo tài khoản tạm, kiểm tra phiên, mã mời, ảnh, hồ sơ, các mục chung và quyền truy cập chéo rồi dọn dữ liệu.

## Triển khai máy chủ

1. Chép mã nguồn, bỏ qua .env, .local, node_modules và .next. Cấu hình DATABASE_URL riêng và APP_ORIGIN dạng https://thaipham.vannv.online trên máy chủ.
2. Cài trực tiếp trên hệ điều hành đích. Lockfile được tạo ngoại tuyến trên Windows. Với Linux hãy dùng thư mục sạch, bỏ qua lockfile Windows khi cài lần đầu để npm lấy đúng thư viện native của Sharp và Next rồi lưu lockfile mới.
3. Chạy các lệnh sau cho database mới. Với database đã có dữ liệu, sao lưu và duyệt thay đổi schema trước khi cập nhật.

~~~sh
npm install --include=optional
npx prisma db push
npm run build
npm start -- -H 127.0.0.1 -p 3000
~~~

4. Dùng systemd để chạy lệnh start với tài khoản riêng, WorkingDirectory trỏ tới dự án và Restart=on-failure. Đặt reverse proxy HTTPS phía trước. Ví dụ Caddyfile khi DNS đã trỏ tới máy chủ.

~~~
thaipham.vannv.online {
  request_body {
    max_size 13MB
  }
  reverse_proxy 127.0.0.1:3000
}
~~~

5. Giới hạn tần suất theo IP tại proxy, giới hạn truy cập PostgreSQL, sao lưu bằng pg_dump và kiểm tra khôi phục định kỳ. Tạo hai tài khoản thử trên staging để kiểm tra trước khi dùng dữ liệu thật. Ứng dụng giới hạn đăng nhập theo email trong từng tiến trình, hỗ trợ khôi phục bằng mã dự phòng hoặc email đã xác thực. Phiên tồn tại 30 ngày. Mật khẩu được băm bằng scrypt. Nội dung và ảnh không có mã hóa đầu cuối.

## Vận hành WebSocket

Sau khi cập nhật từ bản trước, sao lưu và chạy npx prisma db push để thêm Message và ChatFile. Dừng ứng dụng trước khi tạo lại Prisma Client trên Windows. Dùng npm run dev hoặc npm start để chạy server.cjs. Chạy next start trực tiếp sẽ bỏ qua máy chủ chat.

Máy chủ dùng WebSocket tại /chat và HTTP tại /chat-file trên cùng cổng với Next.js. Dùng một tiến trình Node chạy liên tục vì danh sách kết nối nằm trong bộ nhớ. Caddy chuyển tiếp WebSocket qua reverse_proxy. Với Nginx, đặt các dòng sau bên trong location / và dùng HTTPS với APP_ORIGIN chính xác.

~~~nginx
proxy_pass http://127.0.0.1:3000;
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
proxy_read_timeout 90s;
client_max_body_size 13m;
~~~

Trình duyệt lấy lịch sử văn bản và thông tin tệp khi kết nối lại, hiển thị 40 tin gần nhất trước. Máy chủ thực hiện phân trang và tìm kiếm. Cần tính dung lượng tệp trong kế hoạch sao lưu PostgreSQL.

## Mã nguồn

- app/page.tsx chứa các màn hình và bộ đếm.
- app/style.css và app/scene.tsx định nghĩa giao diện và minh họa.
- app/api/route.ts xử lý GET /api, GET /api?photo=... và POST /api theo trường op trong FormData.
- prisma/schema.prisma định nghĩa bảng và ràng buộc thành viên.
- test.mjs chứa kiểm thử tích hợp.
- server.cjs quản lý phòng chat và tệp. WebSocket dùng gói ws độc lập.
- app/chat.tsx và public/notify.js xử lý trò chuyện và thông báo.
- chat.test.mjs kiểm tra WebSocket với hai cặp độc lập, quyền truy cập, tin nhắn, đồng bộ, đăng xuất và tải từng phần ảnh.

## Tính năng 2.0 và quyền riêng tư

- Trang chủ hiển thị tâm trạng theo ngày Việt Nam, ảnh cũ cùng ngày, lịch hẹn và thống kê thật. Các nút Nhớ, Ôm và Tặng hoa gửi trực tiếp một tin vào phòng.
- Trong Kỷ niệm, vuốt ngang danh mục để mở Nhật ký, Thư hẹn giờ, Lịch chung và Thùng rác. Thư khóa đến 00 giờ UTC+7. Máy chủ không trả nội dung trước ngày mở. Quản trị viên database vẫn có thể đọc dữ liệu lưu trữ.
- Mục chuyển vào thùng rác được giữ 30 ngày. Máy chủ kiểm tra dọn mục đã hết hạn mỗi giờ, tối đa 200 mục mỗi lượt, kèm ảnh của các mục đó. Dữ liệu trong các bản sao lưu đã tạo có vòng đời riêng.
- Tài khoản cho phép hủy mã mời, quản lý phiên, đổi mật khẩu và tạo mã khôi phục một lần. Cất mã ngoài thiết bị. Đặt lại mật khẩu sẽ kết thúc toàn bộ phiên. Tạo mã mới hoặc đổi mật khẩu vô hiệu hóa mã trước.
- Nếu có sẵn tài khoản riêng, vào Tài khoản để tham gia bằng mã mời. Khi hủy liên kết phải nhập mật khẩu. Mỗi người nhận không gian mới trống và cả hai giữ quyền đọc lịch sử đã lưu. Người mới không được cấp quyền vào kho cũ. Bản xuất JSON gồm thông tin văn bản. Tệp đính kèm lưu riêng trong PostgreSQL. Bản lưu cũ có thể tải từng tệp chat.
- Không dùng chung tài khoản trình duyệt giữa nhiều người. Sau khi đăng xuất hãy đóng các thẻ lưu trữ đã mở. Dữ liệu đã tải về nằm ngoài khả năng thu hồi của ứng dụng.

## Cài PWA, thông báo và cuộc gọi

1. Đặt APP_ORIGIN trùng tên miền HTTPS, ví dụ https://thaipham.vannv.online. Cài PWA bằng trình duyệt hoặc dùng Chia sẻ → Thêm vào màn hình chính trên iPhone. Bật tùy chọn ngoại tuyến trong Tài khoản nếu đồng ý lưu ngày bắt đầu trên máy. Service worker chỉ lưu trang ngoại tuyến và biểu tượng. Khi mất mạng hãy mở lại trang chủ để xem số ngày.
2. Chạy node setup-push.cjs một lần và giữ VAPID_KEY riêng cho máy chủ. Đặt VAPID_CONTACT là địa chỉ mailto: có thật. Nhấn chuông ở phòng chat trên từng thiết bị sau khi đăng nhập. Quyền thông báo gắn với phiên đăng nhập. Máy chủ hỗ trợ endpoint FCM, Mozilla và Apple đã khai báo trong push.cjs. Cần kết nối Internet tới nhà cung cấp Push. Không gửi dữ liệu tin nhắn trong yêu cầu Push.
3. Cuộc gọi dùng WebRTC khi cả hai đang kết nối. Bên nhận chủ động trả lời trước khi máy xin quyền micrô hoặc camera. Đặt ICE_SERVERS thành mảng JSON cấu hình RTCIceServer để gọi giữa các mạng khác nhau. Nên sử dụng TURN với thông tin xác thực ngắn hạn vì cấu hình ICE được gửi đến trình duyệt người dùng. Mặc định danh sách trống, phù hợp thử trong mạng nội bộ.
4. Để bật xác thực email, đặt MAIL_WEBHOOK thành URL HTTPS của dịch vụ gửi thư do bạn kiểm soát và MAIL_TOKEN thành token riêng. Máy chủ gửi POST JSON gồm to, subject, text với Authorization Bearer và yêu cầu HTTP 2xx. Mã dùng một lần trong 10 phút. Khi bật, tài khoản mới bắt buộc xác minh email. Tài khoản cũ cần xác minh trong Tài khoản trước khi khôi phục bằng email. Không đặt webhook khi chạy bộ kiểm thử local.
5. Chỉ đặt TRUST_PROXY=1 khi proxy tại 127.0.0.1 ghi đè X-Real-IP bằng IP máy khách thực và đã chặn truy cập trực tiếp. Nếu không, giới hạn theo IP sẽ áp dụng chung cho lưu lượng đi qua proxy.

## Sao lưu, phục hồi

Đặt PG_DUMP là đường dẫn pg_dump tương thích phiên bản PostgreSQL. Chạy node backup.cjs init để tạo BACKUP_KEY nếu chưa có. Lưu khóa ở nơi an toàn tách khỏi máy chủ. Mất khóa sẽ không thể đọc bản sao. AUTO_BACKUP=1 kiểm tra khi khởi động và mỗi giờ, lưu tối đa một bản tự động cho mỗi ngày UTC trong khi web chạy. Dùng node backup.cjs để lưu thủ công. Mặc định lưu dưới .local/backups với AES-256-GCM. Các bản sao không tự xóa. Theo dõi dung lượng và sao chép tệp .enc sang nơi lưu trữ khác.

Khôi phục vào database trống riêng biệt, kiểm tra trước khi chuyển DATABASE_URL. Tệp .dump đã giải mã chứa dữ liệu riêng tư và phải được bảo vệ.

~~~sh
node backup.cjs decrypt duong-dan-ban-sao.enc restored.dump
pg_restore --list restored.dump
pg_restore --exit-on-error --no-owner -d love_restore restored.dump
~~~

## Docker Compose cho máy chủ mới

Compose tạo PostgreSQL 15 riêng trên volume mới, không tự nhập dữ liệu từ cụm Windows. Dùng phiên bản PostgreSQL bằng hoặc mới hơn nguồn khi di chuyển database. Dockerfile cài dependencies Linux từ package.json. Tạo .env từ .env.example, đặt DB_PASSWORD ngẫu nhiên dài chỉ gồm chữ và số, cấu hình APP_ORIGIN và các khóa riêng. Để chạy hai lệnh khởi tạo khóa bên ngoài container cần Node.js và npm install. Sau đó chạy các lệnh trong thư mục dự án.

~~~sh
docker compose build
docker compose up -d db
docker compose run --rm web npx prisma db push
docker compose up -d web
docker compose logs --tail 50 web
~~~

Cổng 3000 chỉ mở tại loopback. Dùng reverse proxy HTTPS như trên. Dữ liệu và bản sao lưu nằm trên hai volume database và backups. Không dùng lệnh xóa volume khi cập nhật. Để triển khai bản nâng cấp, sao lưu trước, xem xét thay đổi schema và build lại web.

## Tiện ích cho hai người

- Trong Tài khoản, đặt ngày sinh từng người ở hồ sơ. Mục Hình nền chat và lời nhắc cho phép chọn màu hoặc ảnh album và đặt khoảng nhắc từ 0 đến 14 ngày. Mặc định trang chủ nhắc trước 7 ngày theo UTC+7, bao gồm sinh nhật, ngày yêu hằng năm, các mốc 100/200/500/1.000 ngày và lịch hẹn. Ngày 29/2 được nhắc vào 28/2 trong năm thường. Tùy chọn lưu trên trình duyệt. Không cần bật thông báo đẩy.
- Mở Lịch sử cuộc gọi trong Tin nhắn để xem 50 cuộc gần nhất kể từ khi cập nhật, gồm cuộc gọi đến, đi, nhỡ, từ chối và thời lượng từ lúc nhận. Không ghi âm cuộc gọi. Vuốt ngang bong bóng sang trái hoặc phải để trả lời.
- Đặt PIN 6 chữ số cho phiên trên thiết bị hiện tại. Bật PIN sẽ tắt lưu ngày yêu ngoại tuyến. Bấm ổ khóa để khóa ngay. Sau khoảng 5 phút không hoạt động, phiên cần PIN để mở lại. Sau 5 lần sai phải đăng xuất và đăng nhập bằng mật khẩu. PIN không thay thế mật khẩu và không mã hóa tệp đã tải.
- Dung lượng hiển thị số byte của ảnh và tệp chat trong không gian hiện tại, gồm cả ảnh đã chuyển vào thùng rác. Dọn thùng rác xóa vĩnh viễn tất cả mục đã bỏ của cả hai. Tệp trò chuyện của mình có thể thu hồi trong phòng chat.
- Tải ZIP của không gian hiện tại trong Tài khoản. Mỗi bản lưu cũ có liên kết ZIP riêng. data.json chứa hồ sơ, các mục, tin nhắn và lịch sử cuộc gọi. Ghép ID ảnh với photos/ và ID tin nhắn với chat/. Tệp ZIP gồm cả mục còn trong thùng rác. Thư chưa tới ngày mở được ẩn nội dung. Bảo vệ tệp đã tải vì ZIP không được mã hóa.
- Xóa tài khoản yêu cầu xác nhận email và mật khẩu. Dữ liệu riêng không còn người truy cập sẽ bị xóa. Người còn lại cần đăng nhập lại, nhận không gian mới trống và có quyền đọc bản lưu chung. Bản sao lưu hệ thống có vòng đời riêng.
- Khi nâng cấp, cài phụ thuộc mới yazl, sao lưu database và kiểm tra thay đổi Prisma trước khi chạy npx prisma db push và npm run build. Phiên bản này thêm CallLog và các trường khóa phiên.


Mở PowerShell và chạy:

cd D:\BVMinhAn\accountday

Khởi động database:

Start-Process -WindowStyle Hidden -FilePath "C:\Program Files\PostgreSQL\19\bin\postgres.exe" -ArgumentList "-D .local/db -p 55439 -h 127.0.0.1"

Khởi động website:

npm.cmd start -- -H 127.0.0.1

Sau đó mở lại http://localhost:3000.
## Quản trị nhiều cặp đôi

Đăng nhập tại / rồi mở /admin hoặc vào Tài khoản → Quản trị hệ thống. Để khởi tạo quyền lần đầu trên một database mới, đăng ký tài khoản của bạn rồi dùng npm run admin từ terminal tin cậy trên máy chạy database ứng dụng. Kiểm tra đúng email đã đăng ký và đăng nhập lại. Lệnh chỉ chạy khi chưa có quản trị viên hoạt động. Không tự động cấp quyền cho người đăng ký đầu tiên.

Quản trị viên xem email, người ghép đôi, mã không gian, trạng thái, số phiên và dung lượng tệp. Số phiên còn hiệu lực có thể bao gồm thiết bị đang ngoại tuyến. Dung lượng tệp chung bao gồm ảnh và tệp chat, tổng có cả bản lưu. Quyền quản trị không cấp quyền xem nội dung riêng tư của không gian khác.

Mở Chi tiết để đăng xuất thiết bị, tạm khóa, mở khóa hoặc thay đổi vai trò. Xác nhận bằng mật khẩu của quản trị viên đang đăng nhập. Thay đổi quyền kết thúc các phiên của tài khoản đích. Không thể tự hạ quyền hoặc khóa chính mình. Muốn xóa tài khoản quản trị, phải có quản trị viên khác thu hồi vai trò trước.

### Kiểm tra sau cập nhật

- Tại Kỷ niệm, chọn Tạo mới, nhập nội dung rồi đóng cửa sổ. Mở lại bằng Tiếp tục bản nháp. Bản nháp tạo mới, gồm cả ảnh đã chọn, nằm trong bộ nhớ của tab và mất khi tải lại trang hoặc đăng xuất.
- Tại Tài khoản → Bảo mật và thiết bị, bật PIN và thử Khóa ngay. Trong Tin nhắn, mở Lịch sử cuộc gọi để đánh dấu đã xem các cuộc nhỡ. Tệp chung liệt kê ảnh, âm thanh và video trong cuộc trò chuyện.
- Trong quản trị, mục Cấu hình đặt hạn mức cho không gian mới. Mục Dung lượng cho phép đổi riêng từng không gian. Mức 0 là không giới hạn, 1 MB bằng 1.000.000 byte. Hạ hạn mức không xóa các tệp đã có.
- Báo cáo dùng giờ Việt Nam và chỉ tính các bản ghi còn lưu có ngày đăng ký hoặc ngày ghép đôi. Trạng thái trực tuyến dựa vào hoạt động trong 75 giây gần đây của tài khoản có phiên hợp lệ. Nhật ký hiển thị 100 thao tác gần nhất. Excel chứa dữ liệu cá nhân, cần lưu ở nơi chỉ quản trị viên được phép truy cập.

## Giao diện và tài nguyên

Trang đăng nhập và bìa mặc định dùng [ảnh của Edgar Chaparro](https://unsplash.com/photos/uXWwD_KKKBM) theo [giấy phép Unsplash](https://unsplash.com/license). Khi có ảnh bìa cá nhân, trang chủ ưu tiên ảnh của cặp đôi. Phông [Be Vietnam Pro](https://fontsource.org/fonts/be-vietnam-pro) và [Lora](https://fontsource.org/fonts/lora) được lưu trong public/fonts cùng giấy phép OFL. Trình duyệt không cần gọi dịch vụ phông chữ hoặc ảnh bên ngoài.
