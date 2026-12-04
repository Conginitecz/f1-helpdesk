import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";
import { format } from "path";

export class CreateCustomerDto {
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
  @IsNotEmpty()
  password: string;

  @ApiProperty({ format: "object", description: "Customer address" })
  @IsNotEmpty()
  address: customerAddress;
}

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

  @ApiProperty({ format: "string", description: "Customer address instructions" })
  @IsString()
  instructions: string;
}
