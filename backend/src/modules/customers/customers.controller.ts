import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CustomersService } from './customers.service'
import { CreateCustomerDto } from './dto/create-customer.dto'
import { UpdateCustomerDto } from './dto/update-customer.dto'
import { QueryCustomerDto } from './dto/query-customer.dto'
import { UpdateCustomerStatusDto } from './dto/update-customer-status.dto'

@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private svc: CustomersService) {}
  @Get() findAll(@Query() q: QueryCustomerDto) { return this.svc.findAll(q) }
  @Get(':id/history') history(@Param('id', ParseUUIDPipe) id: string) { return this.svc.history(id) }
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id) }
  @Post() create(@Body() dto: CreateCustomerDto) { return this.svc.create(dto) }
  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCustomerDto) { return this.svc.update(id, dto) }
  @Patch(':id/status') setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCustomerStatusDto) { return this.svc.updateStatus(id, dto.status) }
  @Delete(':id') remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id) }
}
