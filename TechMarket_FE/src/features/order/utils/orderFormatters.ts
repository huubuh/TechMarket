export function formatPrice(amount: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount) || 0) + ' ₫';
}

export function formatTime(value?: string | null) {
  return value
    ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
}
