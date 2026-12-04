import { InjectRepository } from "@nestjs/typeorm";
import { Customer } from "./customer.entity.js";
import { DataSource, Repository } from "typeorm";
import { CustomerAddress } from "./customer-address.entity.js";
import { JwtService } from "@nestjs/jwt";
import { CreateCustomerDto } from "./create-customer.dto.js";
import bcrypt from "bcryptjs";
import { PasswordService } from "../../security/password/password.service.js";
import { isOtpValid, startGenerationOfOtpId } from "../../security/otp/otp.utils.js";
import { OtpChannel, OtpPurpose } from "../../security/otp/otp-record.entity.js";
import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { Role } from "../../auth/roles.enum.js";

export class CustAuthService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepo: Repository<Customer>,
    @InjectRepository(CustomerAddress)
    private readonly customerAddressesRepo: Repository<CustomerAddress>,
    private readonly dataSource: DataSource,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async registerCustomer(customerData: CreateCustomerDto) {
    // Create a new customer entity
    const passwordHash = await this.passwordService.hashPassword(customerData.password); // Hash the password before saving
    try {
      return await this.dataSource.transaction(async (manager) => {
        const existingCustomer = await manager.findOne(Customer, {
          where: { email: customerData.email, isActive: true },
        });

        if (existingCustomer) {
          throw new Error(`Customer with email ${customerData.email} already exists.`);
        }

        const newCustomer = manager.create(Customer, {
          customerName: customerData.custName,
          email: customerData.email,
          contactNumber: customerData.contactNumber,
          passwordHash: passwordHash, // In a real application, hash the password before saving
          isActive: false, // Set to false until email verification is done
        });

        const newAddress = manager.create(CustomerAddress, {
          customerId: newCustomer.id,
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

        await manager.save(newCustomer);
        await manager.save(newAddress);

        const noralizedEmail = newCustomer.email.toLowerCase().trim();

        const otpDetails = startGenerationOfOtpId(noralizedEmail, OtpPurpose.SIGNUP);

        const otpRecord = manager.create("OtpRecord", {
          id: otpDetails.challengerId,
          channel: OtpChannel.EMAIL,
          destination: noralizedEmail,
          userId: newCustomer.id,
          expiresAt: otpDetails.expiresAt,
          purpose: otpDetails.purpose,
          maxAttempts: otpDetails.maxAttemptsFinal,
          verifier: otpDetails.otpId,
        });

        await manager.save(otpRecord);

        

        // // Generate a JWT token for the new customer
        // const payload = { sub: newCustomer.id, email: newCustomer.email };
        // const token = this.jwtService.sign(payload);

        return otpRecord;
      });
    } catch (error: any) {
      throw new Error(`Failed to register customer: ${error.message}`);
    }
  }

  async verifyCustomerOtp(otp: string, challengeId: string, purpose: OtpPurpose): Promise<any> {
    const outcome = await this.dataSource.transaction(async (manager) => {
      const challengeRepo = manager.getRepository("OtpRecord");

      // Lock the challenge to prevent concurrent consumption.
      const challenge = await challengeRepo.findOne({
        where: { id: challengeId },
        lock: { mode: "pessimistic_write" },
      });

      if (!challenge) {
        return { status: "INVALID" as const };
      }

      const now = new Date();

      if (
        challenge.purpose !== purpose ||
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
        otp,
        challenge.id,
      );

      const isValid = isOtpValid(submittedVerifier.otpId, challenge.verifier);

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

      const existingAddress = await manager.getRepository(CustomerAddress).findOne({
        where: {
          customerId: existingCustomer?.id,
        },
      });

      if (existingCustomer && existingAddress) {
        challenge.consumedAt = now;
        await challengeRepo.save(challenge);

        if (!existingCustomer?.isActive) {
          existingCustomer.isActive = true;
          existingCustomer.emailVerifiedAt = now;
          existingAddress.isActive = true;
        } else {
          return { status: "ALREADY_REGISTERED" as const };
        }
      }

      // Consume OTP and create identity in the SAME transaction.
      //   challenge.consumedAt = now;
      await challengeRepo.save(challenge);

      //   const customer = identityRepo.update({
      //     where: { email: challenge.destination },
      //     email: challenge.destination,
      //     emailVerifiedAt: now,
      //     status: "ACTIVE",
      //   });

      await manager.save(existingCustomer);
      await manager.save(existingAddress);

      return {
        status: "CREATED" as const,
        customerId: existingCustomer?.id,
        email: existingCustomer?.email,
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
  async loginCustomer(email: string, password: string): Promise<{ token: string }> {
    const customer = await this.customersRepo.findOne({ where: { email } });

    if (!customer || !customer.isActive) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    if (!customer.emailVerifiedAt) {
        throw new UnauthorizedException("Email not verified. Please verify your email before logging in.");
    }

    const isPasswordValid = customer?.passwordHash && await this.passwordService.verifyPassword(
      customer.passwordHash,
      password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    return this.passwordService.issueToken(customer.id, Role.CUSTOMER);
  }
    
}
