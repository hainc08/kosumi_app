# Việc cho Antigravity: Giao diện module khách hàng (Bước 3)

- **Người làm:** Antigravity (UI / frontend / kiểm thử trình duyệt)
- **Người review:** Claude Code
- **Người merge:** chỉ owner repo (hainc08)
- **Spec + API:** [docs/specs/customers.md](../specs/customers.md). API đã có trên `main`, đã test e2e với MariaDB.

## Quy tắc chung (bắt buộc)

1. Đọc `AGENTS.md` và `.agents/rules/` trước khi làm. Trả lời người dùng bằng tiếng Việt.
2. Tạo nhánh từ `main` mới nhất: `ag/feat/customers-ui`. Không commit thẳng vào `main`.
3. **Chỉ sửa trong `frontend/`.** Không sửa `backend/`, `deploy/`, `docs/specs/`. Thấy API thiếu hoặc sai thì ghi vào mô tả PR mục "Cần Claude Code", không tự sửa backend.
4. Không thêm thư viện mới. Dùng component có sẵn trong `frontend/src/components/ui/` (DataTable, Badge, Button, FormModal, DetailDrawer, ConfirmDialog, Toast, KpiCard, SearchBox, FilterSelect, ProgressBar, LoadingSkeleton) và token màu trong `frontend/src/styles/tokens.css`. Vanilla CSS, không inline style dài.
5. Mọi màn hình phải chạy được ở **cả 2 chế độ**: mock (`VITE_USE_MOCK=true`, mặc định khi `npm run dev`) và API thật (`VITE_USE_MOCK=false`). Khi thêm hook API mới, viết luôn nhánh mock trong `frontend/src/api/customers.ts` dùng `db` trong `frontend/src/mocks/`.
6. Commit theo Conventional Commits (`feat(customers): ...`, `fix(test): ...`), mỗi commit một ý.

## Việc 1: Giao diện khách hàng

### 1.1 Lớp API (`frontend/src/api/customers.ts`)

- `useCustomerHistory(id)`: gọi `GET /customers/:id/history`. Thêm type `CustomerHistory` vào `frontend/src/types/index.ts` đúng như spec.
- `useUpdateCustomerStatus()`: gọi `PATCH /customers/:id/status`.
- `useDeleteCustomer()`: gọi `DELETE /customers/:id`.
- Sau khi tạo/sửa/đổi trạng thái/xóa: invalidate `['customers']` và `['dashboard']`.
- Lỗi 409 từ axios: đọc `error.response.data.error` (`DUPLICATE_TAX_CODE`, `CONTACT_IN_USE`, `CUSTOMER_HAS_REFERENCES`) và `message` để hiện cho người dùng.
- Mock phải mô phỏng cùng quy tắc: trùng MST → ném lỗi cùng dạng; xóa khách có dự án/báo giá → lỗi; xóa người liên hệ đang dùng trong báo giá → lỗi.

### 1.2 Trang danh sách `/customers` (`frontend/src/pages/Customers.tsx`)

- Thêm bộ lọc **Trạng thái** (Đang hợp tác / Chờ phản hồi / Ngừng hợp tác) cạnh bộ lọc Loại.
- Thêm cột **Trạng thái** (Badge: active = green, pending = amber, inactive = gray).
- Bấm vào một dòng: **mở trang chi tiết `/customers/:id`** (thay cho drawer hiện tại).
- Giữ KPI, ô tìm kiếm, nút "Thêm khách hàng".
- Trạng thái rỗng và đang tải phải có giao diện rõ ràng.

### 1.3 Trang chi tiết `/customers/:id` (mới, thêm route trong `frontend/src/router/routes.tsx`)

- **Đầu trang:** tên, mã, loại, ngành nghề, badge trạng thái. Nút **Sửa**, menu **Đổi trạng thái**, nút **Xóa**.
- **Dải số liệu** (từ `history.summary`): số dự án, số báo giá, doanh thu (`formatCompactVnd`), báo giá chờ duyệt, ngày báo giá gần nhất.
- **Tab "Thông tin":** MST, địa chỉ, website, ghi chú, điều khoản mặc định (lấy từ `CustomerDetailDrawer.tsx` hiện có).
- **Tab "Người liên hệ":** danh sách, đánh dấu liên hệ chính, số điện thoại bấm gọi được (`tel:`), email (`mailto:`).
- **Tab "Dự án":** bảng mã, tên, hạn, tiến độ (ProgressBar), trạng thái (`PROJECT_STATUS_VARIANT`).
- **Tab "Báo giá":** bảng mã, tiêu đề, dự án, ngày, người liên hệ, tổng tiền, trạng thái (`QUOTE_STATUS_VARIANT`). Bấm mã báo giá mở `/quotes/:id/preview`.
- Trạng thái rỗng cho từng tab ("Chưa có dự án", ...). Id không tồn tại: hiện "Không tìm thấy khách hàng" + nút quay lại danh sách.
- **Xóa:** hỏi xác nhận bằng `ConfirmDialog`. Gặp 409 `CUSTOMER_HAS_REFERENCES` thì hiện message và nút **"Chuyển sang Ngừng hợp tác"** (gọi PATCH status). Xóa thành công thì về `/customers` và hiện Toast.
- Mobile (390px): đầu trang và tab xếp dọc, bảng cuộn ngang được.

### 1.4 Form thêm / sửa (`CustomerForm.tsx`, `customerFormShape.ts`)

- **Giữ nguyên** cách form gửi `contactId` → `id` của người liên hệ (Claude Code đã sửa, có test e2e). Đừng làm mất trường này.
- Cho phép **kéo hoặc bấm nút lên/xuống** để đổi thứ tự người liên hệ (người đầu là liên hệ chính), có nhãn "Liên hệ chính" ở dòng đầu.
- 409 `DUPLICATE_TAX_CODE`: báo lỗi ngay dưới ô MST, kèm link "Mở KH003 - Công ty A" tới khách đã có.
- 409 `CONTACT_IN_USE`: hiện message, không đóng form.
- Thêm ô chọn **Trạng thái** khi tạo mới (mặc định Đang hợp tác).
- Kiểm tra email đúng định dạng nếu có nhập; số điện thoại chỉ chữ số, dấu cách, `+`.

### 1.5 Xóa phần cũ

- Bỏ `CustomerDetailDrawer` nếu không còn chỗ nào dùng (kiểm tra bằng grep trước khi xóa).

## Việc 2: Sửa 10 test frontend đang lỗi sẵn

Hiện `npm test` trong `frontend/` có 10 test lỗi (lỗi có từ trước, không do bước 3). Test viết theo code cũ, code đã đổi. Sửa **test cho khớp code hiện tại**, chỉ sửa code nếu đó thực sự là bug (ghi rõ trong PR). Không được xóa hoặc `skip` test.

| File | Triệu chứng |
| --- | --- |
| `tests/pay-calculator.test.ts` (4 test) | `estimateMonthlyPay` trả `undefined`, `calculateDayPay` trả 0: input test dùng tên trường cũ, đối chiếu `src/utils/pay-calculator.ts`. |
| `tests/sites-api.test.ts` (2 test) | Số công nhân/dự án và mã xưởng tăng dần không khớp mock db hiện tại. |
| `tests/timesheet-api.test.ts` (3 test) | `monthlySummaries`, lọc theo site, `computeDayPay` HĐ tháng: đối chiếu `src/utils/timesheet-calc.ts` và mock seed. |
| `tests/smoke.test.tsx` (1 test) | Sidebar không còn chữ "Công nhân" (đã đổi thành "Nhân viên"). |

## Tiêu chí xong

- [ ] `cd frontend && npm run build` không lỗi.
- [ ] `npm test`: **toàn bộ pass** (gồm 10 test cũ đã sửa), có thêm test cho: map lỗi 409, `customerToForm`/`formToCreateDto` giữ `contactId`, mock trùng MST.
- [ ] `npm run lint` không có error mới.
- [ ] Kiểm thử trình duyệt ở chế độ mock: danh sách → lọc → mở chi tiết → 4 tab → sửa (đổi thứ tự liên hệ) → đổi trạng thái → xóa khách chưa có giao dịch → thử xóa khách có báo giá (thấy gợi ý Ngừng hợp tác) → tạo khách trùng MST (thấy lỗi + link).
- [ ] Ảnh chụp màn hình (desktop 1440px và mobile 390px) cho: danh sách, chi tiết (tab Báo giá), form sửa, lỗi trùng MST. Đính vào mô tả PR.

## Mở PR

- Tiêu đề: `feat(customers): giao diện module khách hàng + sửa test frontend`
- Base `main`, head `ag/feat/customers-ui`, gắn label `agent:antigravity` nếu có.
- Mô tả PR gồm: tóm tắt, danh sách màn hình, ảnh chụp, lệnh đã chạy + kết quả, mục **"Cần Claude Code"** (nếu có), mục **"Chưa làm / để sau"**.
- Báo link PR cho owner. Claude Code review, owner merge.
