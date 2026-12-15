import { describe, it, expect, beforeEach } from 'vitest'
import { mockRequest } from '@/api/client'
import { db } from '@/mocks/db'
import { seedCustomers } from '@/mocks/seed/customers'
import { seedProjects } from '@/mocks/seed/projects'
import { seedQuotes, seedQuoteItems } from '@/mocks/seed/quotes'
import {
  createCustomerInDb,
  deleteCustomerInDb,
  filterCustomers,
  getCustomerHistoryInDb,
  parseCustomerApiError,
  updateCustomerInDb,
  updateCustomerStatusInDb,
} from '@/api/customers'
import {
  customerSchema,
  customerToForm,
  emptyCustomerForm,
  formToCreateDto,
} from '@/components/customers/customerFormShape'

beforeEach(() => {
  db.customers = structuredClone(seedCustomers)
  db.projects = structuredClone(seedProjects)
  db.quotes = structuredClone(seedQuotes)
  db.quoteItems = structuredClone(seedQuoteItems) as typeof db.quoteItems
})

describe('customers mock logic', () => {
  it('createCustomerInDb sinh code KH00x + contact đầu là primary', () => {
    const before = db.customers.length
    const c = createCustomerInDb({
      name: 'Công ty TNHH Thử Nghiệm',
      type: 'domestic',
      contacts: [
        { fullName: 'Ông A', title: 'GĐ', phone: '0900000000', email: null, isPrimary: false, sortOrder: 0 },
        { fullName: 'Bà B', title: 'KT', phone: null, email: null, isPrimary: false, sortOrder: 1 },
      ],
    })
    expect(db.customers.length).toBe(before + 1)
    expect(c.code).toBe('KH005')
    expect(c.contacts?.[0].isPrimary).toBe(true)
    expect(c.contacts?.[1].isPrimary).toBe(false)
    expect(c.primaryContact?.fullName).toBe('Ông A')
  })

  it('filterCustomers lọc theo type, status và search (gồm tên liên hệ)', () => {
    expect(filterCustomers(db.customers, { type: 'foreign' }).length).toBe(1)
    expect(filterCustomers(db.customers, { search: 'minh anh' }).length).toBe(1)
    expect(filterCustomers(db.customers, { status: 'pending' }).length).toBe(1)
  })

  it('mock trùng MST chuẩn hóa ném lỗi 409 DUPLICATE_TAX_CODE kèm existing', () => {
    let caught: unknown
    try {
      createCustomerInDb({
        name: 'Công ty Trùng MST',
        type: 'domestic',
        taxCode: '030.123-4567',
        contacts: [{ fullName: 'Anh C', title: null, phone: null, email: null, isPrimary: true, sortOrder: 0 }],
      })
    } catch (err) {
      caught = err
    }
    const parsed = parseCustomerApiError(caught)
    expect(parsed.statusCode).toBe(409)
    expect(parsed.error).toBe('DUPLICATE_TAX_CODE')
    expect(parsed.existing).toEqual({
      id: 'cust-1',
      code: 'KH001',
      name: 'Công ty CP Đầu tư Aeon Việt Nam',
    })
  })

  it('mockRequest reject đúng lỗi 409 khi resolver ném lỗi trùng MST', async () => {
    await expect(
      mockRequest(() => createCustomerInDb({
        name: 'Công ty Trùng MST Async',
        type: 'domestic',
        taxCode: '0301234567',
        contacts: [{ fullName: 'Anh C', title: null, phone: null, email: null, isPrimary: true, sortOrder: 0 }],
      }), 0),
    ).rejects.toMatchObject({
      statusCode: 409,
      error: 'DUPLICATE_TAX_CODE',
    })
  })

  it('mock xóa người liên hệ đang dùng trong báo giá ném 409 CONTACT_IN_USE', () => {
    const cust1 = db.customers.find((c) => c.id === 'cust-1')!
    let caught: unknown
    try {
      updateCustomerInDb(cust1.id, {
        name: cust1.name,
        type: cust1.type,
        taxCode: cust1.taxCode ?? undefined,
        // Bỏ ct-1 (đang dùng trong quote-1 / WS0087), chỉ giữ ct-2
        contacts: [
          { id: 'ct-2', fullName: 'Lê Thị Hoa', title: 'Kế toán trưởng', phone: '0903333444', email: 'hoa.lt@aeon.com.vn', isPrimary: true, sortOrder: 0 },
        ],
      })
    } catch (err) {
      caught = err
    }
    const parsed = parseCustomerApiError(caught)
    expect(parsed.statusCode).toBe(409)
    expect(parsed.error).toBe('CONTACT_IN_USE')
    expect(parsed.quotes).toEqual(['WS0087'])
  })

  it('mock xóa khách có dự án/báo giá ném 409 CUSTOMER_HAS_REFERENCES; khách chưa có giao dịch xóa được', () => {
    let caught: unknown
    try {
      deleteCustomerInDb('cust-1')
    } catch (err) {
      caught = err
    }
    const parsed = parseCustomerApiError(caught)
    expect(parsed.statusCode).toBe(409)
    expect(parsed.error).toBe('CUSTOMER_HAS_REFERENCES')
    expect(parsed.projectCount).toBe(1)
    expect(parsed.quoteCount).toBe(1)

    const fresh = createCustomerInDb({
      name: 'Khách mới chưa giao dịch',
      type: 'individual',
      contacts: [{ fullName: 'Anh D', title: null, phone: null, email: null, isPrimary: true, sortOrder: 0 }],
    })
    deleteCustomerInDb(fresh.id)
    expect(db.customers.find((c) => c.id === fresh.id)).toBeUndefined()
  })

  it('getCustomerHistoryInDb tính dự án, báo giá, doanh thu và updateCustomerStatusInDb đổi trạng thái', () => {
    const history = getCustomerHistoryInDb('cust-1')
    expect(history.summary.projectCount).toBe(1)
    expect(history.summary.quoteCount).toBe(1)
    expect(history.summary.revenue).toBeGreaterThan(0)
    expect(history.summary.lastQuoteDate).toBe('2026-06-01')
    expect(history.quotes[0].contactName).toBe('Nguyễn Thanh Tùng')

    const updated = updateCustomerStatusInDb('cust-1', 'inactive')
    expect(updated?.status).toBe('inactive')
  })
})

describe('parseCustomerApiError', () => {
  it('đọc lỗi 409 từ cả dạng đã bóc bởi interceptor lẫn raw AxiosError', () => {
    const unwrapped = parseCustomerApiError({
      statusCode: 409,
      error: 'DUPLICATE_TAX_CODE',
      message: 'Mã số thuế 0108889999 đã có ở khách hàng KH003 - Samsung Engineering Vietnam',
      existing: { id: 'cust-3', code: 'KH003', name: 'Samsung Engineering Vietnam' },
    })
    expect(unwrapped.error).toBe('DUPLICATE_TAX_CODE')
    expect(unwrapped.existing?.code).toBe('KH003')

    const axiosLike = parseCustomerApiError({
      response: {
        status: 409,
        data: {
          statusCode: 409,
          error: 'CUSTOMER_HAS_REFERENCES',
          message: 'Không thể xóa',
          projectCount: 2,
          quoteCount: 3,
        },
      },
    })
    expect(axiosLike.statusCode).toBe(409)
    expect(axiosLike.error).toBe('CUSTOMER_HAS_REFERENCES')
    expect(axiosLike.projectCount).toBe(2)
    expect(axiosLike.quoteCount).toBe(3)
  })
})

describe('customerFormShape', () => {
  it('customerToForm và formToCreateDto giữ nguyên contactId khi sửa & đổi thứ tự liên hệ', () => {
    const cust1 = seedCustomers[0]
    const formVal = customerToForm(cust1)
    expect(formVal.contacts[0].contactId).toBe('ct-1')
    expect(formVal.contacts[1].contactId).toBe('ct-2')

    // Đảo thứ tự người liên hệ + thêm 1 người mới
    const reordered = {
      ...formVal,
      contacts: [
        formVal.contacts[1],
        formVal.contacts[0],
        { fullName: 'Người mới', title: 'Sale', phone: '+84 909 111 222', email: 'new@aeon.com.vn' },
      ],
    }
    const dto = formToCreateDto(reordered)
    expect(dto.contacts?.[0].id).toBe('ct-2')
    expect(dto.contacts?.[0].isPrimary).toBe(true)
    expect(dto.contacts?.[1].id).toBe('ct-1')
    expect(dto.contacts?.[1].isPrimary).toBe(false)
    expect(dto.contacts?.[2].id).toBeUndefined()
    expect(dto.contacts?.[2].sortOrder).toBe(2)
  })

  it('customerSchema kiểm tra định dạng email và số điện thoại khi có nhập', () => {
    const bad = customerSchema.safeParse({
      ...emptyCustomerForm,
      name: 'Công ty Test',
      contacts: [{ fullName: 'Nguyễn A', title: '', phone: '0903-abc', email: 'sai-email' }],
    })
    expect(bad.success).toBe(false)

    const good = customerSchema.safeParse({
      ...emptyCustomerForm,
      name: 'Công ty Test',
      contacts: [{ fullName: 'Nguyễn A', title: '', phone: '+84 903 111 222', email: 'a@kosumi.vn' }],
    })
    expect(good.success).toBe(true)
  })
})
