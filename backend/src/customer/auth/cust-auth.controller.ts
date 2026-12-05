import { Body, Controller, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CustAuthService } from "./cust-auth.service.js";
import { CreateCustomerRequestDto, LoginCustomerReqDto, ResendCustomerOtpRequestDto, VerifyCustomerOtpRequestDto } from "./customerRequest.dto.js";

@ApiTags('Customer Auth')
@Controller('customer/auth')
export class CustAuthController {
  constructor(private readonly custAuthService: CustAuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new customer',
    description: 'Registers a new customer and returns a JWT token for authentication.',
  })
  async register(@Body() dto: CreateCustomerRequestDto): Promise<any> {
      // Implement registration logic here
      return this.custAuthService.registerCustomer(dto);
  }


  @Post('email-otp')
  @ApiOperation({
    summary: 'Verify an Email OTP',
    description: 'Verifies an Email OTP and responds'
  })
  async emailOtp(@Body() dto: VerifyCustomerOtpRequestDto): Promise<any> {
    return this.custAuthService.verifyCustomerOtp(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginCustomerReqDto): Promise<any> {
    return this.custAuthService.loginCustomer(dto);
  }

  @Post('resend-otp')
  async resendOtp(@Body() dto: ResendCustomerOtpRequestDto): Promise<any> {
    return this.custAuthService.resendOtp(dto);
  }

}