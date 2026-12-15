"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEADLINE_WINDOW_DAYS = exports.REVENUE_STATUSES = void 0;
exports.daysBetween = daysBetween;
exports.vnToday = vnToday;
exports.assembleOverview = assembleOverview;
exports.REVENUE_STATUSES = ['approved', 'po_received'];
const RUNNING = ['in_progress', 'near_deadline'];
const PAUSED = ['planning', 'paused'];
const CLOSED = ['completed', 'cancelled'];
exports.DEADLINE_WINDOW_DAYS = 14;
const DEADLINE_LIST_LIMIT = 8;
const TOP_CUSTOMERS_LIMIT = 5;
const round2 = (n) => Math.round(n * 100) / 100;
const yearOf = (d) => Number(d.slice(0, 4));
const monthOf = (d) => Number(d.slice(5, 7));
function daysBetween(from, to) {
    return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000);
}
function vnToday(now = new Date()) {
    return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}
function assembleOverview(input) {
    const { today } = input;
    const year = yearOf(today);
    const won = input.quotes.filter((q) => exports.REVENUE_STATUSES.includes(q.status));
    const byMonth = Array.from({ length: 12 }, () => 0);
    const yearMap = new Map();
    for (const q of won) {
        const y = yearOf(q.quoteDate);
        yearMap.set(y, (yearMap.get(y) ?? 0) + q.total);
        if (y === year)
            byMonth[monthOf(q.quoteDate) - 1] += q.total;
    }
    const statusMap = new Map();
    for (const q of input.quotes) {
        const s = statusMap.get(q.status) ?? { count: 0, total: 0 };
        s.count += 1;
        s.total += q.total;
        statusMap.set(q.status, s);
    }
    const pending = statusMap.get('pending') ?? { count: 0, total: 0 };
    const decidedThisYear = input.quotes.filter((q) => yearOf(q.quoteDate) === year
        && [...exports.REVENUE_STATUSES, 'rejected'].includes(q.status));
    const wonThisYear = decidedThisYear.filter((q) => exports.REVENUE_STATUSES.includes(q.status)).length;
    const open = input.projects.filter((p) => !CLOSED.includes(p.status));
    const upcoming = open
        .map((p) => ({ ...p, daysLeft: daysBetween(today, p.deadline) }))
        .filter((p) => p.daysLeft <= exports.DEADLINE_WINDOW_DAYS)
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, DEADLINE_LIST_LIMIT)
        .map(({ id, code, name, customerName, deadline, daysLeft, progressPct, status }) => ({ id, code, name, customerName, deadline, daysLeft, progressPct, status }));
    const sumWorkers = (pred) => input.workers.filter(pred).reduce((s, r) => s + r.count, 0);
    const sumAttendance = (types) => input.attendance.filter((r) => types.includes(r.dayType)).reduce((s, r) => s + r.count, 0);
    const sumCustomers = (pred) => input.customers.filter(pred).reduce((s, r) => s + r.count, 0);
    const topMap = new Map();
    for (const q of won) {
        if (!q.customerId || yearOf(q.quoteDate) !== year)
            continue;
        const c = topMap.get(q.customerId)
            ?? { id: q.customerId, code: q.customerCode ?? '', name: q.customerName ?? '', revenue: 0, quoteCount: 0 };
        c.revenue += q.total;
        c.quoteCount += 1;
        topMap.set(q.customerId, c);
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
                const s = statusMap.get(status) ?? { count: 0, total: 0 };
                return { status, count: s.count, total: round2(s.total) };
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
    };
}
//# sourceMappingURL=dashboard.overview.js.map