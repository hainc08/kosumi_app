import { IsEnum } from 'class-validator'

export class UpdateCustomerStatusDto {
  @IsEnum(['active', 'inactive', 'pending']) status: string
}
