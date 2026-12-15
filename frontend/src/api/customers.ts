import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { mockRequest } from './client'
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './http'
import { db, nextId } from '@/mocks/db'
import type { BadgeVariant } from '@/components/ui/Badge'
import type {
  Customer,
  CustomerApiError,
  CustomerContact,
  CustomerHistory,
  CustomerStatus,
  CreateCustomerDto,
} from '@/types'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export interface CustomerFilters { search?: string; type?: string; status?: string }

export const CUSTOMER_STATUS_VARIANT: Record<CustomerStatus, BadgeVariant> = {
  active: 'green',
  pending: 'amber',
  inactive: 'gray',
}

const REVENUE_STATUSES = new Set(['approved', 'po_received'])
const now = () => new Date().toISOString()

/** Chuẩn hóa MST để so trùng: bỏ khoảng trắng, dấu chấm, gạch nối (khớp backend). */
export function normalizeTaxCode(v: string | null | undefined): string | null {
  const t = (v ?? '').replace(/[\s.-]/g, '')
  return t ? t : null
}

/** Bóc lỗi API từ axios interceptor (đã bóc response.data), raw AxiosError hoặc lỗi mock. */
export function parseCustomerApiError(err: unknown): CustomerApiError {
  const raw = err as { response?: { status?: number; data?: Record<string, unknown> } } & Record<string, unknown>
  const data = raw?.response?.data && typeof raw.response.data === 'object' ? raw.response.data : raw
  const statusCode = typeof data?.statusCode === 'number'
    ? data.statusCode
    : typeof raw?.response?.status === 'number'
      ? raw.response.status
      : undefined
  const message = typeof data?.message === 'string' && data.message.trim()
    ? data.message
    : err instanceof Error && err.message
      ? err.message
      : 'Có lỗi xảy ra, vui lòng thử lại'
  const existing = data?.existing && typeof data.existing === 'object'
    ? data.existing as { id: string; code: string; name: string }
    : undefined
  const quotes = Array.isArray(data?.quotes) ? data.quotes.map(String) : undefined

  return {
    statusCode,
    message,
    error: typeof data?.error === 'string' ? data.error : undefined,
    existing,
    quotes,
    projectCount: typeof data?.projectCount === 'number' ? data.projectCount : undefined,
    quoteCount: typeof data?.quoteCount === 'number' ? data.quoteCount : undefined,
  }
}

function nextCustomerCode(existing: string[]): string {
  const nums = existing.map((c) => parseInt(c.replace(/^KH/, ''), 10)).filter((n) => !Number.isNaN(n))
  const max = nums.length ? Math.max(...nums) : 0
  return 'KH' + String(max + 1).padStart(3, '0')
}

function assertTaxCodeUniqueInDb(taxCode: string | null, excludeId?: string): void {
  if (!taxCode) return
  const dup = db.customers.find(
    (c) => c.id !== excludeId && normalizeTaxCode(c.taxCode) === taxCode,
  )
  if (dup) {
    const err: CustomerApiError = {
      statusCode: 409,
      message: `Mã số thuế ${taxCode} đã có ở khách hàng ${dup.code} - ${dup.name}`,
      error: 'DUPLICATE_TAX_CODE',
      existing: { id: dup.id, code: dup.code, name: dup.name },
    }
    throw err
  }
}

function buildContacts(customerId: string, raw: CreateCustomerDto['contacts']): CustomerContact[] {
  const list = raw ?? []
  return list.map((c, i) => ({
    id: c.id ?? nextId('ct'), customerId, fullName: c.fullName, title: c.title ?? null,
    phone: c.phone ?? null, email: c.email ?? null, isPrimary: i === 0, sortOrder: i,
  }))
}

export function filterCustomers(list: Customer[], f: CustomerFilters): Customer[] {
  return list.filter((c) => {
    if (f.type && c.type !== f.type) return false
    if (f.status && c.status !== f.status) return false
    if (f.search) {
      const q = f.search.toLowerCase()
      const inContacts = (c.contacts ?? []).some((ct) => ct.fullName.toLowerCase().includes(q))
      if (!c.name.toLowerCase().includes(q) && !c.code.toLowerCase().includes(q) &&
          !(c.taxCode ?? '').toLowerCase().includes(q) && !inContacts) return false
    }
    return true
  })
}

export function createCustomerInDb(dto: CreateCustomerDto): Customer {
  const taxCode = normalizeTaxCode(dto.taxCode)
  assertTaxCodeUniqueInDb(taxCode)

  const id = nextId('cust')
  const code = nextCustomerCode(db.customers.map((c) => c.code))
  const contacts = buildContacts(id, dto.contacts)
  const primary = contacts.find((c) => c.isPrimary)
  const customer: Customer = {
    id, code, name: dto.name, type: dto.type, industry: dto.industry ?? null, taxCode,
    address: dto.address ?? null, website: dto.website ?? null, status: dto.status ?? 'active',
    defaultValidityDays: dto.defaultValidityDays ?? 10, defaultDeliveryDays: dto.defaultDeliveryDays ?? 50,
    defaultPaymentTerms: dto.defaultPaymentTerms ?? '30-25-35-10',
    defaultWarrantyNote: dto.defaultWarrantyNote ?? null, defaultSpecialNote: dto.defaultSpecialNote ?? null,
    notes: dto.notes ?? null, createdAt: now(), updatedAt: now(),
    contacts,
    primaryContact: primary ? { fullName: primary.fullName, phone: primary.phone, email: primary.email } : undefined,
    projectCount: 0, quoteCount: 0, totalContractValue: 0,
  }
  db.customers.unshift(customer)
  return customer
}

export function updateCustomerInDb(id: string, dto: CreateCustomerDto): Customer | undefined {
  const c = db.customers.find((x) => x.id === id)
  if (!c) return undefined

  const nextTaxCode = 'taxCode' in dto ? normalizeTaxCode(dto.taxCode) : c.taxCode
  if (nextTaxCode !== normalizeTaxCode(c.taxCode)) {
    assertTaxCodeUniqueInDb(nextTaxCode, id)
  }

  let contacts = c.contacts ?? []
  if (dto.contacts !== undefined) {
    const existing = c.contacts ?? []
    const keepIds = new Set(dto.contacts.map((ct) => ct.id).filter(Boolean) as string[])
    const toDelete = existing.filter((ct) => ct.id && !keepIds.has(ct.id))
    if (toDelete.length) {
      const deletedIds = new Set(toDelete.map((ct) => ct.id as string))
      const used = db.quotes.filter((q) => q.contactId && deletedIds.has(q.contactId))
      if (used.length) {
        const names = toDelete
          .filter((ct) => used.some((q) => q.contactId === ct.id))
          .map((ct) => ct.fullName)
        const err: CustomerApiError = {
          statusCode: 409,
          message: `Không thể xóa người liên hệ ${names.join(', ')} vì đang có trong báo giá ${used.map((q) => q.code).join(', ')}`,
          error: 'CONTACT_IN_USE',
          quotes: used.map((q) => q.code),
        }
        throw err
      }
    }
    contacts = buildContacts(id, dto.contacts)
  }

  const primary = contacts.find((ct) => ct.isPrimary)
  Object.assign(c, {
    name: dto.name, type: dto.type, industry: dto.industry ?? null, taxCode: nextTaxCode, address: dto.address ?? null,
    website: dto.website ?? null, status: dto.status ?? c.status,
    defaultValidityDays: dto.defaultValidityDays ?? c.defaultValidityDays,
    defaultDeliveryDays: dto.defaultDeliveryDays ?? c.defaultDeliveryDays,
    defaultPaymentTerms: dto.defaultPaymentTerms ?? c.defaultPaymentTerms,
    defaultWarrantyNote: dto.defaultWarrantyNote ?? null, defaultSpecialNote: dto.defaultSpecialNote ?? null,
    notes: dto.notes ?? null, updatedAt: now(), contacts,
    primaryContact: primary ? { fullName: primary.fullName, phone: primary.phone, email: primary.email } : undefined,
  })
  return c
}

export function updateCustomerStatusInDb(id: string, status: CustomerStatus): Customer | undefined {
  const c = db.customers.find((x) => x.id === id)
  if (!c) return undefined
  c.status = status
  c.updatedAt = now()
  return { ...c }
}

export function deleteCustomerInDb(id: string): void {
  const idx = db.customers.findIndex((x) => x.id === id)
  if (idx === -1) return
  const projectCount = db.projects.filter((p) => p.customerId === id).length
  const quoteCount = db.quotes.filter((q) => q.customerId === id).length
  if (projectCount > 0 || quoteCount > 0) {
    const err: CustomerApiError = {
      statusCode: 409,
      message: `Không thể xóa: khách hàng đang có ${projectCount} dự án và ${quoteCount} báo giá. Hãy chuyển sang "Ngừng hợp tác" thay vì xóa.`,
      error: 'CUSTOMER_HAS_REFERENCES',
      projectCount,
      quoteCount,
    }
    throw err
  }
  db.customers.splice(idx, 1)
}

export function getCustomerHistoryInDb(id: string): CustomerHistory {
  const customer = db.customers.find((c) => c.id === id)
  const contactNameById = new Map<string, string>()
  for (const ct of customer?.contacts ?? []) {
    if (ct.id) contactNameById.set(ct.id, ct.fullName)
  }

  const projects = db.projects
    .filter((p) => p.customerId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      status: p.status,
      deadline: p.deadline,
      contractValue: p.contractValue,
      progressPct: p.progressPct,
    }))

  const projectNameById = new Map(db.projects.map((p) => [p.id, p.name]))
  const quotes = db.quotes
    .filter((q) => q.customerId === id)
    .sort((a, b) => b.quoteDate.localeCompare(a.quoteDate) || b.code.localeCompare(a.code))
    .map((q) => {
      const items = db.quoteItems.filter((it) => it.quoteId === q.id)
      const subtotal = items.reduce((s, it) => s + it.amount, 0)
      const totalAmount = items.length
        ? Math.round(subtotal * (1 + q.taxRate / 100) * 100) / 100
        : (q.totalAmount ?? 0)
      return {
        id: q.id,
        code: q.code,
        title: q.title,
        status: q.status,
        quoteDate: q.quoteDate,
        totalAmount,
        projectId: q.projectId,
        projectName: projectNameById.get(q.projectId) ?? null,
        contactName: q.contactId ? (contactNameById.get(q.contactId) ?? null) : null,
      }
    })

  const sum = (rows: typeof quotes) => Math.round(rows.reduce((s, q) => s + q.totalAmount, 0) * 100) / 100

  return {
    summary: {
      projectCount: projects.length,
      quoteCount: quotes.length,
      revenue: sum(quotes.filter((q) => REVENUE_STATUSES.has(q.status))),
      pendingTotal: sum(quotes.filter((q) => q.status === 'pending')),
      lastQuoteDate: quotes[0]?.quoteDate ?? null,
    },
    projects,
    quotes,
  }
}

function invalidateCustomerRelated(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['customers'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useCustomers(filters: CustomerFilters = {}) {
  return useQuery<Customer[]>({
    queryKey: ['customers', filters],
    queryFn: () => USE_MOCK
      ? mockRequest(() => filterCustomers(db.customers, filters))
      : apiGet<Customer[]>('/customers', { params: filters }),
  })
}

export function useCustomer(id: string | null) {
  return useQuery<Customer | null>({
    queryKey: ['customers', id],
    queryFn: () => USE_MOCK
      ? mockRequest(() => db.customers.find((c) => c.id === id) ?? null)
      : apiGet<Customer>(`/customers/${id}`),
    enabled: !!id,
    retry: false,
  })
}

export function useCustomerHistory(id: string | null) {
  return useQuery<CustomerHistory>({
    queryKey: ['customers', id, 'history'],
    queryFn: () => USE_MOCK
      ? mockRequest(() => getCustomerHistoryInDb(id!))
      : apiGet<CustomerHistory>(`/customers/${id}/history`),
    enabled: !!id,
    retry: false,
  })
}

export function useCreateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateCustomerDto) => USE_MOCK
      ? mockRequest(() => createCustomerInDb(dto))
      : apiPost<Customer>('/customers', dto),
    onSuccess: () => invalidateCustomerRelated(qc),
  })
}

export function useUpdateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CreateCustomerDto }) => USE_MOCK
      ? mockRequest(() => updateCustomerInDb(id, dto))
      : apiPut<Customer>(`/customers/${id}`, dto),
    onSuccess: () => invalidateCustomerRelated(qc),
  })
}

export function useUpdateCustomerStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CustomerStatus }) => USE_MOCK
      ? mockRequest(() => updateCustomerStatusInDb(id, status))
      : apiPatch<Customer>(`/customers/${id}/status`, { status }),
    onSuccess: () => invalidateCustomerRelated(qc),
  })
}

export function useDeleteCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => USE_MOCK
      ? mockRequest(() => deleteCustomerInDb(id))
      : apiDelete(`/customers/${id}`),
    onSuccess: () => invalidateCustomerRelated(qc),
  })
}
