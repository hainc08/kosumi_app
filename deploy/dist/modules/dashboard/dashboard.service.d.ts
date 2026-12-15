import { DataSource } from 'typeorm';
import { DashboardOverview } from './dashboard.overview';
export declare class DashboardService {
    private dataSource;
    constructor(dataSource: DataSource);
    overview(now?: Date): Promise<DashboardOverview>;
}
