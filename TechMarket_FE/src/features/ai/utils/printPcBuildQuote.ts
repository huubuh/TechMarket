import type { ListingCardItem } from '@/features/listing/components/ListingCard';
import { getSpecSummary } from '@/features/listing/utils/listingSearchUtils';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import { formatPrice } from '@/lib/format';

/** Escape ký tự đặc biệt HTML để tránh lỗi hiển thị khi tạo phiếu báo giá. */
function escapeHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PcQuoteRow {
  slotLabel: string;
  item: ListingCardItem;
  quantity: number;
}

export interface PcBuildQuotePayload {
  rows: PcQuoteRow[];
  totalAmount: number;
  budget: number | null;
}

/** Xuất phiếu báo giá cấu hình PC (In / Lưu PDF) có cột số lượng và thành tiền qua iframe ẩn. */
export function printPcBuildQuote({ rows, totalAmount, budget }: PcBuildQuotePayload) {
  if (rows.length === 0) return;

  const createdTime = new Date().toLocaleString('vi-VN');
  const quoteCode = `PC-${Date.now().toString().slice(-6)}`;
  const overBudget = budget !== null && totalAmount > budget;
  const totalQuantity = rows.reduce((sum, entry) => sum + entry.quantity, 0);

  const itemRowsHtml = rows
    .map((entry, idx) => {
      const specs = getSpecSummary(entry.item.categorySlug, entry.item.specifications);
      const cond = conditionLabel(entry.item.itemCondition);
      const lineTotal = (entry.item.price || 0) * entry.quantity;
      return `<tr>
        <td class="center">${idx + 1}</td>
        <td><strong>${escapeHtml(entry.slotLabel)}</strong></td>
        <td>
          <div class="item-title">${escapeHtml(entry.item.title)}</div>
          ${specs ? `<div class="item-sub">${escapeHtml(specs)}</div>` : ''}
          ${entry.item.city ? `<div class="item-sub">Khu vực: ${escapeHtml(entry.item.city)}</div>` : ''}
        </td>
        <td class="center">${escapeHtml(cond || '—')}</td>
        <td class="center"><strong>${entry.quantity}</strong></td>
        <td class="num">${escapeHtml(formatPrice(entry.item.price))}</td>
        <td class="num"><strong>${escapeHtml(formatPrice(lineTotal))}</strong></td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu báo giá cấu hình PC - ${quoteCode}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; font-size: 13px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 21px; font-weight: 800; letter-spacing: -0.02em; }
    .brand-sub { font-size: 12px; color: #475569; margin-top: 2px; }
    .meta { text-align: right; font-size: 12px; color: #334155; }
    .meta strong { color: #0f172a; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; margin: 20px 0 8px; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 600; font-size: 12px; }
    .center { text-align: center; }
    .num { text-align: right; white-space: nowrap; }
    .item-title { font-weight: 600; color: #0f172a; }
    .item-sub { font-size: 11.5px; color: #64748b; margin-top: 2px; }
    .summary-box { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-top: 14px; }
    .notes { flex: 1; font-size: 12px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
    .notes p { margin: 3px 0; }
    .totals { width: 320px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12.5px; }
    .totals-row.grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px; font-size: 15px; font-weight: 700; }
    .over { color: #be123c; font-weight: 600; }
    .footer { margin-top: 26px; border-top: 1px dashed #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; text-align: center; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">TechMarket.AI</div>
      <div class="brand-sub">Sàn TMĐT linh kiện PC & Trợ lý AI tư vấn cấu hình</div>
    </div>
    <div class="meta">
      <div><strong>PHIẾU BÁO GIÁ CẤU HÌNH PC</strong></div>
      <div>Mã tham khảo: <strong>${escapeHtml(quoteCode)}</strong></div>
      <div>Ngày lập: ${escapeHtml(createdTime)}</div>
      <div>Tổng sản phẩm: <strong>${totalQuantity} sản phẩm (${rows.length} hạng mục)</strong></div>
    </div>
  </div>

  <h2>Danh mục linh kiện đã chọn</h2>
  <table>
    <thead>
      <tr>
        <th class="center" style="width: 40px;">STT</th>
        <th style="width: 140px;">Hạng mục</th>
        <th>Tên sản phẩm & Thông số</th>
        <th class="center" style="width: 90px;">Tình trạng</th>
        <th class="center" style="width: 44px;">SL</th>
        <th class="num" style="width: 115px;">Đơn giá</th>
        <th class="num" style="width: 120px;">Thành tiền</th>
      </tr>
    </thead>
    <tbody>
      ${itemRowsHtml}
    </tbody>
  </table>

  <div class="summary-box">
    <div class="notes">
      <p><strong>Lưu ý báo giá:</strong></p>
      <p>• Giá và tình trạng hàng được lấy theo thời điểm lập phiếu trên sàn TechMarket.AI.</p>
      <p>• Vui lòng kiểm tra kỹ thông số và trao đổi trực tiếp với người bán trước khi đặt đơn.</p>
    </div>
    <div class="totals">
      <div class="totals-row"><span>Số lượng sản phẩm:</span><span>${totalQuantity} món (${rows.length} hạng mục)</span></div>
      ${
        budget !== null
          ? `<div class="totals-row"><span>Ngân sách mục tiêu:</span><span>${escapeHtml(formatPrice(budget))}</span></div>
             <div class="totals-row"><span>Chênh lệch:</span><span class="${overBudget ? 'over' : ''}">${overBudget ? '+' : '-'}${escapeHtml(formatPrice(Math.abs(totalAmount - budget)))}</span></div>`
          : ''
      }
      <div class="totals-row grand"><span>TỔNG DỰ KIẾN:</span><span>${escapeHtml(formatPrice(totalAmount))}</span></div>
    </div>
  </div>

  <div class="footer">
    Phiếu báo giá được tạo tự động từ công cụ Tự Build PC — TechMarket.AI (${escapeHtml(createdTime)}).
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
