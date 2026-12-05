import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsEmpty, IsNumber, IsNumberString, MaxLength, MinLength } from "class-validator";

export class OtpMailerRequestDto {
    
    @ApiProperty({type: String, description: "The email address to which the OTP will be sent."})
    @IsEmail({}, { message: "email must be a valid email address" })
    to: string;

    @ApiProperty({type: String, description: "The OTP to be sent."})
    @IsNumberString({}, { message: "otp must be a numeric string" })
    @MinLength(6, { message: "otp must be at least 6 digits long" })
    @MaxLength(6, { message: "otp must be at most 6 digits long" })
    otp: string;

    @ApiProperty({type: Number, description: "The duration (in minutes) for which the OTP is valid."})
    @IsNumber({}, { message: "duration must be a number" })
    @IsEmpty({ message: "duration must be provided" })
    duration: number;

}