# Module khách hàng

Trạng thái: đề xuất (duyệt qua PR). Bước 3 của lộ trình.
Chia việc: **Claude Code** làm API (file này + `backend/src/modules/customers`), **Antigravity** làm giao diện theo [docs/tasks/ag-customers-ui.md](../tasks/ag-customers-ui.md).

## Mục tiêu

Quản lý khách hàng đầy đủ: danh sách có lọc, thêm/sửa với nhiều người liên hệ, trang chi tiết xem toàn bộ dự án và báo giá của khách, đổi trạng thái hợp tác, và không làm hỏng dữ liệu báo giá khi sửa/xóa.

## Quy tắc nghiệp vụ

1. **Mã khách hàng** tự sinh `KH###`, không sửa được.
2. **Mã số thuế** (MST) được chuẩn hóa (bỏ khoảng trắng, dấu `.`, `-`) và **không được trùng** với khách hàng khác chưa xóa. Trùng thì API trả 409 kèm khách hàng đã có để UI gợi ý mở khách đó. MST để trống thì không kiểm tra.
3. **Người liên hệ:** ít nhất 1 người (UI kiểm tra). Người đầu danh sách là liên hệ chính.
   - Sửa khách hàng: gửi kèm `id` của người liên hệ cũ để sửa tại chỗ. Người không có `id` là thêm mới. Người cũ không có trong danh sách gửi lên là xóa.
   - Không được xóa người liên hệ đang được báo giá dùng (409 `CONTACT_IN_USE`).
   - Không gửi trường `contacts` thì danh sách người liên hệ giữ nguyên.
4. **Trạng thái:** `active` Đang hợp tác, `pending` Chờ phản hồi, `inactive` Ngừng hợp tác. Đổi riêng qua `PATCH /status`.
5. **Xóa** (xóa mềm) chỉ khi khách **chưa có dự án và báo giá**. Có rồi thì trả 409 `CUSTOMER_HAS_REFERENCES`, UI gợi ý chuyển sang "Ngừng hợp tác".
6. **Doanh thu của khách** = tổng tiền sau thuế các báo giá Đã duyệt + Có PO (giống dashboard).

## API

Mọi response thành công bọc trong `{ data: ... }`. Lỗi: `{ statusCode, requestId, message, error?, ...chi tiết }`.

| Method | Đường dẫn | Mô tả |
| --- | --- | --- |
| GET | `/api/customers?search=&type=&status=` | Danh sách (đã có). Mỗi dòng có `contacts`, `primaryContact`, `projectCount`, `quoteCount`, `totalContractValue`. `search` tìm theo tên, mã, MST, tên người liên hệ. |
| GET | `/api/customers/:id` | Chi tiết (đã có). |
| GET | `/api/customers/:id/history` | **Mới.** Dự án + báo giá của khách, xem bên dưới. |
| POST | `/api/customers` | Tạo. 409 `DUPLICATE_TAX_CODE` nếu trùng MST. Người liên hệ không được có `id`. |
| PUT | `/api/customers/:id` | Sửa (các trường đều tùy chọn). 409 `DUPLICATE_TAX_CODE`, 409 `CONTACT_IN_USE`, 400 nếu `id` người liên hệ không thuộc khách này. |
| PATCH | `/api/customers/:id/status` | **Mới.** Body `{ "status": "active" \| "pending" \| "inactive" }`. Trả customer như GET `/:id`. |
| DELETE | `/api/customers/:id` | Xóa mềm. 409 `CUSTOMER_HAS_REFERENCES` kèm `projectCount`, `quoteCount`. |

### `GET /api/customers/:id/history`

```json
{
  "data": {
    "summary": { "projectCount": 5, "quoteCount": 5, "revenue": 12368728080, "pendingTotal": 0, "lastQuoteDate": "2026-05-18" },
    "projects": [
      { "id": "uuid", "code": "PRJ001", "name": "…", "status": "in_progress", "deadline": "2026-06-25", "contractValue": 1500000000, "progressPct": 72 }
    ],
    "quotes": [
      { "id": "uuid", "code": "WS0087", "title": "…", "status": "approved", "quoteDate": "2026-06-01", "totalAmount": 790614000,
        "projectId": "uuid", "projectName": "…", "contactName": "Nguyễn Văn A" }
    ]
  }
}
```

Dự án sắp theo ngày tạo mới nhất; báo giá theo ngày báo giá mới nhất.

### Ví dụ lỗi 409

```json
{ "statusCode": 409, "message": "Mã số thuế 0301234567 đã có ở khách hàng KH003 - Công ty A",
  "error": "DUPLICATE_TAX_CODE", "existing": { "id": "uuid", "code": "KH003", "name": "Công ty A" } }
```

```json
{ "statusCode": 409, "message": "Không thể xóa người liên hệ Trần B vì đang có trong báo giá WS0012",
  "error": "CONTACT_IN_USE", "quotes": ["WS0012"] }
```

```json
{ "statusCode": 409, "message": "Không thể xóa: khách hàng đang có 2 dự án và 3 báo giá. …",
  "error": "CUSTOMER_HAS_REFERENCES", "projectCount": 2, "quoteCount": 3 }
```

## Phân quyền

Chưa có đăng nhập. Khi làm RBAC (bước 4): Sales xem được mọi khách hàng; thẻ tiền ẩn với vai trò không được xem giá.
