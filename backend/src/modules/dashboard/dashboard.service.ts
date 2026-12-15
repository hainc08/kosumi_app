import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import {
  assembleOverview, vnToday, DashboardOverview,
  QuoteRow, ProjectRow, WorkerCountRow, AttendanceRow, CustomerCountRow,
} from './dashboard.overview'

/**
 * Số liệu dashboard tổng quan. Mỗi bảng chỉ 1 query gọn (tổng hợp/1 dòng mỗi bản ghi chính),
 * không tải quote_items hay danh sách đầy đủ về FE như trước.
 */
@Injectable()
export class DashboardService {
  constructor(private dataSource: DataSource) {}

  async overview(now: Date = new Date()): Promise<DashboardOverview> {
    const today = vnToday(now)
    const q = <T>(sql: string, params: unknown[] = []) => this.dataSource.query(sql, params) as Promise<T[]>

    const [quotes, projects, workers, lastDate, customers] = await Promise.all([
      q<Omit<QuoteRow, 'total'> & { total: string | number }>(`
        SELECT q.id, q.status, DATE_FORMAT(q.quote_date, '%Y-%m-%d') AS quoteDate,
               q.customer_id AS customerId, c.code AS customerCode, c.name AS customerName,
               ROUND(COALESCE(it.subtotal, 0) * (1 + q.tax_rate / 100), 2) AS total
        FROM quotes q
        LEFT JOIN (SELECT quote_id, SUM(amount) AS subtotal FROM quote_items GROUP BY quote_id) it ON it.quote_id = q.id
        LEFT JOIN customers c ON c.id = q.customer_id
        WHERE q.deleted_at IS NULL`),
      q<Omit<ProjectRow, 'hasInstallation' | 'progressPct'> & { hasInstallation: number | string; progressPct: number | string }>(`
        SELECT p.id, p.code, p.name, p.status, DATE_FORMAT(p.deadline, '%Y-%m-%d') AS deadline,
               p.progress_pct AS progressPct, c.name AS customerName,
               EXISTS(SELECT 1 FROM quotes x WHERE x.project_id = p.id AND x.has_installation = 1 AND x.deleted_at IS NULL) AS hasInstallation
        FROM projects p
        LEFT JOIN customers c ON c.id = p.customer_id
        WHERE p.deleted_at IS NULL`),
      q<Omit<WorkerCountRow, 'count'> & { count: string | number }>(`
        SELECT w.status, s.type AS siteType, COUNT(*) AS count
        FROM workers w
        LEFT JOIN sites s ON s.id = w.site_id
        WHERE w.deleted_at IS NULL
        GROUP BY w.status, s.type`),
      // Ngày chấm công gần nhất (<= hôm nay): đầu ngày chưa ai chấm thì vẫn thấy số của hôm trước.
      q<{ d: string | null }>(`SELECT DATE_FORMAT(MAX(work_date), '%Y-%m-%d') AS d FROM timesheet_entries WHERE work_date <= ?`, [today]),
      q<Omit<CustomerCountRow, 'count' | 'createdYear'> & { count: string | number; createdYear: string | number }>(`
        SELECT status, YEAR(created_at) AS createdYear, COUNT(*) AS count
        FROM customers
        WHERE deleted_at IS NULL
        GROUP BY status, YEAR(created_at)`),
    ])

    const attendanceDate = lastDate[0]?.d ?? null
    const attendance = attendanceDate
      ? await q<Omit<AttendanceRow, 'count' | 'overtimeHours'> & { count: string | number; overtimeHours: string | number | null }>(`
          SELECT day_type AS dayType, COUNT(*) AS count, SUM(overtime_hours) AS overtimeHours
          FROM timesheet_entries WHERE work_date = ?
          GROUP BY day_type`, [attendanceDate])
      : []

    // mysql2 trả DECIMAL/COUNT dạng string → ép số.
    return assembleOverview({
      today,
      quotes: quotes.map((r) => ({ ...r, total: Number(r.total) })),
      projects: projects.map((r) => ({ ...r, progressPct: Number(r.progressPct), hasInstallation: Number(r.hasInstallation) === 1 })),
      workers: workers.map((r) => ({ ...r, count: Number(r.count) })),
      attendanceDate,
      attendance: attendance.map((r) => ({ ...r, count: Number(r.count), overtimeHours: Number(r.overtimeHours ?? 0) })),
      customers: customers.map((r) => ({ ...r, count: Number(r.count), createdYear: Number(r.createdYear) })),
    })
  }
}
