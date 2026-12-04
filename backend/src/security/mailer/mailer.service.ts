import { Injectable, Logger } from "@nestjs/common";
import * as nodemailer from "nodemailer";

@Injectable()
export class MailerService {
    private readonly logger = new Logger(MailerService.name);
    private readonly transporter : nodemailer.Transporter;

    constructor() {
        // Initialize the nodemailer transporter with SMTP settings
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_GATEWAY_SMTP_HOST,
            port: parseInt(process.env.EMAIL_GATEWAY_SMTP_PORT || "587"),
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.EMAIL_GATEWAY_SMTP_LOGIN,
                pass: process.env.EMAIL_GATEWAY_SMTP_KEY,
            },
        });
    }

    // Implement mailer-related logic here, such as sending emails
    async sendMail(to: string, subject: string, text: string, html?: string): Promise<void> {
        try {
            const info = await this.transporter.sendMail({
                from: process.env.EMAIL_GATEWAY_FROM_MAIL, // sender address
                to, // list of receivers
                subject, // Subject line
                text, // plain text body
                html, // html body
            });
            this.logger.log(`Email sent: ${info.messageId}`);
        } catch (error: any) {
            this.logger.error(`Failed to send email: ${error.message}`, error.stack);
            throw error;
        }
    }

}