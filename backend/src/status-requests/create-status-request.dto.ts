import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { StatusRequestType } from './request-types.js';

export class CreateStatusRequestDto {
  @ApiProperty({ enum: StatusRequestType, enumName: 'StatusRequestType' })
  @IsEnum(StatusRequestType)
  request_type: StatusRequestType;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string | null;
}
