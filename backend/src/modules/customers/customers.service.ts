import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, EntityManager, In, IsNull, Not, Repository } from 'typeorm'
import { Customer } from './entities/customer.entity'
import { CustomerContact } from './entities/customer-contact.entity'
import { Project } from '../projects/entities/project.entity'
import { Quote } from '../quotes/entities/quote.entity'
import { CreateCustomerDto } from './dto/create-customer.dto'
import { CreateCustomerContactDto } from './dto/create-customer-contact.dto'
import { UpdateCustomerDto } from './dto/update-customer.dto'
import { QueryCustomerDto } from './dto/query-customer.dto'
import { makeCode } from '../../common/utils/code.util'

export type CustomerWithContacts = Customer & {
  contacts: CustomerContact[]
  primaryContact?: { fullName: string; phone: string | null; email: string | null }
  projectCount: number
  quoteCount: number
  totalContractValue: number
}

/** Lịch sử giao dịch của 1 khách hàng: dự án + báo giá (kèm tổng tiền sau thuế). */
export interface CustomerHistory {
  summary: { projectCount: number; quoteCount: number; revenue: number; pendingTotal: number; lastQuoteDate: string | null }
  projects: {
    id: string; code: string; name: string; status: string; deadline: string
    contractValue: number | null; progressPct: number
  }[]
  quotes: {
    id: string; code: string; title: string; status: string; quoteDate: string
    totalAmount: number; projectId: string; projectName: string | null; contactName: string | null
  }[]
}

/** Báo giá được tính là doanh thu (khớp dashboard). */
const REVENUE_STATUSES = ['approved', 'po_received']

/** Chuẩn hóa MST để so trùng: bỏ khoảng trắng, dấu chấm, gạch nối. */
export function normalizeTaxCode(v: string | null | undefined): string | null {
  const t = (v ?? '').replace(/[\s.\-]/g, '')
  return t ? t : null
}

type CustomerAgg = { projectCount: number; quoteCount: number; totalContractValue: number }
const ZERO_AGG: CustomerAgg = { projectCount: 0, quoteCount: 0, totalContractValue: 0 }

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer) private repo: Repository<Customer>,
    @InjectRepository(CustomerContact) private contactRepo: Repository<CustomerContact>,
    private dataSource: DataSource,
  ) {}

  /** Đếm số dự án/báo giá và tổng giá trị hợp đồng theo từng khách hàng (batch, tránh N+1). */
  private async loadAggregates(ids: string[]): Promise<Map<string, CustomerAgg>> {
    const map = new Map<string, CustomerAgg>()
    for (const id of ids) map.set(id, { projectCount: 0, quoteCount: 0, totalContractValue: 0 })
    if (ids.length === 0) return map

    const [projRows, quoteRows] = await Promise.all([
      this.dataSource.getRepository(Project).createQueryBuilder('p')
        .select('p.customerId', 'cid')
        .addSelect('COUNT(*)', 'cnt')
        .addSelect('COALESCE(SUM(p.contract_value), 0)', 'total')
        .where('p.customerId IN (:...ids)', { ids })
        .andWhere('p.deletedAt IS NULL')
        .groupBy('p.customerId')
        .getRawMany<{ cid: string; cnt: string; total: string }>(),
      this.dataSource.getRepository(Quote).createQueryBuilder('q')
        .select('q.customerId', 'cid')
        .addSelect('COUNT(*)', 'cnt')
        .where('q.customerId IN (:...ids)', { ids })
        .andWhere('q.deletedAt IS NULL')
        .groupBy('q.customerId')
        .getRawMany<{ cid: string; cnt: string }>(),
    ])
    for (const r of projRows) {
      const a = map.get(r.cid)
      if (a) { a.projectCount = Number(r.cnt); a.totalContractValue = Number(r.total) }
    }
    for (const r of quoteRows) {
      const a = map.get(r.cid)
      if (a) a.quoteCount = Number(r.cnt)
    }
    return map
  }

  /** Gắn contacts (sắp theo sortOrder), primaryContact và aggregate (số dự án/báo giá, tổng giá trị) cho 1 customer. */
  private enrich(customer: Customer, contacts: CustomerContact[], agg: CustomerAgg): CustomerWithContacts {
    const sorted = [...contacts].sort((a, b) => a.sortOrder - b.sortOrder)
    const primary = sorted.find((c) => c.isPrimary)
    return {
      ...customer,
      contacts: sorted,
      primaryContact: primary
        ? { fullName: primary.fullName, phone: primary.phone, email: primary.email }
        : undefined,
      projectCount: agg.projectCount,
      quoteCount: agg.quoteCount,
      totalContractValue: agg.totalContractValue,
    }
  }

  async findAll(q: QueryCustomerDto): Promise<CustomerWithContacts[]> {
    const qb = this.repo.createQueryBuilder('c').where('c.deleted_at IS NULL')
    if (q.search) {
      qb.andWhere(
        '(c.name LIKE :s OR c.code LIKE :s OR c.tax_code LIKE :s OR EXISTS (SELECT 1 FROM customer_contacts cc WHERE cc.customer_id = c.id AND cc.full_name LIKE :s))',
        { s: `%${q.search}%` },
      )
    }
    if (q.type) qb.andWhere('c.type = :type', { type: q.type })
    if (q.status) qb.andWhere('c.status = :status', { status: q.status })
    const customers = await qb.orderBy('c.created_at', 'DESC').getMany()
    if (customers.length === 0) return []

    const ids = customers.map((c) => c.id)
    const [contacts, aggById] = await Promise.all([
      this.contactRepo.find({ where: { customerId: In(ids) } }),
      this.loadAggregates(ids),
    ])
    const byCustomer = new Map<string, CustomerContact[]>()
    for (const ct of contacts) {
      const list = byCustomer.get(ct.customerId) ?? []
      list.push(ct)
      byCustomer.set(ct.customerId, list)
    }
    return customers.map((c) => this.enrich(c, byCustomer.get(c.id) ?? [], aggById.get(c.id) ?? ZERO_AGG))
  }

  async findOne(id: string): Promise<CustomerWithContacts> {
    const customer = await this.repo.findOne({ where: { id } })
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng')
    const [contacts, aggById] = await Promise.all([
      this.contactRepo.find({ where: { customerId: id } }),
      this.loadAggregates([id]),
    ])
    return this.enrich(customer, contacts, aggById.get(id) ?? ZERO_AGG)
  }

  /** Tạo entity contact theo "primary rule": contact đầu tiên = isPrimary true, sortOrder = index. */
  private buildContactEntities(customerId: string, raw: CreateCustomerContactDto[] | undefined): CustomerContact[] {
    const list = raw ?? []
    return list.map((c, i) =>
      this.contactRepo.create({
        customerId,
        fullName: c.fullName,
        title: c.title ?? null,
        phone: c.phone ?? null,
        email: c.email ?? null,
        isPrimary: i === 0,
        sortOrder: i,
      }),
    )
  }

  /** 409 nếu MST đã thuộc khách hàng khác (chưa xóa). */
  private async assertTaxCodeUnique(taxCode: string | null, excludeId?: string): Promise<void> {
    if (!taxCode) return
    const dup = await this.repo.findOne({
      where: { taxCode, ...(excludeId ? { id: Not(excludeId) } : {}), deletedAt: IsNull() },
    })
    if (dup) {
      throw new ConflictException({
        message: `Mã số thuế ${taxCode} đã có ở khách hàng ${dup.code} - ${dup.name}`,
        error: 'DUPLICATE_TAX_CODE',
        existing: { id: dup.id, code: dup.code, name: dup.name },
      })
    }
  }

  async create(dto: CreateCustomerDto): Promise<CustomerWithContacts> {
    const taxCode = normalizeTaxCode(dto.taxCode)
    await this.assertTaxCodeUnique(taxCode)
    if (dto.contacts?.some((c) => c.id)) throw new BadRequestException('Khách hàng mới: người liên hệ không được có id')
    const result = await this.dataSource.transaction(async (m) => {
      // Đếm CẢ bản đã xóa mềm để mã tăng đơn điệu, tránh trùng `code` (unique) sau khi xóa.
      const count = await m.count(Customer, { withDeleted: true })
      const customer = m.create(Customer, {
        name: dto.name,
        type: dto.type,
        industry: dto.industry ?? null,
        taxCode,
        address: dto.address ?? null,
        website: dto.website ?? null,
        status: dto.status ?? 'active',
        defaultValidityDays: dto.defaultValidityDays ?? 10,
        defaultDeliveryDays: dto.defaultDeliveryDays ?? 50,
        defaultPaymentTerms: dto.defaultPaymentTerms ?? '30-25-35-10',
        defaultWarrantyNote: dto.defaultWarrantyNote ?? null,
        defaultSpecialNote: dto.defaultSpecialNote ?? null,
        notes: dto.notes ?? null,
        code: makeCode('KH', count + 1),
      })
      const saved = await m.save(customer)

      const contacts = this.buildContactEntities(saved.id, dto.contacts)
      const savedContacts = contacts.length ? await m.save(CustomerContact, contacts) : []

      return { customer: saved, contacts: savedContacts }
    })
    // Khách hàng mới chưa có dự án/báo giá nào → aggregate = 0.
    return this.enrich(result.customer, result.contacts, ZERO_AGG)
  }

  async update(id: string, dto: UpdateCustomerDto): Promise<CustomerWithContacts> {
    const customer = await this.repo.findOne({ where: { id } })
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng')

    const { contacts, ...customerFields } = dto
    if ('taxCode' in customerFields) {
      const next = normalizeTaxCode(customerFields.taxCode)
      customerFields.taxCode = next as string | undefined
      // Chỉ kiểm tra khi MST thay đổi: dữ liệu cũ có thể đã trùng sẵn, không chặn việc sửa thông tin khác.
      if (next !== normalizeTaxCode(customer.taxCode)) await this.assertTaxCodeUnique(next, id)
    }
    Object.assign(customer, customerFields)

    const result = await this.dataSource.transaction(async (m) => {
      const saved = await m.save(Customer, customer)
      // Không gửi `contacts` = giữ nguyên danh sách người liên hệ.
      const savedContacts = contacts === undefined
        ? await m.find(CustomerContact, { where: { customerId: id } })
        : await this.syncContacts(m, id, contacts)
      return { customer: saved, contacts: savedContacts }
    })
    const aggById = await this.loadAggregates([id])
    return this.enrich(result.customer, result.contacts, aggById.get(id) ?? ZERO_AGG)
  }

  /**
   * Đồng bộ người liên hệ theo id thay vì xóa hết rồi tạo lại, để báo giá đang trỏ tới
   * (quotes.contact_id) không bị mất liên kết. Người liên hệ đang được báo giá dùng thì không cho xóa.
   */
  private async syncContacts(m: EntityManager, customerId: string, list: CreateCustomerContactDto[]): Promise<CustomerContact[]> {
    const existing = await m.find(CustomerContact, { where: { customerId } })
    const existingIds = new Set(existing.map((c) => c.id))
    const unknown = list.filter((c) => c.id && !existingIds.has(c.id))
    if (unknown.length) throw new BadRequestException('Người liên hệ không thuộc khách hàng này')

    const keepIds = new Set(list.filter((c) => c.id).map((c) => c.id as string))
    const toDelete = existing.filter((c) => !keepIds.has(c.id))
    if (toDelete.length) {
      const used = await m.getRepository(Quote).find({
        select: { code: true, contactId: true },
        where: { contactId: In(toDelete.map((c) => c.id)) },
      })
      if (used.length) {
        const names = toDelete.filter((c) => used.some((q) => q.contactId === c.id)).map((c) => c.fullName)
        throw new ConflictException({
          message: `Không thể xóa người liên hệ ${names.join(', ')} vì đang có trong báo giá ${used.map((q) => q.code).join(', ')}`,
          error: 'CONTACT_IN_USE',
          quotes: used.map((q) => q.code),
        })
      }
      await m.delete(CustomerContact, { id: In(toDelete.map((c) => c.id)) })
    }

    const byId = new Map(existing.map((c) => [c.id, c]))
    const rows = list.map((c, i) => {
      const base = c.id ? byId.get(c.id)! : m.create(CustomerContact, { customerId })
      return Object.assign(base, {
        fullName: c.fullName,
        title: c.title ?? null,
        phone: c.phone ?? null,
        email: c.email ?? null,
        isPrimary: i === 0,
        sortOrder: i,
      })
    })
    return rows.length ? m.save(CustomerContact, rows) : []
  }

  async updateStatus(id: string, status: string): Promise<CustomerWithContacts> {
    const customer = await this.repo.findOne({ where: { id } })
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng')
    customer.status = status
    await this.repo.save(customer)
    return this.findOne(id)
  }

  async history(id: string): Promise<CustomerHistory> {
    const customer = await this.repo.findOne({ where: { id } })
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng')

    const [projects, quotes] = await Promise.all([
      this.dataSource.query(`
        SELECT p.id, p.code, p.name, p.status, DATE_FORMAT(p.deadline, '%Y-%m-%d') AS deadline,
               p.contract_value AS contractValue, p.progress_pct AS progressPct
        FROM projects p
        WHERE p.customer_id = ? AND p.deleted_at IS NULL
        ORDER BY p.created_at DESC`, [id]) as Promise<Record<string, unknown>[]>,
      this.dataSource.query(`
        SELECT q.id, q.code, q.title, q.status, DATE_FORMAT(q.quote_date, '%Y-%m-%d') AS quoteDate,
               ROUND(COALESCE(it.subtotal, 0) * (1 + q.tax_rate / 100), 2) AS totalAmount,
               q.project_id AS projectId, p.name AS projectName, cc.full_name AS contactName
        FROM quotes q
        LEFT JOIN (SELECT quote_id, SUM(amount) AS subtotal FROM quote_items GROUP BY quote_id) it ON it.quote_id = q.id
        LEFT JOIN projects p ON p.id = q.project_id
        LEFT JOIN customer_contacts cc ON cc.id = q.contact_id
        WHERE q.customer_id = ? AND q.deleted_at IS NULL
        ORDER BY q.quote_date DESC, q.code DESC`, [id]) as Promise<Record<string, unknown>[]>,
    ])

    const quoteRows = quotes.map((q) => ({
      id: String(q.id), code: String(q.code), title: String(q.title), status: String(q.status),
      quoteDate: String(q.quoteDate), totalAmount: Number(q.totalAmount), projectId: String(q.projectId),
      projectName: (q.projectName as string | null) ?? null, contactName: (q.contactName as string | null) ?? null,
    }))
    const sum = (rows: typeof quoteRows) => Math.round(rows.reduce((s, q) => s + q.totalAmount, 0) * 100) / 100

    return {
      summary: {
        projectCount: projects.length,
        quoteCount: quoteRows.length,
        revenue: sum(quoteRows.filter((q) => REVENUE_STATUSES.includes(q.status))),
        pendingTotal: sum(quoteRows.filter((q) => q.status === 'pending')),
        lastQuoteDate: quoteRows[0]?.quoteDate ?? null,
      },
      projects: projects.map((p) => ({
        id: String(p.id), code: String(p.code), name: String(p.name), status: String(p.status), deadline: String(p.deadline),
        contractValue: p.contractValue === null ? null : Number(p.contractValue), progressPct: Number(p.progressPct),
      })),
      quotes: quoteRows,
    }
  }

  async remove(id: string): Promise<void> {
    const customer = await this.repo.findOne({ where: { id } })
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng')
    const agg = (await this.loadAggregates([id])).get(id) ?? ZERO_AGG
    if (agg.projectCount || agg.quoteCount) {
      throw new ConflictException({
        message: `Không thể xóa: khách hàng đang có ${agg.projectCount} dự án và ${agg.quoteCount} báo giá. Hãy chuyển sang "Ngừng hợp tác" thay vì xóa.`,
        error: 'CUSTOMER_HAS_REFERENCES',
        projectCount: agg.projectCount,
        quoteCount: agg.quoteCount,
      })
    }
    await this.repo.softDelete(id)
  }
}
