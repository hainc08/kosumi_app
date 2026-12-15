import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator'

export class CreateCustomerContactDto {
  /** Có id = sửa người liên hệ cũ (giữ liên kết với báo giá); không có id = thêm mới. */
  @IsOptional() @IsUUID() id?: string
  @IsString() @IsNotEmpty() fullName: string
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() phone?: string
  // Lenient: dữ liệu prototype có thể chứa email rỗng/không chuẩn → chỉ kiểm tra string.
  @IsOptional() @IsString() email?: string
  // isPrimary/sortOrder: service tự gán theo "primary rule" (contact đầu = primary), giá trị client gửi bị bỏ qua.
  @IsOptional() @IsBoolean() isPrimary?: boolean
  @IsOptional() @IsInt() sortOrder?: number
}
