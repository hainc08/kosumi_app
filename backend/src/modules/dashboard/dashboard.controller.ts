import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { DashboardService } from './dashboard.service'

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private svc: DashboardService) {}
  /** Số liệu tổng quan cho trang Dashboard (doanh thu, báo giá, dự án, công nhân, chấm công, khách hàng). */
  @Get('overview') overview() { return this.svc.overview() }
}
