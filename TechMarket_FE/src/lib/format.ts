/** Định dạng giá tiền, ví dụ 1.500.000 ₫. */
export function formatPrice(value: number) {
  return `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} ₫`;
}
