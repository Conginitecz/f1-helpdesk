import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

export enum OtpChannel { EMAIL = "EMAIL", SMS = "SMS" }
export enum OtpPurpose { SIGNUP = "SIGNUP", LOGIN = "LOGIN", PASSWORD_RESET = "PASSWORD_RESET" }


@Entity("otp_records")
@Index(["destination", "purpose", "createdAt"])
@Index(["expiresAt"])
export class OtpRecord {
  @PrimaryGeneratedColumn()
  id: number;
  
  @Column({ name: "channel", type: "enum", enum: OtpChannel, nullable: false })
  channel: OtpChannel;

  @Column({ type: "varchar", nullable: false })
  destination: string;

  @Column({ type: "enum", enum: OtpPurpose, nullable: false })
  purpose: string;

  @Column({ name: "user_id", type: "varchar", nullable: false })
  userId: string;

  @Column({ name: "consumed_at", type: "timestamptz", default: true })
  consumedAt: Date | null;

  @Column({ name: "expires_at", type: "timestamptz", nullable: false })
  expiresAt: Date;

  @Column({ name: "attempts_count", type: "int", default: 0 })
  attemptsCount: number;

  @Column({ name: "max_attempts", type: "int", default: 3 })
  maxAttempts: number;

  @Column({ name: "otp_hash", type: "varchar", nullable: false })
  otpHash: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt: Date;
}
