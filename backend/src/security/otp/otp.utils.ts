import { createHmac, randomInt, randomUUID, timingSafeEqual } from "crypto";
import { OtpPurpose } from "./otp-record.entity.js";

export enum OtpMessageContent{
  EMAIL = "Your OTP for F1 Helpdesk is: {{OTP}}. It is valid for {{DURATION}} minutes.",
  SMS = "Your OTP for F1 Helpdesk is: {{OTP}}. It is valid for {{DURATION}} minutes. "
}

export enum OtpSubjectContent{
  EMAIL = "F1 Helpdesk OTP Verification"
}

export function generateOTP(length: number = 6): string {
  return randomInt(0, Math.pow(10, length)).toString().padStart(length, "0");
}

export function createOtpId(
  otp: string,
  challengerId: string,
  purpose: string,
  email: string,
  secretKey: string,
) {
  return createHmac("sha256", secretKey)
    .update(`${otp}:${challengerId}:${purpose}:${email}`)
    .digest("hex");
}

export function isOtpValid(givenOtpId: string, storedOtpId: string): boolean {
  const givenOtpIdBuffer = Buffer.from(givenOtpId, "hex");
  const storedOtpIdBuffer = Buffer.from(storedOtpId, "hex");
  return (
    givenOtpIdBuffer.length === storedOtpIdBuffer.length &&
    timingSafeEqual(givenOtpIdBuffer, storedOtpIdBuffer)
  );
}

export function startGenerationOfOtpId(
  emailOrMobile: string,
  purpose: OtpPurpose,
  duration?: number,
  maxAttempts?: number,
  otp1?: string,
  challengerId1?: string,
) {
  const otp = otp1 || generateOTP();
  const challengerId = challengerId1 || randomUUID();

  const secretFinal = process.env.HMAC_OTP_SECRET;
  const durationFinal = duration || parseInt(process.env.OTP_EXPIRY_MINUTES || "0", 10) * 60000;
  const maxAttemptsFinal = maxAttempts || parseInt(process.env.OTP_MAX_ATTEMPTS || "0", 10);

  if (!secretFinal) {
    throw new Error("HMAC_OTP_SECRET is not defined in environment variables.");
  }

  if (durationFinal <= 0) {
    throw new Error("OTP_EXPIRY_MINUTES must be a non-negative integer.");
  }

  if (maxAttemptsFinal <= 0) {
    throw new Error("OTP_MAX_ATTEMPTS must be a non-negative integer.");
  }

  const otpId = createOtpId(otp, challengerId, purpose, emailOrMobile, secretFinal);

  return {
    otp,
    otpId,
    challengerId,
    purpose,
    emailOrMobile,
    expiresAt: new Date(Date.now() + durationFinal),
    maxAttemptsFinal,
  };
}
