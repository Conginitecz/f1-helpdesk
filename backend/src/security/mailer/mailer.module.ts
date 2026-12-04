import { Module } from "@nestjs/common";
import { MailerService } from "./mailer.service.js";

@Module({
    exports: [MailerService],
    providers: [MailerService],
})

export class MailerModule {}