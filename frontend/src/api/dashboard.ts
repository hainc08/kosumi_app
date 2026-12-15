import { useQuery } from '@tanstack/react-query'
import { mockRequest } from './client'
import { apiGet } from './http'
import { db } from '@/mocks/db'
import { assembleOverview, vnToday, REVENUE_STATUSES } from '@/mocks/dashboardOverview'
import type { DashboardOverview } from '@/mocks/dashboardOverview'

export type { DashboardOverview }
export { REVENUE_STATUSES }

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

/** Dựng số liệu dashboard từ mock db, cùng logic với GET /api/dashboard/overview. */
export function overviewFromDb(now: Date = new Date()): DashboardOverview {
  const today = vnToday(now)
  const customerById = new Map(db.customers.map((c) => [c.id, c]))
  const siteType = new Map(db.sites.map((s) => [s.id, s.type]))

  const quotes = db.quotes.map((q) => {
    const subtotal = db.quoteItems.filter((i) => i.quoteId === q.id).reduce((s, i) => s + i.quantity * i.unitPrice, 0)
    const c = q.customerId ? customerById.get(q.customerId) : undefined
    return {
      id: q.id, status: q.status, quoteDate: q.quoteDate.slice(0, 10),
      customerId: q.customerId, customerCode: c?.code ?? null, customerName: c?.name ?? null,
      total: Math.round(subtotal * (1 + q.taxRate / 100) * 100) / 100,
    }
  })

  const projects = db.projects.map((p) => ({
    id: p.id, code: p.code, name: p.name, status: p.status, deadline: p.deadline.slice(0, 10),
    progressPct: p.progressPct,
    customerName: p.customerId ? customerById.get(p.customerId)?.name ?? null : null,
    hasInstallation: db.quotes.some((q) => q.projectId === p.id && q.hasInstallation),
  }))

  const workerMap = new Map<string, { status: string; siteType: string | null; count: number }>()
  for (const w of db.workers) {
    const st = w.siteId ? siteType.get(w.siteId) ?? null : null
    const key = `${w.status}|${st}`
    const row = workerMap.get(key) ?? { status: w.status, siteType: st, count: 0 }
    row.count += 1
    workerMap.set(key, row)
  }

  const dates = db.timesheetEntries.map((e) => e.workDate.slice(0, 10)).filter((d) => d <= today).sort()
  const attendanceDate = dates.length ? dates[dates.length - 1] : null
  const attMap = new Map<string, { dayType: string; count: number; overtimeHours: number }>()
  for (const e of db.timesheetEntries.filter((x) => x.workDate.slice(0, 10) === attendanceDate)) {
    const row = attMap.get(e.dayType) ?? { dayType: e.dayType, count: 0, overtimeHours: 0 }
    row.count += 1
    row.overtimeHours += e.overtimeHours
    attMap.set(e.dayType, row)
  }

  const custMap = new Map<string, { status: string; createdYear: number; count: number }>()
  for (const c of db.customers) {
    const y = Number(c.createdAt.slice(0, 4))
    const key = `${c.status}|${y}`
    const row = custMap.get(key) ?? { status: c.status, createdYear: y, count: 0 }
    row.count += 1
    custMap.set(key, row)
  }

  return assembleOverview({
    today, quotes, projects,
    workers: [...workerMap.values()],
    attendanceDate, attendance: [...attMap.values()],
    customers: [...custMap.values()],
  })
}

export function useDashboardOverview() {
  return useQuery<DashboardOverview>({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => USE_MOCK
      ? mockRequest(() => overviewFromDb())
      : apiGet<DashboardOverview>('/dashboard/overview'),
    staleTime: 60_000,
  })
}
