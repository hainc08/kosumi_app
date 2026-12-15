"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const dashboard_overview_1 = require("./dashboard.overview");
let DashboardService = class DashboardService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async overview(now = new Date()) {
        const today = (0, dashboard_overview_1.vnToday)(now);
        const q = (sql, params = []) => this.dataSource.query(sql, params);
        const [quotes, projects, workers, lastDate, customers] = await Promise.all([
            q(`
        SELECT q.id, q.status, DATE_FORMAT(q.quote_date, '%Y-%m-%d') AS quoteDate,
               q.customer_id AS customerId, c.code AS customerCode, c.name AS customerName,
               ROUND(COALESCE(it.subtotal, 0) * (1 + q.tax_rate / 100), 2) AS total
        FROM quotes q
        LEFT JOIN (SELECT quote_id, SUM(amount) AS subtotal FROM quote_items GROUP BY quote_id) it ON it.quote_id = q.id
        LEFT JOIN customers c ON c.id = q.customer_id
        WHERE q.deleted_at IS NULL`),
            q(`
        SELECT p.id, p.code, p.name, p.status, DATE_FORMAT(p.deadline, '%Y-%m-%d') AS deadline,
               p.progress_pct AS progressPct, c.name AS customerName,
               EXISTS(SELECT 1 FROM quotes x WHERE x.project_id = p.id AND x.has_installation = 1 AND x.deleted_at IS NULL) AS hasInstallation
        FROM projects p
        LEFT JOIN customers c ON c.id = p.customer_id
        WHERE p.deleted_at IS NULL`),
            q(`
        SELECT w.status, s.type AS siteType, COUNT(*) AS count
        FROM workers w
        LEFT JOIN sites s ON s.id = w.site_id
        WHERE w.deleted_at IS NULL
        GROUP BY w.status, s.type`),
            q(`SELECT DATE_FORMAT(MAX(work_date), '%Y-%m-%d') AS d FROM timesheet_entries WHERE work_date <= ?`, [today]),
            q(`
        SELECT status, YEAR(created_at) AS createdYear, COUNT(*) AS count
        FROM customers
        WHERE deleted_at IS NULL
        GROUP BY status, YEAR(created_at)`),
        ]);
        const attendanceDate = lastDate[0]?.d ?? null;
        const attendance = attendanceDate
            ? await q(`
          SELECT day_type AS dayType, COUNT(*) AS count, SUM(overtime_hours) AS overtimeHours
          FROM timesheet_entries WHERE work_date = ?
          GROUP BY day_type`, [attendanceDate])
            : [];
        return (0, dashboard_overview_1.assembleOverview)({
            today,
            quotes: quotes.map((r) => ({ ...r, total: Number(r.total) })),
            projects: projects.map((r) => ({ ...r, progressPct: Number(r.progressPct), hasInstallation: Number(r.hasInstallation) === 1 })),
            workers: workers.map((r) => ({ ...r, count: Number(r.count) })),
            attendanceDate,
            attendance: attendance.map((r) => ({ ...r, count: Number(r.count), overtimeHours: Number(r.overtimeHours ?? 0) })),
            customers: customers.map((r) => ({ ...r, count: Number(r.count), createdYear: Number(r.createdYear) })),
        });
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map