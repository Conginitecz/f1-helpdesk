import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer } from "./customer.entity.js";
import { CustomerAddress } from "./customer-address.entity.js";
import { PasswordModule } from "../../security/password/password.module.js";
import { MailerModule } from "../../security/mailer/mailer.module.js";
import { CustAuthController } from "./cust-auth.controller.js";
import { CustAuthService } from "./cust-auth.service.js";
import { OtpRecord } from "../../security/otp/otp-record.entity.js";


@Module({
    imports: [TypeOrmModule.forFeature([Customer, CustomerAddress, OtpRecord ]), PasswordModule, MailerModule],
    controllers: [CustAuthController],
    providers: [CustAuthService],
    exports: [CustAuthService],
    
})
export class CustAuthModule {}