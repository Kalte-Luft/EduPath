# EduPath

Demo Android cho người học và giảng viên trên Expo Go, dùng Supabase cho tài khoản, dữ liệu khóa học và hoạt động học.

## Chạy demo

1. Giữ cấu hình Expo và lockfile hiện tại. Nếu chưa có thư mục `node_modules`, chạy `npm ci`.
2. Kiểm tra `.env` có `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` của project `kyankpfoparmuufgdabl`. Ứng dụng chỉ đọc hai biến công khai này.
3. Chạy `npx expo start`, sau đó mở dự án trong Expo Go trên Android.
4. Dùng cặp `LEARNER_EMAIL` / `LEARNER_PASSWORD` hoặc `INSTRUCTOR_EMAIL` / `INSTRUCTOR_PASSWORD` trong `~/.config/edupath/demo.env`. Tài khoản học viên đi qua thiết lập học tập mỗi lần đăng nhập. Tài khoản giảng viên vào thẳng Instructor Overview.

Luồng học viên dễ trình diễn là mở khóa Python đang học, hoàn thành một bài, làm bài tập, xem kết quả rồi mở Inbox. Có thể mua khóa English bằng thanh toán mô phỏng để mở bài nghe và bài luyện nói. Luồng giảng viên gồm chỉnh sửa hoặc xuất bản khóa học, chấm bài của Lucas, gửi thông báo và xem sổ doanh thu. Các giao dịch trong app đều là mô phỏng.

## Dữ liệu và reset

Xem trạng thái triển khai, cách cấp tài khoản và hướng dẫn reset trong [Supabase Access](docs/SUPABASE_ACCESS.md). Xem giới hạn demo trong [Demo Limitations](docs/DEMO_LIMITATIONS.md).
