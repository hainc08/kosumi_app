import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/mocks/db'
import { seedTimesheetEntries } from '@/mocks/seed/timesheet'
import { monthlySummaries, entriesFor, approveMonthInDb, availableMonths } from '@/api/timesheet'
import { computeDayPay } from '@/utils/timesheet-calc'

beforeEach(() => { db.timesheetEntries = structuredClone(seedTimesheetEntries) })

describe('timesheet mock logic', () => {
  it('availableMonths trả tháng có dữ liệu', () => {
    expect(availableMonths()).toContain('2026-06')
  })

  it('monthlySummaries gộp đúng ngày công, giờ và lương cho nhân viên HĐ chính thức', () => {
    const rows = monthlySummaries({ yearMonth: '2026-06' })
    const w1 = rows.find((r) => r.workerId === 'w-1')!
    expect(w1.totalWorkdays).toBe(10)       // 10 ngày làm
    expect(w1.totalRegularHours).toBe(80)   // 10 * 8h
    expect(w1.totalOtHours).toBe(0)
    // w-1 official: (12.000.000 + 800.000 + 500.000) / 26 * 10 ngày công
    const dayPay = Math.round((12000000 + 800000 + 500000) / 26)
    expect(w1.totalPay).toBe(10 * dayPay)
  })

  it('công nhân nghỉ phép cả tháng -> 0 ngày công, có ngày nghỉ', () => {
    const rows = monthlySummaries({ yearMonth: '2026-06' })
    const w3 = rows.find((r) => r.workerId === 'w-3')!
    expect(w3.totalWorkdays).toBe(0)
    expect(w3.totalLeaveDays).toBe(10)
  })

  it('filter theo search (mã và tên nhân viên)', () => {
    expect(monthlySummaries({ yearMonth: '2026-06', search: 'CN001' })).toHaveLength(1)
    expect(monthlySummaries({ yearMonth: '2026-06', search: 'Hùng' }).map((r) => r.workerId)).toEqual(['w-1'])
  })

  it('status submitted khi còn ngày chờ duyệt, approve xong -> approved', () => {
    const before = monthlySummaries({ yearMonth: '2026-06' }).find((r) => r.workerId === 'w-6')!
    expect(before.status).toBe('submitted')
    approveMonthInDb('w-6', '2026-06')
    const after = monthlySummaries({ yearMonth: '2026-06' }).find((r) => r.workerId === 'w-6')!
    expect(after.status).toBe('approved')
    expect(entriesFor('w-6', '2026-06').every((e) => e.status === 'approved')).toBe(true)
  })

  it('computeDayPay: HĐ chính thức prorate theo 26 công, ngày vắng = 0, HĐ khoán = 0', () => {
    const paid = computeDayPay({
      contractType: 'official',
      dayType: 'workday',
      regularHours: 8,
      overtimeHours: 0,
      baseSalary: 9000000,
      allowanceResponsibility: 500000,
      allowanceAttendance: 300000,
    })
    expect(paid).toBe(Math.round(9800000 / 26))
    const absent = computeDayPay({
      contractType: 'official',
      dayType: 'absent',
      regularHours: 0,
      overtimeHours: 0,
      baseSalary: 9000000,
      allowanceResponsibility: 500000,
      allowanceAttendance: 300000,
    })
    expect(absent).toBe(0)
    const piece = computeDayPay({
      contractType: 'piece_rate',
      dayType: 'workday',
      regularHours: 8,
      overtimeHours: 0,
    })
    expect(piece).toBe(0)
  })
})
