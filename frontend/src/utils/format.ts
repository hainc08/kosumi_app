import { format, parseISO } from 'date-fns'

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency', currency: 'VND', maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return format(parseISO(iso), 'dd/MM/yyyy')
}

export function formatHours(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Tiền rút gọn cho thẻ số liệu: 1,25 tỷ / 790,6 tr / 950.000 ₫. */
export function formatCompactVnd(amount: number): string {
  const abs = Math.abs(amount)
  const fmt = (n: number, digits: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(n)
  if (abs >= 1e9) return `${fmt(amount / 1e9, 2)} tỷ`
  if (abs >= 1e6) return `${fmt(amount / 1e6, 1)} tr`
  return formatCurrency(amount)
}
