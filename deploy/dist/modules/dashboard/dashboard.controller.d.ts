import { DashboardService } from './dashboard.service';
export declare class DashboardController {
    private svc;
    constructor(svc: DashboardService);
    overview(): Promise<import("./dashboard.overview").DashboardOverview>;
}
