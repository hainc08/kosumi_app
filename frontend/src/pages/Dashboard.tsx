import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IconCurrencyDong, IconFileInvoice, IconBuildingFactory2, IconUsers, IconAlertTriangle,
  IconCalendarCheck, IconTrophy, IconChecklist,
} from '@tabler/icons-react'
import { useDashboardOverview } from '@/api/dashboard'
import type { DashboardOverview } from '@/api/dashboard'
import { useWorkerAllocation } from '@/api/tasks'
import { formatCompactVnd, formatCurrency, formatDate } from '@/utils/format'
import { PageShell } from '@/components/layout/PageShell'
import { KpiCard } from '@/components/ui/KpiCard'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { RevenueBarChart } from '@/components/dashboard/RevenueBarChart'
import { QUOTE_STATUS_VARIANT } from '@/components/quotes/QuoteDetailDrawer'
import { PROJECT_STATUS_VARIANT } from '@/components/projects/ProjectDetailDrawer'
import { QUOTE_STATUS_LABELS, PROJECT_STATUS_LABELS } from '@/types'
import type { QuoteStatus, ProjectStatus } from '@/types'
import './Dashboard.css'

const BAR_COLOR: Record<QuoteStatus, string> = {
  draft: 'var(--color-text-3)', pending: 'var(--color-amber)', approved: 'var(--color-green)',
  po_received: 'var(--color-purple)', rejected: 'var(--color-red)',
}

/** % thay đổi so với năm trước; null nếu năm trước = 0. */
function yearChange(cur: number, prev: number): { text: string; type: 'up' | 'down' | 'neutral' } {
  if (!prev) return { text: 'Báo giá đã duyệt + có PO', type: 'neutral' }
  const pct = Math.round(((cur - prev) / prev) * 100)
  return { text: `${pct >= 0 ? '+' : ''}${pct}% so với năm trước`, type: pct >= 0 ? 'up' : 'down' }
}

function deadlineLabel(daysLeft: number): { text: string; variant: 'red' | 'amber' | 'gray' } {
  if (daysLeft < 0) return { text: `Trễ ${-daysLeft} ngày`, variant: 'red' }
  if (daysLeft === 0) return { text: 'Hôm nay', variant: 'amber' }
  return { text: `Còn ${daysLeft} ngày`, variant: daysLeft <= 7 ? 'amber' : 'gray' }
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboardOverview()

  return (
    <PageShell title="Dashboard" subtitle="Tổng quan hoạt động Kosumi">
      {isLoading && <div className="dash-card dash-card--pad"><LoadingSkeleton rows={6} columns={4} /></div>}
      {isError && <div className="dash-card dash-card--pad dash-empty">Không tải được số liệu dashboard. Thử tải lại trang.</div>}
      {data && <Overview d={data} />}
    </PageShell>
  )
}

function Overview({ d }: { d: DashboardOverview }) {
  const [revView, setRevView] = useState<'month' | 'year'>('month')
  const change = yearChange(d.revenue.yearTotal, d.revenue.prevYearTotal)
  const maxStatusTotal = Math.max(1, ...d.quotes.byStatus.map((s) => s.total))

  return (
    <>
      {/* ── KPI chính ── */}
      <div className="kpi-row">
        <KpiCard label={`Doanh thu năm ${d.year}`} value={formatCompactVnd(d.revenue.yearTotal)}
          icon={<IconCurrencyDong size={16} />} iconColor="var(--color-purple)" change={change.text} changeType={change.type} />
        <KpiCard label="Báo giá chờ duyệt" value={formatCompactVnd(d.quotes.pendingTotal)}
          icon={<IconFileInvoice size={16} />} iconColor="var(--color-amber)" change={`${d.quotes.pendingCount} báo giá`} />
        <KpiCard label="Dự án đang triển khai" value={d.projects.running}
          icon={<IconBuildingFactory2 size={16} />} iconColor="var(--color-blue)"
          change={d.projects.overdue ? `${d.projects.overdue} dự án trễ hạn` : 'Không có dự án trễ hạn'}
          changeType={d.projects.overdue ? 'down' : 'up'} />
        <KpiCard label="Công nhân đang làm" value={`${d.workers.working}/${d.workers.active}`}
          icon={<IconUsers size={16} />} iconColor="var(--color-green)" change={`${d.workers.off} đang nghỉ`} />
      </div>

      {/* ── Doanh thu + Báo giá ── */}
      <div className="dash-split">
        <section className="dash-card dash-card--pad">
          <div className="dash-head">
            <div className="dash-mini-title">Doanh thu {revView === 'month' ? `theo tháng — năm ${d.year}` : 'theo năm'}</div>
            <div className="dash-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={revView === 'month'} className={revView === 'month' ? 'is-active' : ''} onClick={() => setRevView('month')}>Tháng</button>
              <button type="button" role="tab" aria-selected={revView === 'year'} className={revView === 'year' ? 'is-active' : ''} onClick={() => setRevView('year')}>Năm</button>
            </div>
          </div>
          {revView === 'month'
            ? <RevenueBarChart data={d.revenue.byMonth.map((v, i) => ({ label: `T${i + 1}`, value: v }))} color="var(--color-blue)" />
            : <RevenueBarChart data={d.revenue.byYear.map((y) => ({ label: String(y.year), value: y.total }))} color="var(--color-purple)" />}
        </section>

        <section className="dash-card dash-card--pad">
          <div className="dash-head">
            <div className="dash-mini-title"><IconFileInvoice size={14} color="var(--color-amber)" /> Báo giá theo trạng thái</div>
            <Link to="/quotes" className="dash-link">Xem tất cả</Link>
          </div>
          <ul className="dash-bars">
            {d.quotes.byStatus.map((s) => (
              <li key={s.status} className="dash-bar">
                <div className="dash-bar__top">
                  <span><Badge variant={QUOTE_STATUS_VARIANT[s.status as QuoteStatus]}>{QUOTE_STATUS_LABELS[s.status as QuoteStatus]}</Badge> <span className="dash-muted">{s.count}</span></span>
                  <strong title={formatCurrency(s.total)}>{formatCompactVnd(s.total)}</strong>
                </div>
                <ProgressBar value={(s.total / maxStatusTotal) * 100} color={BAR_COLOR[s.status as QuoteStatus]} size="sm" />
              </li>
            ))}
          </ul>
          <div className="dash-foot">
            Tỉ lệ chốt năm {d.year}: <strong>{d.quotes.winRate === null ? '—' : `${d.quotes.winRate}%`}</strong>
          </div>
        </section>
      </div>

      {/* ── Dự án sắp tới hạn + Nhân sự ── */}
      <div className="dash-split">
        <section className="dash-card">
          <div className="dash-card__title">
            <IconAlertTriangle size={14} color="var(--color-red)" /> Dự án trễ hạn / sắp tới hạn
            <Link to="/projects" className="dash-link dash-link--right">Xem dự án</Link>
          </div>
          {d.projects.upcoming.length === 0
            ? <div className="dash-empty">Không có dự án nào tới hạn trong 14 ngày tới</div>
            : (
              <table className="dash-table">
                <thead>
                  <tr><th>Dự án</th><th>Hạn</th><th>Tiến độ</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {d.projects.upcoming.map((p) => {
                    const dl = deadlineLabel(p.daysLeft)
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="dash-table__name">{p.code} · {p.name}</div>
                          {p.customerName && <div className="dash-muted">{p.customerName}</div>}
                        </td>
                        <td className="dash-nowrap">
                          <div>{formatDate(p.deadline)}</div>
                          <Badge variant={dl.variant}>{dl.text}</Badge>
                        </td>
                        <td className="dash-progress"><ProgressBar value={p.progressPct} showLabel size="sm" /></td>
                        <td><Badge variant={PROJECT_STATUS_VARIANT[p.status as ProjectStatus]}>{PROJECT_STATUS_LABELS[p.status as ProjectStatus]}</Badge></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          <div className="dash-foot dash-foot--pad">
            {d.projects.total} dự án · {d.projects.running} đang triển khai · {d.projects.paused} chưa bắt đầu / tạm dừng · {d.projects.completed} hoàn thành · {d.projects.withInstallation} có lắp đặt
          </div>
        </section>

        <div className="dash-col">
          <section className="dash-card dash-card--pad">
            <div className="dash-mini-title">
              <IconCalendarCheck size={14} color="var(--color-green)" /> Chấm công {d.attendance.date ? (d.attendance.date === d.today ? 'hôm nay' : `ngày ${formatDate(d.attendance.date)}`) : ''}
            </div>
            {d.attendance.date
              ? (
                <div className="dash-stat-grid">
                  <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-green)' }}>{d.attendance.present}</div><div className="dash-stat__label">Đi làm</div></div>
                  <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-amber)' }}>{d.attendance.leave}</div><div className="dash-stat__label">Nghỉ phép / lễ</div></div>
                  <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-red)' }}>{d.attendance.absent}</div><div className="dash-stat__label">Vắng</div></div>
                  <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-purple)' }}>{d.attendance.overtimeHours}h</div><div className="dash-stat__label">Tăng ca</div></div>
                </div>
              )
              : <div className="dash-empty">Chưa có dữ liệu chấm công</div>}
          </section>

          <section className="dash-card dash-card--pad">
            <div className="dash-mini-title"><IconUsers size={14} color="var(--color-blue)" /> Công nhân đang làm theo nơi</div>
            <div className="dash-stat-grid">
              <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-blue)' }}>{d.workers.atFactory}</div><div className="dash-stat__label">Tại nhà máy</div></div>
              <div className="dash-stat"><div className="dash-stat__val" style={{ color: 'var(--color-amber)' }}>{d.workers.atConstruction}</div><div className="dash-stat__label">Tại công trường</div></div>
            </div>
          </section>
        </div>
      </div>

      {/* ── Khách hàng + Phân bổ công nhân ── */}
      <div className="dash-split dash-split--even">
        <section className="dash-card">
          <div className="dash-card__title">
            <IconTrophy size={14} color="var(--color-purple)" /> Top khách hàng năm {d.year}
            <Link to="/customers" className="dash-link dash-link--right">Xem khách hàng</Link>
          </div>
          {d.topCustomers.length === 0
            ? <div className="dash-empty">Chưa có báo giá nào được duyệt trong năm</div>
            : (
              <ol className="dash-rank">
                {d.topCustomers.map((c, i) => (
                  <li key={c.id} className="dash-rank__row">
                    <span className="dash-rank__no">{i + 1}</span>
                    <span className="dash-rank__name">{c.name}<span className="dash-muted"> · {c.quoteCount} báo giá</span></span>
                    <strong title={formatCurrency(c.revenue)}>{formatCompactVnd(c.revenue)}</strong>
                  </li>
                ))}
              </ol>
            )}
          <div className="dash-foot dash-foot--pad">
            {d.customers.total} khách hàng · {d.customers.active} đang hoạt động · {d.customers.newThisYear} mới trong năm
          </div>
        </section>

        <WorkerAllocationCard />
      </div>
    </>
  )
}

/** Công nhân đang làm theo hạng mục (Dự án / Đầu mục / Hạng mục). */
function WorkerAllocationCard() {
  const { data: allocation = [] } = useWorkerAllocation()
  return (
    <section className="dash-card">
      <div className="dash-card__title">
        <IconChecklist size={14} color="var(--color-purple)" /> Công nhân theo hạng mục
        <Link to="/assign" className="dash-link dash-link--right">Giao việc</Link>
      </div>
      <ul className="dash-alloc">
        {allocation.map((a) => (
          <li key={a.taskId} className="dash-alloc__row">
            <span className="dash-alloc__path">
              {a.projectName}<span className="dash-alloc__sep"> / </span>{a.section || '—'}<span className="dash-alloc__sep"> / </span>{a.title}
            </span>
            <strong className="dash-alloc__count">{a.workerCount} người</strong>
          </li>
        ))}
        {allocation.length === 0 && <li className="dash-empty">Chưa có công nhân đang làm việc</li>}
      </ul>
    </section>
  )
}
