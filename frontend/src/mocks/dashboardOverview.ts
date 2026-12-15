// BẢN SAO của backend/src/modules/dashboard/dashboard.overview.ts — chỉ dùng cho chế độ mock (VITE_USE_MOCK).
// Sửa logic ở backend thì chép lại file này cho khớp.

/**
 * Ghép số liệu dashboard tổng quan từ các dòng thô lấy ở DB.
 * Tách thành hàm thuần (không đụng DB) để unit test được.
 */

/** Doanh thu = báo giá đã duyệt hoặc đã có PO, tính theo ngày báo giá. */
export const REVENUE_STATUSES = ['approved', 'po_received']
const RUNNING = ['in_progress', 'near_deadline']
const PAUSED = ['planning', 'paused']
const CLOSED = ['completed', 'cancelled']
/** Dự án còn <= số ngày này tới hạn thì đưa vào danh sách "sắp tới hạn". */
export const DEADLINE_WINDOW_DAYS = 14
const DEADLINE_LIST_LIMIT = 8
const TOP_CUSTOMERS_LIMIT = 5

// ─── Dòng thô từ DB ──────────────────────────────────────────────────────────

export interface QuoteRow {
  id: string
  status: string
  quoteDate: string // YYYY-MM-DD
  customerId: string | null
  customerCode: string | null
  customerName: string | null
  total: number
}

export interface ProjectRow {
  id: string
  code: string
  name: string
  status: string
  deadline: string // YYYY-MM-DD
  progressPct: number
  customerName: string | null
  hasInstallation: boolean
}

export interface WorkerCountRow { status: string; siteType: string | null; count: number }
export interface AttendanceRow { dayType: string; count: number; overtimeHours: number }
export interface CustomerCountRow { status: string; createdYear: number; count: number }

export interface OverviewInput {
  today: string // YYYY-MM-DD theo giờ Việt Nam
  quotes: QuoteRow[]
  projects: ProjectRow[]
  workers: WorkerCountRow[]
  attendanceDate: string | null
  attendance: AttendanceRow[]
  customers: CustomerCountRow[]
}

// ─── Kết quả trả về FE ───────────────────────────────────────────────────────

export interface DashboardOverview {
  today: string
  year: number
  revenue: {
    yearTotal: number
    prevYearTotal: number
    byMonth: number[] // 12 phần tử, T1..T12 của năm hiện tại
    byYear: { year: number; total: number }[]
  }
  quotes: {
    byStatus: { status: string; count: number; total: number }[]
    pendingCount: number
    pendingTotal: number
    /** Tỉ lệ chốt năm nay: (đã duyệt + có PO) / (đã duyệt + có PO + từ chối). null nếu chưa có báo giá nào được quyết. */
    winRate: number | null
  }
  projects: {
    total: number
    running: number
    paused: number
    completed: number
    overdue: number
    withInstallation: number
    upcoming: {
      id: string; code: string; name: string; customerName: string | null
      deadline: string; daysLeft: number; progressPct: number; status: string
    }[]
  }
  workers: { active: number; working: number; off: number; atFactory: number; atConstruction: number }
  attendance: { date: string | null; present: number; leave: number; absent: number; overtimeHours: number }
  customers: { total: number; active: number; newThisYear: number }
  topCustomers: { id: string; code: string; name: string; revenue: number; quoteCount: number }[]
}

const round2 = (n: number) => Math.round(n * 100) / 100
const yearOf = (d: string) => Number(d.slice(0, 4))
const monthOf = (d: string) => Number(d.slice(5, 7))

/** Số ngày từ `from` tới `to` (YYYY-MM-DD), âm nếu `to` đã qua. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000)
}

/** Ngày hôm nay theo giờ Việt Nam (UTC+7), không phụ thuộc TZ của server. */
export function vnToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10)
}

export function assembleOverview(input: OverviewInput): DashboardOverview {
  const { today } = input
  const year = yearOf(today)

  // ── Doanh thu ──
  const won = input.quotes.filter((q) => REVENUE_STATUSES.includes(q.status))
  const byMonth = Array.from({ length: 12 }, () => 0)
  const yearMap = new Map<number, number>()
  for (const q of won) {
    const y = yearOf(q.quoteDate)
    yearMap.set(y, (yearMap.get(y) ?? 0) + q.total)
    if (y === year) byMonth[monthOf(q.quoteDate) - 1] += q.total
  }

  // ── Báo giá ──
  const statusMap = new Map<string, { count: number; total: number }>()
  for (const q of input.quotes) {
    const s = statusMap.get(q.status) ?? { count: 0, total: 0 }
    s.count += 1
    s.total += q.total
    statusMap.set(q.status, s)
  }
  const pending = statusMap.get('pending') ?? { count: 0, total: 0 }
  const decidedThisYear = input.quotes.filter((q) => yearOf(q.quoteDate) === year
    && [...REVENUE_STATUSES, 'rejected'].includes(q.status))
  const wonThisYear = decidedThisYear.filter((q) => REVENUE_STATUSES.includes(q.status)).length

  // ── Dự án ──
  const open = input.projects.filter((p) => !CLOSED.includes(p.status))
  const upcoming = open
    .map((p) => ({ ...p, daysLeft: daysBetween(today, p.deadline) }))
    .filter((p) => p.daysLeft <= DEADLINE_WINDOW_DAYS)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, DEADLINE_LIST_LIMIT)
    .map(({ id, code, name, customerName, deadline, daysLeft, progressPct, status }) =>
      ({ id, code, name, customerName, deadline, daysLeft, progressPct, status }))

  // ── Công nhân ──
  const sumWorkers = (pred: (r: WorkerCountRow) => boolean) =>
    input.workers.filter(pred).reduce((s, r) => s + r.count, 0)

  // ── Chấm công ──
  const sumAttendance = (types: string[]) =>
    input.attendance.filter((r) => types.includes(r.dayType)).reduce((s, r) => s + r.count, 0)

  // ── Khách hàng ──
  const sumCustomers = (pred: (r: CustomerCountRow) => boolean) =>
    input.customers.filter(pred).reduce((s, r) => s + r.count, 0)

  const topMap = new Map<string, { id: string; code: string; name: string; revenue: number; quoteCount: number }>()
  for (const q of won) {
    if (!q.customerId || yearOf(q.quoteDate) !== year) continue
    const c = topMap.get(q.customerId)
      ?? { id: q.customerId, code: q.customerCode ?? '', name: q.customerName ?? '', revenue: 0, quoteCount: 0 }
    c.revenue += q.total
    c.quoteCount += 1
    topMap.set(q.customerId, c)
  }

  return {
    today,
    year,
    revenue: {
      yearTotal: round2(yearMap.get(year) ?? 0),
      prevYearTotal: round2(yearMap.get(year - 1) ?? 0),
      byMonth: byMonth.map(round2),
      byYear: [...yearMap.entries()].sort((a, b) => a[0] - b[0]).map(([y, total]) => ({ year: y, total: round2(total) })),
    },
    quotes: {
      byStatus: ['draft', 'pending', 'approved', 'po_received', 'rejected'].map((status) => {
        const s = statusMap.get(status) ?? { count: 0, total: 0 }
        return { status, count: s.count, total: round2(s.total) }
      }),
      pendingCount: pending.count,
      pendingTotal: round2(pending.total),
      winRate: decidedThisYear.length ? round2((wonThisYear / decidedThisYear.length) * 100) : null,
    },
    projects: {
      total: input.projects.length,
      running: input.projects.filter((p) => RUNNING.includes(p.status)).length,
      paused: input.projects.filter((p) => PAUSED.includes(p.status)).length,
      completed: input.projects.filter((p) => p.status === 'completed').length,
      overdue: open.filter((p) => p.deadline < today).length,
      withInstallation: input.projects.filter((p) => p.hasInstallation).length,
      upcoming,
    },
    workers: {
      active: sumWorkers((r) => r.status !== 'resigned'),
      working: sumWorkers((r) => r.status === 'working'),
      off: sumWorkers((r) => r.status === 'on_leave' || r.status === 'absent'),
      atFactory: sumWorkers((r) => r.status === 'working' && r.siteType === 'factory'),
      atConstruction: sumWorkers((r) => r.status === 'working' && r.siteType === 'construction'),
    },
    attendance: {
      date: input.attendanceDate,
      present: sumAttendance(['workday']),
      leave: sumAttendance(['leave_paid', 'leave_unpaid', 'holiday']),
      absent: sumAttendance(['absent']),
      overtimeHours: round2(input.attendance.reduce((s, r) => s + r.overtimeHours, 0)),
    },
    customers: {
      total: sumCustomers(() => true),
      active: sumCustomers((r) => r.status === 'active'),
      newThisYear: sumCustomers((r) => r.createdYear === year),
    },
    topCustomers: [...topMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, TOP_CUSTOMERS_LIMIT)
      .map((c) => ({ ...c, revenue: round2(c.revenue) })),
  }
}
