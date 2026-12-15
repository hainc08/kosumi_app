# Dashboard tổng quan

Trạng thái: đề xuất (duyệt qua PR). Bước 2 của lộ trình.

## Mục tiêu

Một màn hình cho ban giám đốc / quản lý nắm nhanh tình hình: tiền (doanh thu, báo giá chờ), tiến độ dự án và nhân lực trong ngày.

## API

`GET /api/dashboard/overview` trả về 1 object (`DashboardOverview` trong `backend/src/modules/dashboard/dashboard.overview.ts`). Số liệu tính ở DB, FE không phải tải toàn bộ danh sách.

## Quy tắc tính

| Chỉ số | Cách tính |
| --- | --- |
| Doanh thu | Tổng tiền (sau thuế) của báo giá **Đã duyệt** + **Có PO**, theo **ngày báo giá**. Năm hiện tại, chia theo tháng; so sánh với năm trước; và theo từng năm. |
| Báo giá theo trạng thái | Số lượng + tổng tiền mỗi trạng thái (tất cả các năm). |
| Tỉ lệ chốt | Trong năm: (Đã duyệt + Có PO) / (Đã duyệt + Có PO + Từ chối). Nháp, Chờ duyệt không tính. |
| Dự án đang triển khai | Trạng thái Đang thi công + Sắp đến hạn. |
| Dự án trễ hạn | Chưa Hoàn thành / Hủy và hạn < hôm nay. |
| Danh sách trễ / sắp tới hạn | Dự án chưa xong có hạn trong 14 ngày tới hoặc đã quá hạn, tối đa 8 dòng, gần hạn nhất trước. |
| Công nhân | Đang làm / tổng (trừ đã nghỉ việc); đang nghỉ = nghỉ phép + vắng; theo nơi = loại xưởng (nhà máy / công trường). |
| Chấm công | Ngày chấm công gần nhất tính đến hôm nay: đi làm, nghỉ phép/lễ, vắng, tổng giờ tăng ca. |
| Top khách hàng | 5 khách có doanh thu (như trên) cao nhất trong năm. |
| "Hôm nay" | Theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ server. |

## Phân quyền

Chưa có đăng nhập; khi làm RBAC (bước 4) sẽ ẩn các thẻ tiền với vai trò không được xem giá.
