# Kosumi App — Tài liệu

## Trạng thái

App đã chạy trên server (dữ liệu demo). Đang ở giai đoạn phát triển tính năng (Phase 3+). Lộ trình hiện tại:

1. Dọn dẹp project
2. Dashboard tổng quan
3. Module khách hàng
4. Đăng nhập + phân quyền (RBAC)
5. Module đơn hàng (liên kết báo giá và nhân công)

## Thư mục

- `specs/` — Đặc tả nghiệp vụ, ma trận phân quyền, spec từng tính năng (mẫu: [TEMPLATE.md](./specs/TEMPLATE.md))
- `adr/` — Quyết định kiến trúc (mẫu: [TEMPLATE.md](./adr/TEMPLATE.md))
- `architecture/` — Thiết kế hệ thống, ERD, API contract
- `deploy/` — Hướng dẫn deploy Plesk Mắt Bão
- `tasks/` — Đề bài giao cho agent (vd Antigravity), kèm tiêu chí xong
- `archive/` — Tài liệu cũ, chỉ để tham khảo:
  - `workshop_pro_spec.md` — spec gốc của app (tên cũ WorkShop Pro)
  - `design/` — design system và component library gốc
  - `superpowers/` — các spec/plan đã làm trước đây
  - `MEMO.md`, `FIXES.md`, `review/` — ghi chú yêu cầu thay đổi và các lỗi đã sửa
