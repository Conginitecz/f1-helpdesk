import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from "typeorm";
import { Customer } from "./customer.entity.js";

@Entity("customer_addresses")
@Index(["customerId"])
@Index(["postalCode"])
export class CustomerAddress {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "customer_id", type: "int" })
  customerId: number;

  @ManyToOne(() => Customer, { onDelete: "CASCADE" })
  @JoinColumn({ name: "customer_id" })
  customer: Customer;

  @Column({ type: "varchar", length: 50, nullable: true })
  label: string | null; // Home, Office

  @Column({ name: "address_line1", type: "varchar" })
  addressLine1: string;

  @Column({ name: "address_line2", type: "varchar", nullable: true })
  addressLine2: string | null;

  @Column({ type: "varchar", nullable: true })
  locality: string | null;

  @Column({ type: "varchar" })
  city: string;

  @Column({ type: "varchar" })
  state: string;

  @Column({ name: "postal_code", type: "varchar", length: 10 })
  postalCode: string;

  @Column({ type: "varchar", default: "India" })
  country: string;

  @Column({ type: "double precision", nullable: true })
  latitude: number | null;

  @Column({ type: "double precision", nullable: true })
  longitude: number | null;

  @Column({ type: "text", nullable: true })
  instructions: string | null;

  @Column({ name: "is_default", type: "boolean", default: false })
  isDefault: boolean;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}