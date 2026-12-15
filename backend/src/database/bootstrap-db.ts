import { DataSource, DataSourceOptions } from 'typeorm'
import { join } from 'path'
import { appLog } from '../common/logger/app-logger'
import { seedSites } from './seeds/sites.seed'
import { seedWorkers } from './seeds/workers.seed'
import { seedCustomers } from './seeds/customers.seed'
import { seedProjects } from './seeds/projects.seed'
import { seedQuotes } from './seeds/quotes.seed'
import { seedTasks } from './seeds/tasks.seed'
import { seedTimesheet } from './seeds/timesheet.seed'

/**
 * Khởi tạo DB khi app chạy, bật bằng biến môi trường (mặc định TẮT):
 * - DB_AUTO_MIGRATE=true → chạy các migration còn thiếu (dùng cho hosting không có phpMyAdmin/SSH tiện).
 * - DB_SEED_DEMO=true    → nạp dữ liệu demo; mỗi seed tự bỏ qua nếu bảng đã có dữ liệu.
 * Không bao giờ bật DB_SEED_DEMO trên DB chứa dữ liệu thật.
 */
export async function bootstrapDatabase(ds: DataSource): Promise<void> {
  if (process.env.DB_AUTO_MIGRATE === 'true') {
    const migrator = new DataSource({
      ...ds.options,
      entities: [],
      migrations: [join(__dirname, 'migrations', '*.js')],
    } as DataSourceOptions)
    await migrator.initialize()
    const ran = await migrator.runMigrations({ transaction: 'each' })
    await migrator.destroy()
    appLog.info('DB', `Đã chạy ${ran.length} migration`, { migrations: ran.map((m) => m.name) })
  }
  if (process.env.DB_SEED_DEMO === 'true') {
    await seedSites(ds)
    await seedWorkers(ds)
    await seedCustomers(ds)
    await seedProjects(ds)
    await seedQuotes(ds)
    await seedTasks(ds)
    await seedTimesheet(ds)
    appLog.info('DB', 'Đã nạp dữ liệu demo (bỏ qua bảng đã có dữ liệu)')
  }
}
