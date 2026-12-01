import {
  Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn,
} from "typeorm";

@Entity("customers")
export class Customer {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "customer_name", type: "varchar", length: 100 })
  customerName: string;

  @Column({ type: "varchar", length: 255, unique: true })
  email: string; // lowercase and trim before saving

  @Column({ name: "email_verified_at", type: "timestamptz", nullable: true })
  emailVerifiedAt: Date | null;

  @Column({ name: "contact_number", type: "varchar", length: 15 })
  contactNumber: string; // e.g. +919876543210

  @Column({ name: "password_hash", type: "varchar", nullable: true })
  passwordHash: string | null;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}