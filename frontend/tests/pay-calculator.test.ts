import { describe, it, expect } from 'vitest'
import { estimateMonthlyPay, calculateDayPay } from '@/utils/pay-calculator'

describe('pay-calculator', () => {
  it('official: ước tính tháng = lương cơ bản + phụ cấp trách nhiệm + chuyên cần', () => {
    expect(estimateMonthlyPay({
      contractType: 'official',
      baseSalary: 12000000,
      allowanceResponsibility: 800000,
      allowanceAttendance: 500000,
    })).toBe(13300000)
  })

  it('probation: ước tính tháng = lương cơ bản + phụ cấp', () => {
    expect(estimateMonthlyPay({
      contractType: 'probation',
      baseSalary: 7000000,
      allowanceAttendance: 300000,
    })).toBe(7300000)
  })

  it('piece_rate: không ước tính lương tháng (trả 0)', () => {
    expect(estimateMonthlyPay({ contractType: 'piece_rate', ratePerUnit: 150000 })).toBe(0)
  })

  it('calculateDayPay: HĐ chính thức/thử việc chia 26 công, HĐ khoán trả 0', () => {
    expect(calculateDayPay({
      contractType: 'official',
      baseSalary: 8000000,
      allowanceResponsibility: 500000,
      allowanceAttendance: 0,
    })).toBe(Math.round(8500000 / 26))
    expect(calculateDayPay({ contractType: 'piece_rate', baseSalary: 8000000 })).toBe(0)
  })
})
