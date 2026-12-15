import { z } from 'zod'
import type { Customer, CustomerStatus, CustomerType, CreateCustomerDto } from '@/types'

/** contactId: id người liên hệ đã lưu (không đặt tên `id` vì useFieldArray dùng `id` làm key riêng). */
export interface ContactRow { contactId?: string; fullName: string; title: string; phone: string; email: string }
export interface CustomerFormShape {
  name: string
  type: CustomerType
  status: CustomerStatus
  taxCode: string
  address: string
  website: string
  industry: string
  notes: string
  defaultValidityDays: string
  defaultDeliveryDays: string
  defaultPaymentTerms: string
  defaultWarrantyNote: string
  defaultSpecialNote: string
  contacts: ContactRow[]
}

const intStr = (msg: string) => z.string().refine((v) => {
  const n = Number(v)
  return v !== '' && Number.isInteger(n) && n >= 0
}, msg)

const optionalEmail = z.string().refine(
  (v) => {
    const trimmed = v.trim()
    if (!trimmed) return true
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  },
  'Email không đúng định dạng',
)

const optionalPhone = z.string().refine(
  (v) => {
    const trimmed = v.trim()
    if (!trimmed) return true
    return /^[0-9+\s]+$/.test(trimmed)
  },
  'Số điện thoại chỉ gồm chữ số, khoảng trắng và dấu +',
)

export const customerSchema = z.object({
  name: z.string().min(1, 'Bắt buộc nhập tên khách hàng'),
  type: z.enum(['domestic', 'foreign', 'state', 'household', 'individual']),
  status: z.enum(['active', 'pending', 'inactive']),
  taxCode: z.string(),
  address: z.string(),
  website: z.string(),
  industry: z.string(),
  notes: z.string(),
  defaultValidityDays: intStr('Số ngày không hợp lệ'),
  defaultDeliveryDays: intStr('Số ngày không hợp lệ'),
  defaultPaymentTerms: z.string(),
  defaultWarrantyNote: z.string(),
  defaultSpecialNote: z.string(),
  contacts: z.array(z.object({
    contactId: z.string().optional(),
    fullName: z.string().min(1, 'Nhập họ tên'),
    title: z.string(),
    phone: optionalPhone,
    email: optionalEmail,
  })).min(1, 'Cần ít nhất 1 người liên hệ'),
})

export const emptyCustomerForm: CustomerFormShape = {
  name: '', type: 'domestic', status: 'active', taxCode: '', address: '', website: '', industry: '', notes: '',
  defaultValidityDays: '10', defaultDeliveryDays: '50', defaultPaymentTerms: '30-25-35-10',
  defaultWarrantyNote: '', defaultSpecialNote: '',
  contacts: [{ fullName: '', title: '', phone: '', email: '' }],
}

export function customerToForm(c: Customer): CustomerFormShape {
  return {
    name: c.name, type: c.type, status: c.status, taxCode: c.taxCode ?? '', address: c.address ?? '',
    website: c.website ?? '', industry: c.industry ?? '', notes: c.notes ?? '',
    defaultValidityDays: String(c.defaultValidityDays), defaultDeliveryDays: String(c.defaultDeliveryDays),
    defaultPaymentTerms: c.defaultPaymentTerms, defaultWarrantyNote: c.defaultWarrantyNote ?? '',
    defaultSpecialNote: c.defaultSpecialNote ?? '',
    contacts: (c.contacts ?? []).map((ct) => ({
      contactId: ct.id, fullName: ct.fullName, title: ct.title ?? '', phone: ct.phone ?? '', email: ct.email ?? '',
    })),
  }
}

export function formToCreateDto(v: CustomerFormShape): CreateCustomerDto {
  return {
    name: v.name, type: v.type, status: v.status, taxCode: v.taxCode || undefined, address: v.address || undefined,
    website: v.website || undefined, industry: v.industry || undefined,
    defaultValidityDays: Number(v.defaultValidityDays), defaultDeliveryDays: Number(v.defaultDeliveryDays),
    defaultPaymentTerms: v.defaultPaymentTerms,
    defaultWarrantyNote: v.defaultWarrantyNote || undefined, defaultSpecialNote: v.defaultSpecialNote || undefined,
    notes: v.notes || undefined,
    // Gửi kèm id người liên hệ cũ để backend sửa tại chỗ (giữ liên kết với báo giá).
    contacts: v.contacts.map((c, i) => ({
      ...(c.contactId ? { id: c.contactId } : {}),
      fullName: c.fullName, title: c.title || null, phone: c.phone.trim() || null, email: c.email.trim() || null,
      isPrimary: i === 0, sortOrder: i,
    })),
  }
}
