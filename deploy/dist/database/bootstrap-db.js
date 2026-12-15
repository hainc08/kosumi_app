"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bootstrapDatabase = bootstrapDatabase;
const typeorm_1 = require("typeorm");
const path_1 = require("path");
const app_logger_1 = require("../common/logger/app-logger");
const sites_seed_1 = require("./seeds/sites.seed");
const workers_seed_1 = require("./seeds/workers.seed");
const customers_seed_1 = require("./seeds/customers.seed");
const projects_seed_1 = require("./seeds/projects.seed");
const quotes_seed_1 = require("./seeds/quotes.seed");
const tasks_seed_1 = require("./seeds/tasks.seed");
const timesheet_seed_1 = require("./seeds/timesheet.seed");
async function bootstrapDatabase(ds) {
    if (process.env.DB_AUTO_MIGRATE === 'true') {
        const migrator = new typeorm_1.DataSource({
            ...ds.options,
            entities: [],
            migrations: [(0, path_1.join)(__dirname, 'migrations', '*.js')],
        });
        await migrator.initialize();
        const ran = await migrator.runMigrations({ transaction: 'each' });
        await migrator.destroy();
        app_logger_1.appLog.info('DB', `Đã chạy ${ran.length} migration`, { migrations: ran.map((m) => m.name) });
    }
    if (process.env.DB_SEED_DEMO === 'true') {
        await (0, sites_seed_1.seedSites)(ds);
        await (0, workers_seed_1.seedWorkers)(ds);
        await (0, customers_seed_1.seedCustomers)(ds);
        await (0, projects_seed_1.seedProjects)(ds);
        await (0, quotes_seed_1.seedQuotes)(ds);
        await (0, tasks_seed_1.seedTasks)(ds);
        await (0, timesheet_seed_1.seedTimesheet)(ds);
        app_logger_1.appLog.info('DB', 'Đã nạp dữ liệu demo (bỏ qua bảng đã có dữ liệu)');
    }
}
//# sourceMappingURL=bootstrap-db.js.map