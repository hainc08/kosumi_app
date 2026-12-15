import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor'

describe('Customers (e2e)', () => {
  let app: INestApplication
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = mod.createNestApplication()
    app.setGlobalPrefix('api')
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
    app.useGlobalInterceptors(new ResponseInterceptor())
    await app.init()
  })
  afterAll(async () => { await app.close() })

  let createdId: string
  it('POST /api/customers tạo mới + sinh code + contacts với primary rule', async () => {
    const res = await request(app.getHttpServer()).post('/api/customers')
      .send({
        name: 'Công ty Test E2E',
        type: 'domestic',
        taxCode: '0123456789',
        contacts: [
          { fullName: 'Nguyễn Văn A', title: 'Giám đốc', phone: '0900000001', email: 'a@test.com' },
          { fullName: 'Trần Thị B', title: 'Kế toán', phone: '0900000002', email: 'b@test.com' },
        ],
      }).expect(201)
    expect(res.body.data.code).toMatch(/^KH\d{3}$/)
    expect(res.body.data.contacts).toHaveLength(2)
    expect(res.body.data.contacts[0].isPrimary).toBe(true)
    expect(res.body.data.contacts[1].isPrimary).toBe(false)
    expect(res.body.data.primaryContact.fullName).toBe('Nguyễn Văn A')
    createdId = res.body.data.id
  })

  it('GET /api/customers trả mảng trong envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/customers').expect(200)
    expect(Array.isArray(res.body.data)).toBe(true)
  })

  it('GET /api/customers/:id trả customer kèm contacts[]', async () => {
    const res = await request(app.getHttpServer()).get(`/api/customers/${createdId}`).expect(200)
    expect(res.body.data.id).toBe(createdId)
    expect(Array.isArray(res.body.data.contacts)).toBe(true)
    expect(res.body.data.contacts).toHaveLength(2)
  })

  it('PUT /api/customers/:id thay thế toàn bộ contacts', async () => {
    const res = await request(app.getHttpServer()).put(`/api/customers/${createdId}`)
      .send({
        name: 'Công ty Test E2E',
        type: 'domestic',
        contacts: [
          { fullName: 'Lê Văn C', title: 'Trưởng phòng', phone: '0900000003', email: 'c@test.com' },
        ],
      }).expect(200)
    expect(res.body.data.contacts).toHaveLength(1)
    expect(res.body.data.contacts[0].isPrimary).toBe(true)
    expect(res.body.data.contacts[0].fullName).toBe('Lê Văn C')

    const get = await request(app.getHttpServer()).get(`/api/customers/${createdId}`).expect(200)
    expect(get.body.data.contacts).toHaveLength(1)
    expect(get.body.data.contacts[0].fullName).toBe('Lê Văn C')
  })

  it('POST /api/customers chấp nhận type mới + industry; lọc ?type=domestic không 400', async () => {
    const res = await request(app.getHttpServer()).post('/api/customers')
      .send({
        name: 'Hộ KD Cơ khí Test',
        type: 'household',
        industry: 'Cơ khí chính xác',
        contacts: [{ fullName: 'Người LH', title: 'Chủ', phone: '0900000009', email: 'h@test.com' }],
      }).expect(201)
    expect(res.body.data.type).toBe('household')
    expect(res.body.data.industry).toBe('Cơ khí chính xác')

    const list = await request(app.getHttpServer()).get('/api/customers').query({ type: 'domestic' }).expect(200)
    expect(Array.isArray(list.body.data)).toBe(true)
  })

  it('DELETE /api/customers/:id soft delete', async () => {
    await request(app.getHttpServer()).delete(`/api/customers/${createdId}`).expect(200)
    await request(app.getHttpServer()).get(`/api/customers/${createdId}`).expect(404)
  })

  describe('bước 3: lịch sử, trạng thái, chống trùng MST, giữ người liên hệ', () => {
    let custId: string
    let keepContactId: string
    let usedContactId: string
    const taxCode = `09${Date.now().toString().slice(-8)}`

    it('POST tạo khách hàng; MST được chuẩn hóa (bỏ khoảng trắng, dấu chấm)', async () => {
      const res = await request(app.getHttpServer()).post('/api/customers').send({
        name: 'KH Lịch sử E2E', type: 'domestic', taxCode: ` ${taxCode.slice(0, 4)}.${taxCode.slice(4)} `,
        contacts: [{ fullName: 'LH Giữ' }, { fullName: 'LH Dùng trong báo giá' }],
      }).expect(201)
      custId = res.body.data.id
      expect(res.body.data.taxCode).toBe(taxCode)
      keepContactId = res.body.data.contacts[0].id
      usedContactId = res.body.data.contacts[1].id
    })

    it('POST trùng MST → 409 DUPLICATE_TAX_CODE kèm khách hàng đã có', async () => {
      const res = await request(app.getHttpServer()).post('/api/customers')
        .send({ name: 'Trùng MST', type: 'domestic', taxCode }).expect(409)
      expect(res.body.error).toBe('DUPLICATE_TAX_CODE')
      expect(res.body.existing.id).toBe(custId)
    })

    it('tạo báo giá cho khách hàng (dự án mới), dùng người liên hệ thứ 2', async () => {
      await request(app.getHttpServer()).post('/api/quotes').send({
        projectId: '', newProjectName: 'Dự án KH Lịch sử E2E', customerId: custId, contactId: usedContactId,
        title: 'BG lịch sử', quoteDate: '2026-06-15', taxRate: 10, validityDays: 14, deliveryDays: 30, paymentTerms: '50-50',
        items: [{ itemName: 'HM', unit: 'cái', quantity: 2, unitPrice: 500000 }],
        paymentSteps: [{ percentage: 100, description: '1 lần' }],
      }).expect(201)
    })

    it('GET /:id/history trả dự án + báo giá với tổng tiền sau thuế', async () => {
      const res = await request(app.getHttpServer()).get(`/api/customers/${custId}/history`).expect(200)
      const h = res.body.data
      expect(h.projects).toHaveLength(1)
      expect(h.quotes).toHaveLength(1)
      expect(h.quotes[0].totalAmount).toBe(1100000)
      expect(h.quotes[0].contactName).toBe('LH Dùng trong báo giá')
      expect(h.quotes[0].projectName).toBe('Dự án KH Lịch sử E2E')
      expect(h.summary).toMatchObject({ projectCount: 1, quoteCount: 1, revenue: 0, pendingTotal: 0, lastQuoteDate: '2026-06-15' })
    })

    it('PUT không gửi contacts → giữ nguyên người liên hệ', async () => {
      const res = await request(app.getHttpServer()).put(`/api/customers/${custId}`).send({ notes: 'ghi chú' }).expect(200)
      expect(res.body.data.contacts.map((c: { id: string }) => c.id)).toEqual([keepContactId, usedContactId])
    })

    it('PUT bỏ người liên hệ đang dùng trong báo giá → 409 CONTACT_IN_USE', async () => {
      const res = await request(app.getHttpServer()).put(`/api/customers/${custId}`)
        .send({ contacts: [{ id: keepContactId, fullName: 'LH Giữ' }] }).expect(409)
      expect(res.body.error).toBe('CONTACT_IN_USE')
    })

    it('PUT có id → sửa tại chỗ, giữ id; đổi thứ tự thì người đầu là liên hệ chính', async () => {
      const res = await request(app.getHttpServer()).put(`/api/customers/${custId}`).send({
        contacts: [
          { id: usedContactId, fullName: 'LH Dùng (đã sửa)', phone: '0911' },
          { id: keepContactId, fullName: 'LH Giữ' },
          { fullName: 'LH Mới' },
        ],
      }).expect(200)
      const cs = res.body.data.contacts
      expect(cs[0]).toMatchObject({ id: usedContactId, fullName: 'LH Dùng (đã sửa)', phone: '0911', isPrimary: true })
      expect(cs[1]).toMatchObject({ id: keepContactId, isPrimary: false })
      expect(cs[2].id).toBeTruthy()
      const h = await request(app.getHttpServer()).get(`/api/customers/${custId}/history`).expect(200)
      expect(h.body.data.quotes[0].contactName).toBe('LH Dùng (đã sửa)')
    })

    it('PUT với id người liên hệ của khách khác → 400', async () => {
      await request(app.getHttpServer()).put(`/api/customers/${custId}`)
        .send({ contacts: [{ id: '00000000-0000-4000-8000-000000000000', fullName: 'X' }] }).expect(400)
    })

    it('PATCH /:id/status đổi trạng thái; giá trị lạ → 400', async () => {
      const res = await request(app.getHttpServer()).patch(`/api/customers/${custId}/status`).send({ status: 'inactive' }).expect(200)
      expect(res.body.data.status).toBe('inactive')
      await request(app.getHttpServer()).patch(`/api/customers/${custId}/status`).send({ status: 'bogus' }).expect(400)
    })

    it('DELETE khách hàng đang có dự án/báo giá → 409 CUSTOMER_HAS_REFERENCES', async () => {
      const res = await request(app.getHttpServer()).delete(`/api/customers/${custId}`).expect(409)
      expect(res.body).toMatchObject({ error: 'CUSTOMER_HAS_REFERENCES', projectCount: 1, quoteCount: 1 })
    })
  })
})
