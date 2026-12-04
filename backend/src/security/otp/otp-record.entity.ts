import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from "typeorm";

export enum OtpChannel {
  EMAIL = "EMAIL",
  SMS = "SMS",
}
export enum OtpPurpose {
  SIGNUP = "SIGNUP",
  LOGIN = "LOGIN",
  PASSWORD_RESET = "PASSWORD_RESET",
}

@Entity("otp_records")
@Index(["destination", "purpose", "createdAt"])
@Index(["expiresAt"])
export class OtpRecord {
  @PrimaryColumn({ name: "id", type: "varchar", length: 64, nullable: false })
  id: string;

  @Column({ name: "channel", type: "enum", enum: OtpChannel, nullable: false })
  channel: OtpChannel;

  @Column({ type: "varchar", nullable: false })
  destination: string;

  @Column({ type: "enum", enum: OtpPurpose, nullable: false })
  purpose: string;

  @Column({ name: "user_id", type: "varchar", nullable: false })
  userId: string;

  @Column({ name: "consumed_at", type: "timestamptz", nullable: true })
  consumedAt: Date | null;

  @Column({ name: "expires_at", type: "timestamptz", nullable: false })
  expiresAt: Date;

  @Column({ name: "attempts_count", type: "int", default: 0 })
  attemptsCount: number;

  @Column({ name: "max_attempts", type: "int", default: 3 })
  maxAttempts: number;

  @Column({ name: "verifier", type: "varchar", nullable: false })
  verifier: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt: Date;
}
