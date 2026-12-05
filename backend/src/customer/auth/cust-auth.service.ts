import { InjectRepository } from "@nestjs/typeorm";
import { Customer } from "./customer.entity.js";
import { DataSource, Repository } from "typeorm";
import { CustomerAddress } from "./customer-address.entity.js";
import { JwtService } from "@nestjs/jwt";
import {
  CreateCustomerRequestDto,
  LoginCustomerReqDto,
  ResendCustomerOtpRequestDto,
  VerifyCustomerOtpRequestDto,
} from "./customerRequest.dto.js";
import bcrypt from "bcryptjs";
import { PasswordService } from "../../security/password/password.service.js";
import { isOtpValid, startGenerationOfOtpId } from "../../security/otp/otp.utils.js";
import { OtpChannel, OtpPurpose } from "../../security/otp/otp-record.entity.js";
import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Role } from "../../auth/roles.enum.js";
import { MailerService } from "../../security/mailer/mailer.service.js";

@Injectable()
export class CustAuthService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepo: Repository<Customer>,
    private readonly mailerService: MailerService,
    private readonly dataSource: DataSource,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async registerCustomer(customerData: CreateCustomerRequestDto) {
    // Create a new customer entity
    const passwordHash = await this.passwordService.hashPassword(customerData.password); // Hash the password before saving
    try {
      return await this.dataSource.transaction(async (manager) => {
        const normalizedEmail = customerData.email.toLowerCase().trim();
        const existingCustomer = await manager.findOne(Customer, {
          where: { email: normalizedEmail, isActive: true },
        });

        if (existingCustomer) {
          throw new Error(`Customer with email ${normalizedEmail} already exists.`);
        }

        const newCustomer = manager.create(Customer, {
          customerName: customerData.custName,
          email: normalizedEmail,
          contactNumber: customerData.contactNumber,
          passwordHash: passwordHash, // In a real application, hash the password before saving
          isActive: false, // Set to false until email verification is done
        });

        await manager.save(newCustomer);

        const newAddress = manager.create(CustomerAddress, {
          customer: newCustomer,
          label: customerData.address.label,
          addressLine1: customerData.address.address_Line1,
          addressLine2: customerData.address.address_Line2,
          city: customerData.address.city,
          state: customerData.address.state,
          postalCode: customerData.address.postalCode,
          country: customerData.address.country,
          latitude: customerData.address.latitude,
          longitude: customerData.address.longitude,
          instructions: customerData.address.instructions,
          isDefault: true, // Assuming this is the default address
          isActive: false, // Set to false until email verification is done
        });

        await manager.save(newAddress);

        const noralizedEmail = newCustomer.email.toLowerCase().trim();

        const otpDetails = startGenerationOfOtpId(noralizedEmail, OtpPurpose.SIGNUP);
        // console.log(otpDetails);

        const otpRecord = manager.create("OtpRecord", {
          id: otpDetails.challengerId,
          channel: OtpChannel.EMAIL,
          destination: noralizedEmail,
          userId: newCustomer.id,
          expiresAt: otpDetails.expiresAt,
          purpose: otpDetails.purpose,
          maxAttempts: otpDetails.maxAttemptsFinal,
          verifier: otpDetails.otpId,
          resendCount: 0,
        });

        await manager.save(otpRecord);

        this.mailerService.sendOtpEmail({
          to: noralizedEmail,
          otp: otpDetails.otp,
          duration: otpDetails.expiryInMinutes,
        });

        // // Generate a JWT token for the new customer
        // const payload = { sub: newCustomer.id, email: newCustomer.email };
        // const token = this.jwtService.sign(payload);

        return otpRecord;
      });
    } catch (error: any) {
      throw new Error(`Failed to register customer: ${error.message}`);
    }
  }

  async verifyCustomerOtp(dto: VerifyCustomerOtpRequestDto): Promise<any> {
    const outcome = await this.dataSource.transaction(async (manager) => {
      const challengeRepo = manager.getRepository("OtpRecord");

      // Lock the challenge to prevent concurrent consumption.
      const challenge = await challengeRepo.findOne({
        where: { id: dto.challengeId },
        lock: { mode: "pessimistic_write" },
      });

      console.log(challenge, 34343);
      if (!challenge) {
        return { status: "INVALID" as const };
      }

      const now = new Date();

      if (
        challenge.purpose !== dto.purpose ||
        challenge.consumedAt ||
        challenge.revokedAt ||
        challenge.expiresAt <= now ||
        challenge.failedAttempts >= challenge.maxAttempts
      ) {
        return { status: "INVALID" as const };
      }

      const submittedVerifier = startGenerationOfOtpId(
        challenge.destination,
        challenge.purpose,
        challenge.expiresAt.getTime() - now.getTime(),
        challenge.maxAttempts,
        dto.otp,
        challenge.id,
      );

      const isValid = isOtpValid(submittedVerifier.otpId, challenge.verifier);

      console.log(submittedVerifier.otpId, challenge.verifier, isValid);

      if (!isValid) {
        challenge.failedAttempts += 1;

        if (challenge.failedAttempts >= challenge.maxAttempts) {
          challenge.revokedAt = now;
          challenge.revokedReason = "MAX_ATTEMPTS_REACHED";
        }

        await challengeRepo.save(challenge);

        // Return instead of throwing: throwing would roll back
        // the failed-attempt increment.
        return { status: "INVALID" as const };
      }

      // Verify whether the email already has a Customer identity.
      const identityRepo = manager.getRepository(Customer);

      const existingCustomer = await identityRepo.findOne({
        where: {
          email: challenge.destination,
        },
      });
      if (!existingCustomer) {
        return { status: "INVALID" as const };
      }

      const existingAddress = await manager.getRepository(CustomerAddress).findOne({
        where: {
          customerId: existingCustomer.id,
        },
      });
      if (!existingAddress) {
        return { status: "INVALID" as const };
      }

      if (existingCustomer.isActive) {
        return { status: "ALREADY_REGISTERED" as const };
      }

      // Consume OTP and activate identity in the SAME transaction.
      challenge.consumedAt = now;
      await challengeRepo.save(challenge);

      existingCustomer.isActive = true;
      existingCustomer.emailVerifiedAt = now;
      existingAddress.isActive = true;

      await manager.save(existingCustomer);
      await manager.save(existingAddress);

      return {
        status: "CREATED" as const,
        customerId: existingCustomer.id,
        email: existingCustomer.email,
      };
    });

    if (outcome.status === "INVALID") {
      throw new UnauthorizedException("Invalid or expired verification code.");
    }

    if (outcome.status === "ALREADY_REGISTERED") {
      throw new ConflictException(
        "Registration could not be completed. Please use Customer login.",
      );
    }

    return {
      registered: true,
      customer: {
        id: outcome.customerId,
        email: outcome.email,
      },
      message: "Customer registration successful.",
    };
  }

  async loginCustomer(dto: LoginCustomerReqDto): Promise<{ token: string }> {
    const customer = await this.customersRepo.findOne({ where: { email: dto.emailId } });

    if (!customer || !customer.isActive) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    if (!customer.emailVerifiedAt) {
      throw new UnauthorizedException(
        "Email not verified. Please verify your email before logging in.",
      );
    }

    const isPasswordValid =
      customer?.passwordHash &&
      (await this.passwordService.verifyPassword(customer.passwordHash, dto.password));

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    return this.passwordService.issueToken(customer.id, Role.CUSTOMER);
  }

  async resendOtp(dto: ResendCustomerOtpRequestDto): Promise<void> {
    const maxResendOtpCount = process.env.OTP_MAX_RETRY_COUNT || 0;
    await this.dataSource.transaction(async (manager) => {
      const challengeRepo = manager.getRepository("OtpRecord");

      // Lock the challenge to prevent concurrent consumption.
      const challenge = await challengeRepo.findOne({
        where: { id: dto.challengeId },
        lock: { mode: "pessimistic_write" },
      });

      if (!challenge) {
        return { status: "INVALID" as const };
      }

      const now = new Date();

      if (
        challenge.consumedAt ||
        challenge.revokedAt ||
        challenge.failedAttempts >= challenge.maxAttempts ||
        challenge.resendCount >= maxResendOtpCount
      ) {
        return { status: "INVALID" as const };
      }

      const submittedVerifier = startGenerationOfOtpId(
        challenge.destination,
        challenge.purpose as OtpPurpose,
        undefined,
        challenge.maxAttempts,
        undefined,
        challenge.id,
      );

      challenge.verifier = submittedVerifier.otpId;
      challenge.resendCount += 1;
      challenge.expiresAt = submittedVerifier.expiresAt;

      await manager.save(challenge);

      this.mailerService.sendOtpEmail({
        otp: submittedVerifier.otp,
        to: challenge.destination,
        duration: submittedVerifier.expiryInMinutes,
      });

      return challenge;
    });
  }
}
