import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEngineerDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'name is required' })
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'phone_number is required' })
  phone_number: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  email?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  address?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'skill_id must be an integer' })
  skill_id?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'category_id must be an integer' })
  category_id?: number | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'When set, the engineer is created under this vendor partner id.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'vendor_id must be an integer' })
  vendor_id?: number | null;
}
