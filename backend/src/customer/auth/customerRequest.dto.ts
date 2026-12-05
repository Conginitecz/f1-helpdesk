import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsString,
  IsStrongPassword,
  MaxLength,
  MinLength,
} from "class-validator";
import { format } from "path";
import { OtpPurpose } from "../../security/otp/otp-record.entity.js";

class customerAddress {
  @ApiProperty({ format: "string", description: "Customer address name" })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ format: "string", description: "Customer address line 1" })
  @IsString()
  @IsNotEmpty()
  address_Line1: string;

  @ApiProperty({ format: "string", description: "Customer address line 2" })
  @IsString()
  address_Line2: string;

  @ApiProperty({ format: "string", description: "Customer city" })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ format: "string", description: "Customer state" })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiProperty({ format: "string", description: "Customer postal code" })
  @IsString()
  @IsNotEmpty()
  postalCode: string;

  @ApiProperty({ format: "string", description: "Customer country" })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ format: "number", description: "Customer address latitude" })
  @IsNotEmpty()
  latitude: number | null;

  @ApiProperty({ format: "number", description: "Customer address longitude" })
  @IsNotEmpty()
  longitude: number | null;

  // @ApiProperty({ type: "boolean", format: "false", description: "isactive" })
  // @IsBoolean()
  // isActive: boolean;

  @ApiProperty({ format: "string", description: "Customer address instructions" })
  @IsString()
  instructions: string;
}

export class CreateCustomerRequestDto {
  @ApiProperty({ format: "string", description: "Customer name" })
  @IsString()
  @IsNotEmpty()
  custName: string;

  @ApiProperty({ format: "string", description: "Customer email" })
  @IsString()
  @IsEmail()
  email: string;

  @ApiProperty({ format: "string", description: "Customer contact number" })
  @IsString()
  @IsNotEmpty()
  contactNumber: string;

  @ApiProperty({ format: "string", description: "Customer password" })
  @IsString()
  // @IsStrongPassword()
  @IsNotEmpty()
  password: string;

  @ApiProperty({ format: "object", description: "Customer address" })
  @IsNotEmpty()
  address: customerAddress;
}

export class VerifyCustomerOtpRequestDto {
  @ApiProperty({ format: "string", description: "The OTP to be verified." })
  @IsNumberString({}, { message: "otp must be a numeric string" })
  @MinLength(6, { message: "otp must be at least 6 digits long" })
  @MaxLength(6, { message: "otp must be at most 6 digits long" })
  otp: string;

  @ApiProperty({ format: "string", description: "The challenge ID associated with the OTP." })
  @IsString()
  @IsNotEmpty({ message: "challengeId must be provided" })
  challengeId: string;

  @ApiProperty({ enum: OtpPurpose, description: "The purpose for which the OTP was generated." })
  @IsEnum(OtpPurpose, { message: "purpose must be a valid OtpPurpose" })
  purpose: OtpPurpose;
}

export class LoginCustomerReqDto {
  @ApiProperty({ format: "string", type: "string", description: "Email Id of that particulr user" })
  @IsEmail()
  emailId: string;

  @ApiProperty({
    format: "string",
    type: "string",
    description: "Password of that particular user",
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class ResendCustomerOtpRequestDto {
  @ApiProperty({ format: "string", description: "The challenge ID associated with the OTP." })
  @IsString()
  @IsNotEmpty({ message: "challengeId must be provided" })
  challengeId: string;

  // @ApiProperty({ enum: OtpPurpose, description: "The purpose for which the OTP was generated." })
  // @IsEnum(OtpPurpose, { message: "purpose must be a valid OtpPurpose" })
  // purpose: OtpPurpose;
}
