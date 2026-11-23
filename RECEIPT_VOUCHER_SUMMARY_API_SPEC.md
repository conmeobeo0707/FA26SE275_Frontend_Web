# Receipt Voucher Summary API — Spec cho Backend

## Mục đích

Trang quản lý phiếu thu (`/manager/receipt-vouchers` và `/staff/receipt-vouchers`, component chung `ReceiptVoucherPage.tsx`, role `manager` + `staff`) cần hiển thị 4 card thống kê ở đầu trang. Các card **chỉ hiển thị số liệu snapshot**, không lọc theo thời gian, không có tương tác click-to-filter với bảng danh sách phiếu bên dưới — giống cách "Purchase Receipt Summary" (stock-in) đang làm.

4 card:
1. Tổng phiếu thu
2. Tổng tiền thu
3. TB/phiếu (trung bình số tiền mỗi phiếu)
4. Phiếu của tôi (số phiếu do chính người đang đăng nhập tạo)

**Toàn bộ logic đếm/tính tổng/tính trung bình do backend làm** — FE chỉ gọi API và hiển thị số trả về, không tự tính lại từ danh sách đã tải.

## Endpoint

```
GET /api/v1/receipt-vouchers/summary
```

**Auth:** như các endpoint khác dưới `/api/v1/receipt-vouchers` — áp dụng cho cả `manager` và `staff`.

## Query params

Không có. Snapshot toàn bộ dữ liệu, không giới hạn thời gian.

## Response 200

```json
{
  "totalVouchers": 134,
  "totalAmount": 15230000,
  "averagePerVoucher": 113656.72,
  "myVoucherCount": 12
}
```

### TypeScript shape (tham khảo, FE đã định nghĩa tương ứng trong `src/types/receiptApi.ts`)

```ts
interface ReceiptVoucherSummary {
  totalVouchers: number;
  totalAmount: number;
  averagePerVoucher: number;
  myVoucherCount: number;
}
```

## Logic tính từng field

Dựa trên entity `ReceiptVoucher` (`amount`, `createdBy`) — không cần filter theo thời gian. `ReceiptVoucher` không có field trạng thái/hủy (khác `ExpenseVoucher`), nên tất cả phiếu đều được tính.

| Field | Điều kiện |
|---|---|
| `totalVouchers` | Đếm toàn bộ `ReceiptVoucher` trong hệ thống (kể cả phiếu tự động sinh từ thanh toán khách hàng) |
| `totalAmount` | `SUM(amount)` của toàn bộ `ReceiptVoucher` |
| `averagePerVoucher` | `totalAmount / totalVouchers` (nếu `totalVouchers = 0` thì trả `0`, không chia cho 0) |
| `myVoucherCount` | Đếm `ReceiptVoucher.createdBy = <user đang đăng nhập>` (lấy từ token/SecurityContext, không nhận qua query param). Phiếu tự động sinh từ thanh toán (`createdBy = null`) không được tính vào số này của bất kỳ ai. |

**Ý nghĩa:** 3/4 số là snapshot toàn hệ thống tại thời điểm gọi API; riêng `myVoucherCount` là số liệu cá nhân hoá theo người gọi API (để Manager/Staff biết họ đã tạo bao nhiêu phiếu thu thủ công).

## Nguồn phiếu thu (tham khảo)

Mỗi `ReceiptVoucher` có đúng 1 trong 2 nguồn gốc:
- Tạo thủ công: `createdBy` khác null, `paymentId` null.
- Tự động sinh từ thanh toán khách hàng: `paymentId` khác null, `createdBy` null.

(Nguồn FE: `src/types/receiptApi.ts` — `ApiReceiptVoucher.createdBy`, `ApiReceiptVoucher.paymentId`)

## FE — đã code trước, chờ BE ráp endpoint

- `receiptVoucherService.summary()` trong [src/services/receiptVoucherService.ts](src/services/receiptVoucherService.ts) đã gọi `GET /api/v1/receipt-vouchers/summary` và trả về `ReceiptVoucherSummary`.
- UI 4 `StatCard` đặt trong [src/pages/receiptVouchers/ReceiptVoucherSummaryCards.tsx](src/pages/receiptVouchers/ReceiptVoucherSummaryCards.tsx), gắn ở đầu `ReceiptVoucherPage.tsx` (dùng chung cho cả Manager và Staff).
- Trước khi BE xong, gọi API sẽ lỗi (404) — card sẽ hiện message lỗi thay vì số liệu, không crash trang.
