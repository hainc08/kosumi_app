import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  IconArrowLeft,
  IconBuilding,
  IconCalendar,
  IconChevronDown,
  IconClock,
  IconCurrencyDong,
  IconEdit,
  IconFileInvoice,
  IconMail,
  IconPhone,
  IconTrash,
  IconUsers,
} from '@tabler/icons-react'
import {
  CUSTOMER_STATUS_LABELS,
  CUSTOMER_TYPE_LABELS,
  PAYMENT_TERMS_LABELS,
  PROJECT_STATUS_LABELS,
  QUOTE_STATUS_LABELS,
  type CustomerHistoryProject,
  type CustomerHistoryQuote,
  type CustomerStatus,
  type PaymentTermsPreset,
} from '@/types'
import {
  CUSTOMER_STATUS_VARIANT,
  parseCustomerApiError,
  useCustomer,
  useCustomerHistory,
  useDeleteCustomer,
  useUpdateCustomerStatus,
} from '@/api/customers'
import { PROJECT_STATUS_VARIANT } from '@/components/projects/ProjectDetailDrawer'
import { QUOTE_STATUS_VARIANT } from '@/components/quotes/QuoteDetailDrawer'
import { formatCompactVnd, formatCurrency, formatDate } from '@/utils/format'
import { useToastStore } from '@/stores/toastStore'
import { PageShell } from '@/components/layout/PageShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { KpiCard } from '@/components/ui/KpiCard'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { CustomerForm } from '@/components/customers/CustomerForm'
import './CustomerDetail.css'

type DetailTab = 'info' | 'contacts' | 'projects' | 'quotes'

const STATUS_OPTIONS: CustomerStatus[] = ['active', 'pending', 'inactive']

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="cdet-row">
      <span className="cdet-row__label">{label}</span>
      <span className="cdet-row__value">{value || '—'}</span>
    </div>
  )
}

function normalizeUrl(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToastStore((s) => s.show)

  const [tab, setTab] = useState<DetailTab>('info')
  const [formOpen, setFormOpen] = useState(false)
  const [statusMenuOpen, setStatusMenuOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteBlockedMsg, setDeleteBlockedMsg] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const { data: customer, isLoading, isError } = useCustomer(id ?? null)
  const { data: history, isLoading: historyLoading } = useCustomerHistory(customer ? customer.id : null)
  const updateStatus = useUpdateCustomerStatus()
  const deleteCustomer = useDeleteCustomer()

  useEffect(() => {
    if (!statusMenuOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [statusMenuOpen])

  const handleStatusChange = async (nextStatus: CustomerStatus) => {
    if (!customer) return
    setStatusMenuOpen(false)
    if (customer.status === nextStatus) return
    try {
      await updateStatus.mutateAsync({ id: customer.id, status: nextStatus })
      toast(`✓ Đã chuyển trạng thái sang "${CUSTOMER_STATUS_LABELS[nextStatus]}"`)
    } catch (err) {
      toast(parseCustomerApiError(err).message, 'error')
    }
  }

  const handleConfirmDelete = async () => {
    if (!customer) return
    try {
      await deleteCustomer.mutateAsync(customer.id)
      setConfirmDeleteOpen(false)
      toast('✓ Đã xóa khách hàng')
      navigate('/customers')
    } catch (err) {
      const apiErr = parseCustomerApiError(err)
      setConfirmDeleteOpen(false)
      if (apiErr.error === 'CUSTOMER_HAS_REFERENCES') {
        setDeleteBlockedMsg(apiErr.message)
      } else {
        toast(apiErr.message, 'error')
      }
    }
  }

  const handleSwitchInactive = async () => {
    if (!customer) return
    try {
      await updateStatus.mutateAsync({ id: customer.id, status: 'inactive' })
      setDeleteBlockedMsg(null)
      toast('✓ Đã chuyển khách hàng sang "Ngừng hợp tác"')
    } catch (err) {
      toast(parseCustomerApiError(err).message, 'error')
    }
  }

  if (isLoading) {
    return (
      <PageShell title="Chi tiết khách hàng" subtitle="Đang tải dữ liệu...">
        <div className="cdet-card">
          <LoadingSkeleton rows={4} columns={3} />
        </div>
      </PageShell>
    )
  }

  if (!customer || isError) {
    return (
      <PageShell title="Chi tiết khách hàng" subtitle="Không tìm thấy">
        <div className="cdet-notfound">
          <h2>Không tìm thấy khách hàng</h2>
          <p>Khách hàng này không tồn tại hoặc đã bị xóa khỏi hệ thống.</p>
          <Button variant="primary" icon={<IconArrowLeft size={15} />} onClick={() => navigate('/customers')}>
            Quay lại danh sách
          </Button>
        </div>
      </PageShell>
    )
  }

  const terms = PAYMENT_TERMS_LABELS[customer.defaultPaymentTerms as PaymentTermsPreset] ?? customer.defaultPaymentTerms
  const summary = history?.summary
  const projects = history?.projects ?? []
  const quotes = history?.quotes ?? []
  const contacts = customer.contacts ?? []

  const projectColumns: Column<CustomerHistoryProject>[] = [
    { key: 'code', header: 'Mã', render: (p) => <span className="cdet-mono">{p.code}</span> },
    { key: 'name', header: 'Tên dự án', render: (p) => <span className="cdet-strong">{p.name}</span> },
    { key: 'deadline', header: 'Hạn', render: (p) => <span className="cdet-mono">{formatDate(p.deadline)}</span> },
    {
      key: 'progress', header: 'Tiến độ', width: '160px',
      render: (p) => <ProgressBar value={p.progressPct} showLabel size="sm" />,
    },
    {
      key: 'status', header: 'Trạng thái',
      render: (p) => (
        <Badge variant={PROJECT_STATUS_VARIANT[p.status]} dot>
          {PROJECT_STATUS_LABELS[p.status]}
        </Badge>
      ),
    },
  ]

  const quoteColumns: Column<CustomerHistoryQuote>[] = [
    {
      key: 'code', header: 'Mã',
      render: (q) => (
        <Link to={`/quotes/${q.id}/preview`} className="cdet-quote-link">
          {q.code}
        </Link>
      ),
    },
    { key: 'title', header: 'Tiêu đề', render: (q) => <span className="cdet-strong">{q.title}</span> },
    { key: 'project', header: 'Dự án', render: (q) => q.projectName || '—' },
    { key: 'quoteDate', header: 'Ngày', render: (q) => <span className="cdet-mono">{formatDate(q.quoteDate)}</span> },
    { key: 'contact', header: 'Người liên hệ', render: (q) => q.contactName || '—' },
    {
      key: 'totalAmount', header: 'Tổng tiền', align: 'right',
      render: (q) => <span className="cdet-mono">{formatCurrency(q.totalAmount)}</span>,
    },
    {
      key: 'status', header: 'Trạng thái',
      render: (q) => (
        <Badge variant={QUOTE_STATUS_VARIANT[q.status]} dot>
          {QUOTE_STATUS_LABELS[q.status]}
        </Badge>
      ),
    },
  ]

  return (
    <PageShell
      title={customer.name}
      subtitle={`${customer.code} · ${CUSTOMER_TYPE_LABELS[customer.type]}`}
      actions={
        <Button size="sm" icon={<IconArrowLeft size={14} />} onClick={() => navigate('/customers')}>
          Danh sách
        </Button>
      }
    >
      {/* Đầu trang chi tiết */}
      <div className="cdet-header">
        <div className="cdet-header__info">
          <div className="cdet-header__title-row">
            <h2 className="cdet-header__name">{customer.name}</h2>
            <Badge variant={CUSTOMER_STATUS_VARIANT[customer.status]} dot>
              {CUSTOMER_STATUS_LABELS[customer.status]}
            </Badge>
          </div>
          <div className="cdet-header__meta">
            <span className="cdet-mono">{customer.code}</span>
            <span>·</span>
            <span>{CUSTOMER_TYPE_LABELS[customer.type]}</span>
            {customer.industry && (
              <>
                <span>·</span>
                <Badge variant="blue">{customer.industry}</Badge>
              </>
            )}
          </div>
        </div>

        <div className="cdet-header__actions">
          <Button variant="primary" icon={<IconEdit size={15} />} onClick={() => setFormOpen(true)}>
            Sửa
          </Button>

          <div className="cdet-dropdown" ref={menuRef}>
            <Button
              type="button"
              onClick={() => setStatusMenuOpen((v) => !v)}
              disabled={updateStatus.isPending}
              aria-expanded={statusMenuOpen}
              aria-haspopup="menu"
            >
              Đổi trạng thái <IconChevronDown size={14} />
            </Button>
            {statusMenuOpen && (
              <div className="cdet-dropdown__menu" role="menu">
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    role="menuitem"
                    className={`cdet-dropdown__item ${customer.status === st ? 'cdet-dropdown__item--current' : ''}`}
                    onClick={() => handleStatusChange(st)}
                  >
                    <Badge variant={CUSTOMER_STATUS_VARIANT[st]} dot>
                      {CUSTOMER_STATUS_LABELS[st]}
                    </Badge>
                    {customer.status === st && <span className="cdet-dropdown__check">Hiện tại</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            variant="danger"
            icon={<IconTrash size={15} />}
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={deleteCustomer.isPending}
          >
            Xóa
          </Button>
        </div>
      </div>

      {/* Dải số liệu từ history.summary */}
      <div className="cdet-kpis">
        <KpiCard
          label="Số dự án"
          value={historyLoading ? '…' : (summary?.projectCount ?? 0)}
          icon={<IconBuilding size={16} />}
          iconColor="var(--color-blue)"
        />
        <KpiCard
          label="Số báo giá"
          value={historyLoading ? '…' : (summary?.quoteCount ?? 0)}
          icon={<IconFileInvoice size={16} />}
          iconColor="var(--color-purple)"
        />
        <KpiCard
          label="Doanh thu"
          value={historyLoading ? '…' : formatCompactVnd(summary?.revenue ?? 0)}
          icon={<IconCurrencyDong size={16} />}
          iconColor="var(--color-green)"
        />
        <KpiCard
          label="Báo giá chờ duyệt"
          value={historyLoading ? '…' : formatCompactVnd(summary?.pendingTotal ?? 0)}
          icon={<IconClock size={16} />}
          iconColor="var(--color-amber)"
        />
        <KpiCard
          label="Báo giá gần nhất"
          value={historyLoading ? '…' : (summary?.lastQuoteDate ? formatDate(summary.lastQuoteDate) : '—')}
          icon={<IconCalendar size={16} />}
          iconColor="var(--color-text-2)"
        />
      </div>

      {/* 4 Tabs */}
      <div className="cdet-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'info'}
          className={`cdet-tab ${tab === 'info' ? 'cdet-tab--active' : ''}`}
          onClick={() => setTab('info')}
        >
          Thông tin
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'contacts'}
          className={`cdet-tab ${tab === 'contacts' ? 'cdet-tab--active' : ''}`}
          onClick={() => setTab('contacts')}
        >
          Người liên hệ ({contacts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'projects'}
          className={`cdet-tab ${tab === 'projects' ? 'cdet-tab--active' : ''}`}
          onClick={() => setTab('projects')}
        >
          Dự án ({projects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'quotes'}
          className={`cdet-tab ${tab === 'quotes' ? 'cdet-tab--active' : ''}`}
          onClick={() => setTab('quotes')}
        >
          Báo giá ({quotes.length})
        </button>
      </div>

      {/* Nội dung Tab */}
      {tab === 'info' && (
        <div className="cdet-info-grid">
          <section className="cdet-card">
            <h3 className="cdet-card__title">Thông tin chung</h3>
            <InfoRow label="Mã số thuế" value={customer.taxCode ? <span className="cdet-mono">{customer.taxCode}</span> : null} />
            <InfoRow label="Địa chỉ" value={customer.address} />
            <InfoRow
              label="Website"
              value={customer.website ? (
                <a href={normalizeUrl(customer.website)} target="_blank" rel="noreferrer" className="cdet-link">
                  {customer.website}
                </a>
              ) : null}
            />
            <InfoRow label="Ngành nghề" value={customer.industry} />
            <InfoRow label="Ghi chú" value={customer.notes} />
          </section>

          <section className="cdet-card">
            <h3 className="cdet-card__title">Điều khoản mặc định</h3>
            <InfoRow label="Hiệu lực báo giá" value={`${customer.defaultValidityDays} ngày`} />
            <InfoRow label="Thời gian giao hàng" value={`${customer.defaultDeliveryDays} ngày`} />
            <InfoRow label="Thanh toán" value={terms} />
            <InfoRow label="Bảo hành" value={customer.defaultWarrantyNote} />
            <InfoRow label="Ghi chú đặc biệt" value={customer.defaultSpecialNote} />
          </section>
        </div>
      )}

      {tab === 'contacts' && (
        <section className="cdet-card">
          {contacts.length === 0 ? (
            <div className="cdet-empty">
              <IconUsers size={24} />
              <p>Chưa có người liên hệ</p>
            </div>
          ) : (
            <div className="cdet-contacts">
              {contacts.map((ct, idx) => (
                <div key={ct.id ?? idx} className="cdet-contact-card">
                  <div className="cdet-contact-card__head">
                    <div>
                      <div className="cdet-contact-card__name">{ct.fullName}</div>
                      {ct.title && <div className="cdet-contact-card__role">{ct.title}</div>}
                    </div>
                    {ct.isPrimary && <Badge variant="blue">Liên hệ chính</Badge>}
                  </div>
                  <div className="cdet-contact-card__links">
                    {ct.phone ? (
                      <a href={`tel:${ct.phone.replace(/\s+/g, '')}`} className="cdet-contact-link">
                        <IconPhone size={14} /> <span className="cdet-mono">{ct.phone}</span>
                      </a>
                    ) : (
                      <span className="cdet-muted">Chưa có SĐT</span>
                    )}
                    {ct.email ? (
                      <a href={`mailto:${ct.email}`} className="cdet-contact-link">
                        <IconMail size={14} /> <span>{ct.email}</span>
                      </a>
                    ) : (
                      <span className="cdet-muted">Chưa có email</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'projects' && (
        <DataTable
          columns={projectColumns}
          data={projects}
          loading={historyLoading}
          rowKey={(p) => p.id}
          emptyText="Chưa có dự án"
        />
      )}

      {tab === 'quotes' && (
        <DataTable
          columns={quoteColumns}
          data={quotes}
          loading={historyLoading}
          rowKey={(q) => q.id}
          emptyText="Chưa có báo giá"
        />
      )}

      <CustomerForm open={formOpen} customer={customer} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Xóa khách hàng?"
        message={`Bạn có chắc muốn xóa khách hàng ${customer.code} - ${customer.name}?`}
        confirmLabel={deleteCustomer.isPending ? 'Đang xóa...' : 'Xóa khách hàng'}
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <ConfirmDialog
        open={!!deleteBlockedMsg}
        title="Không thể xóa khách hàng"
        message={deleteBlockedMsg ?? ''}
        confirmLabel={updateStatus.isPending ? 'Đang chuyển...' : 'Chuyển sang Ngừng hợp tác'}
        variant="default"
        onConfirm={handleSwitchInactive}
        onCancel={() => setDeleteBlockedMsg(null)}
      />
    </PageShell>
  )
}
