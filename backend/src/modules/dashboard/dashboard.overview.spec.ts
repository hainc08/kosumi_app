import { assembleOverview, daysBetween, vnToday, OverviewInput } from './dashboard.overview'

const base: OverviewInput = {
  today: '2026-12-15',
  quotes: [],
  projects: [],
  workers: [],
  attendanceDate: null,
  attendance: [],
  customers: [],
}

const quote = (o: Partial<OverviewInput['quotes'][number]>) => ({
  id: 'q', status: 'approved', quoteDate: '2026-03-10', customerId: 'c1', customerCode: 'KH001', customerName: 'A', total: 100, ...o,
})
const project = (o: Partial<OverviewInput['projects'][number]>) => ({
  id: 'p', code: 'DA001', name: 'P', status: 'in_progress', deadline: '2027-06-01', progressPct: 10, customerName: null, hasInstallation: false, ...o,
})

describe('dashboard overview', () => {
  it('vnToday: 18:00 UTC đã sang ngày mới ở Việt Nam', () => {
    expect(vnToday(new Date('2026-12-15T18:00:00Z'))).toBe('2026-12-16')
    expect(vnToday(new Date('2026-12-15T16:59:00Z'))).toBe('2026-12-15')
  })

  it('daysBetween: âm khi đã quá hạn', () => {
    expect(daysBetween('2026-12-15', '2026-12-20')).toBe(5)
    expect(daysBetween('2026-12-15', '2026-12-10')).toBe(-5)
  })

  it('doanh thu chỉ tính báo giá đã duyệt / có PO, chia theo tháng và năm', () => {
    const o = assembleOverview({
      ...base,
      quotes: [
        quote({ id: '1', quoteDate: '2026-03-10', total: 100 }),
        quote({ id: '2', status: 'po_received', quoteDate: '2026-03-20', total: 50.5 }),
        quote({ id: '3', status: 'pending', quoteDate: '2026-04-01', total: 999 }),
        quote({ id: '4', status: 'rejected', quoteDate: '2026-05-01', total: 999 }),
        quote({ id: '5', quoteDate: '2025-11-01', total: 70 }),
      ],
    })
    expect(o.revenue.yearTotal).toBe(150.5)
    expect(o.revenue.prevYearTotal).toBe(70)
    expect(o.revenue.byMonth[2]).toBe(150.5)
    expect(o.revenue.byMonth[3]).toBe(0)
    expect(o.revenue.byYear).toEqual([{ year: 2025, total: 70 }, { year: 2026, total: 150.5 }])
    expect(o.quotes.pendingCount).toBe(1)
    expect(o.quotes.pendingTotal).toBe(999)
    // năm nay: 2 chốt / 3 đã quyết (1 từ chối)
    expect(o.quotes.winRate).toBe(66.67)
    expect(o.quotes.byStatus.map((s) => s.status)).toEqual(['draft', 'pending', 'approved', 'po_received', 'rejected'])
  })

  it('winRate = null khi năm nay chưa có báo giá nào được quyết', () => {
    expect(assembleOverview({ ...base, quotes: [quote({ status: 'pending' })] }).quotes.winRate).toBeNull()
  })

  it('dự án: đếm trạng thái, quá hạn, và danh sách sắp tới hạn (bỏ dự án đã xong/hủy)', () => {
    const o = assembleOverview({
      ...base,
      projects: [
        project({ id: 'late', deadline: '2026-12-01' }),
        project({ id: 'soon', status: 'near_deadline', deadline: '2026-12-20' }),
        project({ id: 'far', deadline: '2027-06-01', hasInstallation: true }),
        project({ id: 'done', status: 'completed', deadline: '2026-12-01' }),
        project({ id: 'plan', status: 'planning', deadline: '2026-12-29' }),
      ],
    })
    expect(o.projects).toMatchObject({ total: 5, running: 3, paused: 1, completed: 1, overdue: 1, withInstallation: 1 })
    expect(o.projects.upcoming.map((p) => [p.id, p.daysLeft])).toEqual([['late', -14], ['soon', 5], ['plan', 14]])
  })

  it('công nhân, chấm công, khách hàng và top khách hàng', () => {
    const o = assembleOverview({
      ...base,
      quotes: [
        quote({ id: '1', customerId: 'c1', total: 100 }),
        quote({ id: '2', customerId: 'c2', customerName: 'B', total: 300 }),
        quote({ id: '3', customerId: 'c1', total: 50 }),
        quote({ id: '4', customerId: 'c3', quoteDate: '2025-01-01', total: 1000 }), // năm trước: không tính
      ],
      workers: [
        { status: 'working', siteType: 'factory', count: 5 },
        { status: 'working', siteType: 'construction', count: 3 },
        { status: 'working', siteType: null, count: 1 },
        { status: 'on_leave', siteType: 'factory', count: 2 },
        { status: 'resigned', siteType: null, count: 4 },
      ],
      attendanceDate: '2026-12-14',
      attendance: [
        { dayType: 'workday', count: 7, overtimeHours: 6.5 },
        { dayType: 'leave_paid', count: 1, overtimeHours: 0 },
        { dayType: 'absent', count: 1, overtimeHours: 0 },
      ],
      customers: [
        { status: 'active', createdYear: 2026, count: 2 },
        { status: 'active', createdYear: 2025, count: 3 },
        { status: 'inactive', createdYear: 2025, count: 1 },
      ],
    })
    expect(o.workers).toEqual({ active: 11, working: 9, off: 2, atFactory: 5, atConstruction: 3 })
    expect(o.attendance).toEqual({ date: '2026-12-14', present: 7, leave: 1, absent: 1, overtimeHours: 6.5 })
    expect(o.customers).toEqual({ total: 6, active: 5, newThisYear: 2 })
    expect(o.topCustomers.map((c) => [c.id, c.revenue, c.quoteCount])).toEqual([['c2', 300, 1], ['c1', 150, 2]])
  })
})
