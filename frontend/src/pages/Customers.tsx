import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconBuildingStore, IconFileInvoice, IconCurrencyDong, IconPlus, IconX } from '@tabler/icons-react'
import {
  CUSTOMER_STATUS_LABELS,
  CUSTOMER_TYPE_LABELS,
  type Customer,
  type CustomerStatus,
  type CustomerType,
} from '@/types'
import { CUSTOMER_STATUS_VARIANT, useCustomers } from '@/api/customers'
import { formatCurrency } from '@/utils/format'
import { PageShell } from '@/components/layout/PageShell'
import { KpiCard } from '@/components/ui/KpiCard'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { SearchBox } from '@/components/ui/SearchBox'
import { FilterSelect } from '@/components/ui/FilterSelect'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CustomerForm } from '@/components/customers/CustomerForm'
import './Customers.css'

export default function CustomersPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [formOpen, setFormOpen] = useState(false)

  const { data: all = [] } = useCustomers({})
  const { data: customers = [], isLoading } = useCustomers({ search, type, status })

  const hasFilters = Boolean(search || type || status)
  const resetFilters = () => { setSearch(''); setType(''); setStatus('') }

  const kpis = useMemo(() => ({
    total: all.length,
    withQuotes: all.filter((c) => (c.quoteCount ?? 0) > 0).length,
    value: all.reduce((s, c) => s + (c.totalContractValue ?? 0), 0),
  }), [all])

  const columns: Column<Customer>[] = [
    {
      key: 'name', header: 'Khách hàng',
      render: (c) => (
        <div className="cell-cust">
          <div className="cell-cust__name">{c.name}</div>
          <div className="cell-cust__code">{c.code}</div>
        </div>
      ),
    },
    { key: 'type', header: 'Loại', render: (c) => CUSTOMER_TYPE_LABELS[c.type] },
    {
      key: 'status', header: 'Trạng thái',
      render: (c) => (
        <Badge variant={CUSTOMER_STATUS_VARIANT[c.status]} dot>
          {CUSTOMER_STATUS_LABELS[c.status]}
        </Badge>
      ),
    },
    {
      key: 'contact', header: 'Liên hệ chính',
      render: (c) => c.primaryContact ? (
        <div><div>{c.primaryContact.fullName}</div><div className="cell-cust__sub">{c.primaryContact.phone ?? ''}</div></div>
      ) : '—',
    },
    { key: 'projects', header: 'Dự án', align: 'center', render: (c) => c.projectCount ?? 0 },
    { key: 'quotes', header: 'Báo giá', align: 'center', render: (c) => c.quoteCount ?? 0 },
    {
      key: 'value', header: 'Tổng giá trị', align: 'right',
      render: (c) => <span className="cell-cust__num">{formatCurrency(c.totalContractValue ?? 0)}</span>,
    },
    { key: 'industry', header: 'Ngành nghề', render: (c) => c.industry || '—' },
  ]

  const emptyText = hasFilters
    ? 'Không tìm thấy khách hàng phù hợp với bộ lọc hiện tại'
    : 'Chưa có khách hàng nào. Bấm "Thêm khách hàng" để tạo mới.'

  return (
    <PageShell
      title="Khách hàng" subtitle="Quản lý đối tác"
      actions={
        <Button variant="primary" icon={<IconPlus size={15} />} onClick={() => setFormOpen(true)}>
          Thêm khách hàng
        </Button>
      }
    >
      <div className="kpi-row">
        <KpiCard label="Tổng khách hàng" value={kpis.total} icon={<IconBuildingStore size={16} />} iconColor="var(--color-blue)" />
        <KpiCard label="Có báo giá" value={kpis.withQuotes} icon={<IconFileInvoice size={16} />} iconColor="var(--color-green)" />
        <KpiCard label="Tổng giá trị HĐ" value={formatCurrency(kpis.value)} icon={<IconCurrencyDong size={16} />} iconColor="var(--color-purple)" />
      </div>

      <div className="toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Tìm tên, mã, MST, liên hệ..." width="260px" />
        <FilterSelect
          value={type}
          onChange={setType}
          placeholder="Tất cả loại"
          options={(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((k) => ({ value: k, label: CUSTOMER_TYPE_LABELS[k] }))}
        />
        <FilterSelect
          value={status}
          onChange={setStatus}
          placeholder="Tất cả trạng thái"
          options={(Object.keys(CUSTOMER_STATUS_LABELS) as CustomerStatus[]).map((k) => ({ value: k, label: CUSTOMER_STATUS_LABELS[k] }))}
        />
        {hasFilters && (
          <Button size="sm" icon={<IconX size={13} />} onClick={resetFilters}>
            Xóa bộ lọc
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={customers}
        loading={isLoading}
        rowKey={(c) => c.id}
        onRowClick={(c) => navigate(`/customers/${c.id}`)}
        emptyText={emptyText}
      />

      <CustomerForm open={formOpen} customer={null} onClose={() => setFormOpen(false)} />
    </PageShell>
  )
}
