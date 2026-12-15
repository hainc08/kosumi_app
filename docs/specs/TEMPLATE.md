# Feature Spec: [Tên tính năng / phân hệ]

- **Status**: `Draft` | `In Review` | `Approved`
- **Owner**: `kosumi-ba`
- **Priority**: `MVP (Phase 1)` | `Phase 2` | `Backlog`
- **Last Updated**: `YYYY-MM-DD`

## 1. Mục tiêu nghiệp vụ (Goal)

Mô tả ngắn gọn vấn đề vận hành của Kosumi mà tính năng này giải quyết và kết quả mong đợi.

## 2. Phạm vi (Scope)

- **In Scope**:
  - [Danh sách luồng/hành động được làm]
- **Out of Scope**:
  - [Danh sách rõ ràng những gì KHÔNG làm ở giai đoạn này]

## 3. Vai trò & Phân quyền (RBAC)

| Vai trò (Role) | Xem (View) | Tạo (Create) | Sửa (Update) | Duyệt (Approve) | Xuất (Export) | Hủy/Xóa mềm (Void) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Admin | - | - | - | - | - | - |
| [Role khác] | - | - | - | - | - | - |

## 4. Thực thể & Quy tắc dữ liệu (Entities & Business Rules)

- **Các trường dữ liệu chính**: Tên trường, kiểu dữ liệu, bắt buộc/tùy chọn, quy tắc validate.
- **Vòng đời trạng thái (State Machine)**: Ví dụ `draft -> pending -> approved -> completed / cancelled`.
- **Quy tắc tính toán / ràng buộc**: Công thức tiền tệ, tồn kho, quyền duyệt, ghi log lịch sử.

## 5. Luồng người dùng & Trường hợp biên (Flows & Edge Cases)

- **Happy Path**:
  1. ...
- **Edge Cases & Error Handling**:
  - Trùng mã, thiếu quyền, thao tác đồng thời, dữ liệu trống, thao tác hủy.

## 6. Tiêu chí nghiệm thu (Binary Acceptance Criteria)

- [ ] **AC-01**: Given ..., When ..., Then ...
- [ ] **AC-02**: Given unauthorized user ..., When calling action/API ..., Then server returns `403 Forbidden`.
- [ ] **AC-03**: UI hiển thị đủ 5 trạng thái (loading, empty, filtered-empty, error, permission) và không tràn layout ở `1440px` và `375px`.

## 7. Giả định & Điểm cần chốt (`[ASSUMPTION]` / `[TBD]`)

- `[TBD]` ...
