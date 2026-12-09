import { ORDER_STATUS_LABELS } from '@/features/order/config/orderStatus';
import type { OrderItemData } from '@/features/order/services/orderApi';
import { formatPrice } from '@/lib/format';

function escapeHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  REFUND_PENDING: 'Chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
};

/** In phiếu đơn hàng gọn đẹp bằng iframe ẩn (không bị chặn popup). */
export function printOrderReceipt(order: OrderItemData) {
  const subtotal = order.totalAmount - (order.shippingFee || 0);
  const unitPrice = Math.round(subtotal / Math.max(order.quantity, 1));
  const address = [order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingCity]
    .filter(Boolean)
    .join(', ');
  const shippingLabel =
    order.shippingMethod === 'DELIVERY'
      ? `Giao hàng tận nơi${order.shippingProvider ? ` (${order.shippingProvider})` : ''}`
      : 'Gặp trực tiếp / Nhận tại cửa hàng';
  const paymentMethodLabel = order.paymentMethod === 'VNPAY' ? 'VNPay (Trực tuyến)' : 'Thanh toán khi nhận hàng (COD)';
  const paymentStatusLabel = PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus;
  const orderStatusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;
  const createdTime = new Date(order.createdAt).toLocaleString('vi-VN');

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu đơn hàng ${escapeHtml(order.orderCode)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; font-size: 13px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .brand-sub { font-size: 12px; color: #475569; margin-top: 2px; }
    .meta { text-align: right; font-size: 12px; color: #334155; }
    .meta strong { color: #0f172a; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; margin: 18px 0 8px; color: #334155; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .box p { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 9px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; font-size: 12px; }
    .num { text-align: right; white-space: nowrap; }
    .totals { margin-top: 12px; margin-left: auto; width: 320px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals-row.grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px; font-size: 15px; font-weight: 700; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 42px; text-align: center; }
    .sig-note { font-size: 11px; color: #64748b; margin-top: 4px; }
    .sig-space { height: 64px; }
    .footer { margin-top: 28px; border-top: 1px dashed #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; text-align: center; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">TechMarket.AI</div>
      <div class="brand-sub">Sàn thương mại điện tử linh kiện PC & thiết bị công nghệ</div>
    </div>
    <div class="meta">
      <div><strong>PHIẾU XÁC NHẬN ĐƠN HÀNG</strong></div>
      <div>Mã đơn: <strong>${escapeHtml(order.orderCode)}</strong></div>
      <div>Ngày đặt: ${escapeHtml(createdTime)}</div>
      <div>Trạng thái: <strong>${escapeHtml(orderStatusLabel)}</strong></div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <h2>Bên bán</h2>
      <p><strong>${escapeHtml(order.seller.fullName)}</strong></p>
      <p>Phạm vi: ${order.listing.listingScope === 'SHOP' ? 'Cửa hàng (SHOP)' : 'Cá nhân (PERSONAL)'}</p>
      ${order.seller.phone ? `<p>SĐT: ${escapeHtml(order.seller.phone)}</p>` : ''}
    </div>
    <div class="box">
      <h2>Bên mua & Nhận hàng</h2>
      <p><strong>${escapeHtml(order.receiverName || order.buyer.fullName)}</strong></p>
      ${order.receiverPhone ? `<p>SĐT: ${escapeHtml(order.receiverPhone)}</p>` : ''}
      <p>Hình thức: ${escapeHtml(shippingLabel)}</p>
      ${order.shippingMethod === 'DELIVERY' && address ? `<p>Địa chỉ: ${escapeHtml(address)}</p>` : ''}
      ${order.trackingCode ? `<p>Mã vận đơn: <strong>${escapeHtml(order.trackingCode)}</strong></p>` : ''}
    </div>
  </div>

  <h2>Chi tiết sản phẩm</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 44px;">STT</th>
        <th>Tên sản phẩm</th>
        <th class="num" style="width: 72px;">SL</th>
        <th class="num" style="width: 130px;">Đơn giá</th>
        <th class="num" style="width: 130px;">Thành tiền</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1</td>
        <td>${escapeHtml(order.listing.title)}</td>
        <td class="num">${order.quantity}</td>
        <td class="num">${escapeHtml(formatPrice(unitPrice))}</td>
        <td class="num">${escapeHtml(formatPrice(subtotal))}</td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row"><span>Tạm tính:</span><span>${escapeHtml(formatPrice(subtotal))}</span></div>
    <div class="totals-row"><span>Phí vận chuyển:</span><span>${escapeHtml(formatPrice(order.shippingFee || 0))}</span></div>
    <div class="totals-row"><span>Thanh toán:</span><span>${escapeHtml(paymentMethodLabel)}</span></div>
    <div class="totals-row"><span>Trạng thái thanh toán:</span><span>${escapeHtml(paymentStatusLabel)}</span></div>
    <div class="totals-row grand"><span>TỔNG CỘNG:</span><span>${escapeHtml(formatPrice(order.totalAmount))}</span></div>
  </div>

  ${order.buyerNote ? `<div class="box" style="margin-top: 16px;"><strong>Ghi chú của người mua:</strong> ${escapeHtml(order.buyerNote)}</div>` : ''}

  <div class="signatures">
    <div>
      <strong>Đại diện bên bán</strong>
      <div class="sig-note">(Ký, ghi rõ họ tên)</div>
      <div class="sig-space"></div>
    </div>
    <div>
      <strong>Người nhận hàng</strong>
      <div class="sig-note">(Ký, xác nhận đã kiểm tra hàng)</div>
      <div class="sig-space"></div>
    </div>
  </div>

  <div class="footer">
    Phiếu được xuất tự động từ hệ thống TechMarket.AI lúc ${escapeHtml(new Date().toLocaleString('vi-VN'))}.
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  };
}
