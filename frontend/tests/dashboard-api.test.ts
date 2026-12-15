import { describe, it, expect } from 'vitest'
import { overviewFromDb } from '@/api/dashboard'
import { db } from '@/mocks/db'

describe('dashboard mock overview', () => {
  const o = overviewFromDb(new Date('2026-06-15T03:00:00Z'))

  it('đếm đủ dự án, khách hàng, công nhân từ mock db', () => {
    expect(o.projects.total).toBe(db.projects.length)
    expect(o.customers.total).toBe(db.customers.length)
    expect(o.workers.active).toBe(db.workers.filter((w) => w.status !== 'resigned').length)
    expect(o.quotes.byStatus.reduce((s, x) => s + x.count, 0)).toBe(db.quotes.length)
  })

  it('doanh thu năm bằng tổng theo tháng; chấm công lấy ngày gần nhất <= hôm nay', () => {
    expect(o.year).toBe(2026)
    expect(o.revenue.byMonth).toHaveLength(12)
    expect(o.revenue.byMonth.reduce((s, v) => s + v, 0)).toBeCloseTo(o.revenue.yearTotal, 0)
    expect(o.attendance.date! <= o.today).toBe(true)
  })
})
