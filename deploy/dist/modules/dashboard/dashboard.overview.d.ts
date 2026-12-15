export declare const REVENUE_STATUSES: string[];
export declare const DEADLINE_WINDOW_DAYS = 14;
export interface QuoteRow {
    id: string;
    status: string;
    quoteDate: string;
    customerId: string | null;
    customerCode: string | null;
    customerName: string | null;
    total: number;
}
export interface ProjectRow {
    id: string;
    code: string;
    name: string;
    status: string;
    deadline: string;
    progressPct: number;
    customerName: string | null;
    hasInstallation: boolean;
}
export interface WorkerCountRow {
    status: string;
    siteType: string | null;
    count: number;
}
export interface AttendanceRow {
    dayType: string;
    count: number;
    overtimeHours: number;
}
export interface CustomerCountRow {
    status: string;
    createdYear: number;
    count: number;
}
export interface OverviewInput {
    today: string;
    quotes: QuoteRow[];
    projects: ProjectRow[];
    workers: WorkerCountRow[];
    attendanceDate: string | null;
    attendance: AttendanceRow[];
    customers: CustomerCountRow[];
}
export interface DashboardOverview {
    today: string;
    year: number;
    revenue: {
        yearTotal: number;
        prevYearTotal: number;
        byMonth: number[];
        byYear: {
            year: number;
            total: number;
        }[];
    };
    quotes: {
        byStatus: {
            status: string;
            count: number;
            total: number;
        }[];
        pendingCount: number;
        pendingTotal: number;
        winRate: number | null;
    };
    projects: {
        total: number;
        running: number;
        paused: number;
        completed: number;
        overdue: number;
        withInstallation: number;
        upcoming: {
            id: string;
            code: string;
            name: string;
            customerName: string | null;
            deadline: string;
            daysLeft: number;
            progressPct: number;
            status: string;
        }[];
    };
    workers: {
        active: number;
        working: number;
        off: number;
        atFactory: number;
        atConstruction: number;
    };
    attendance: {
        date: string | null;
        present: number;
        leave: number;
        absent: number;
        overtimeHours: number;
    };
    customers: {
        total: number;
        active: number;
        newThisYear: number;
    };
    topCustomers: {
        id: string;
        code: string;
        name: string;
        revenue: number;
        quoteCount: number;
    }[];
}
export declare function daysBetween(from: string, to: string): number;
export declare function vnToday(now?: Date): string;
export declare function assembleOverview(input: OverviewInput): DashboardOverview;
