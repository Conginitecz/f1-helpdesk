import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

/**
 * @deprecated Legacy Milestone 10 DTO. Superseded by CreateVendorDto and CreateEngineerDto.
 * Retained for backward compatibility; not bound to active controller routes.
 */
export class CreatePartnerDto {
  @IsString()
  @IsNotEmpty({ message: 'name is required' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'phone_number is required' })
  phone_number: string;

  @IsOptional()
  @IsString()
  email?: string | null;

  @IsOptional()
  @IsString()
  address?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'skill_id must be an integer' })
  skill_id?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'category_id must be an integer' })
  category_id?: number | null;

  @IsString()
  @IsIn(['vendor', 'engineer'], { message: 'type must be vendor or engineer' })
  type: 'vendor' | 'engineer';
}
