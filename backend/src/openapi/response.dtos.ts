import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../auth/roles.enum.js';
import { PartnerLifecycleStatus } from '../partners/partner-lifecycle.js';

export class LoginUserDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role: Role;
}

export class LoginResultDto {
  @ApiProperty({ type: String })
  access_token: string;

  @ApiProperty({ enum: ['Bearer'] })
  token_type: 'Bearer';

  @ApiProperty({ description: 'Lifetime copied from JWT_EXPIRES_IN (for example 7d).' })
  expires_in: string;

  @ApiProperty({ type: LoginUserDto })
  user: LoginUserDto;
}

export class LogoutResultDto {
  @ApiProperty()
  message: string;
}

export class MeResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role: Role;

  @ApiProperty()
  display_name: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ type: Number, nullable: true })
  location_id: number | null;

  @ApiProperty({ type: String, nullable: true })
  location_name: string | null;
}

export class LocationResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class AdminResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  first_name: string;

  @ApiProperty()
  last_name: string;

  @ApiProperty()
  phone_number: string;

  @ApiProperty()
  address: string;

  @ApiProperty({ type: Number, nullable: true })
  location_id: number | null;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  is_deleted: boolean;

  @ApiProperty({ type: Number, nullable: true })
  created_by_super_admin_id: number | null;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class PartnerResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  partner_type_id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  phone_number: string;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ type: String, nullable: true })
  address: string | null;

  @ApiProperty({ type: Number, nullable: true })
  skill_id: number | null;

  @ApiProperty({ type: Number, nullable: true })
  category_id: number | null;

  @ApiProperty({ type: Number, nullable: true })
  reference_type_id: number | null;

  @ApiProperty({ type: Number, nullable: true })
  reference_id: number | null;

  @ApiProperty()
  is_active: boolean;

  @ApiPropertyOptional({
    enum: PartnerLifecycleStatus,
    enumName: 'PartnerLifecycleStatus',
    nullable: true,
  })
  lifecycle_status: PartnerLifecycleStatus | null;

  @ApiProperty()
  is_deleted: boolean;

  @ApiProperty()
  created_by_admin_id: number;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class InventoryResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: Number, nullable: true })
  type_id: number | null;

  @ApiProperty({ type: Number, nullable: true })
  category_id: number | null;

  @ApiProperty()
  units: number;

  @ApiProperty({ description: 'Decimal string such as 12.50' })
  price_per_unit: string;

  @ApiProperty()
  tax_applicable: boolean;

  @ApiProperty({ type: String, nullable: true })
  tax_percentage: string | null;

  @ApiProperty()
  location_id: number;

  @ApiProperty()
  location_name: string;

  @ApiProperty({ type: Number, nullable: true })
  created_by_admin_id: number | null;

  @ApiProperty({ type: Number, nullable: true })
  created_by_super_admin_id: number | null;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class MasterDataResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  type: string;

  @ApiProperty()
  text: string;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class ConfigurationResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  config_key: string;

  @ApiProperty()
  config_value: string;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ type: Number, nullable: true })
  updated_by_super_admin_id: number | null;

  @ApiProperty()
  updated_at: Date;
}

export class StatusRequestResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  entity_type: string;

  @ApiProperty()
  entity_id: number;

  @ApiProperty()
  requested_action: string;

  @ApiProperty({ type: String, nullable: true })
  request_type: string | null;

  @ApiProperty({ type: String, nullable: true })
  reason: string | null;

  @ApiProperty()
  requested_by_admin_id: number;

  @ApiProperty()
  status: string;

  @ApiProperty({ type: Number, nullable: true })
  resolved_by_super_admin_id: number | null;

  @ApiProperty()
  created_at: Date;

  @ApiProperty({ type: Date, nullable: true })
  resolved_at: Date | null;
}
