import { MigrationInterface, QueryRunner } from "typeorm";

export class DescribeChange1796309816969 implements MigrationInterface {
    name = 'DescribeChange1796309816969'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."UQ_status_requests_pending_target_type"`);
        await queryRunner.query(`CREATE TYPE "public"."otp_records_channel_enum" AS ENUM('EMAIL', 'SMS')`);
        await queryRunner.query(`CREATE TYPE "public"."otp_records_purpose_enum" AS ENUM('SIGNUP', 'LOGIN', 'PASSWORD_RESET')`);
        await queryRunner.query(`CREATE TABLE "otp_records" ("id" SERIAL NOT NULL, "channel" "public"."otp_records_channel_enum" NOT NULL, "destination" character varying NOT NULL, "purpose" "public"."otp_records_purpose_enum" NOT NULL, "user_id" character varying NOT NULL, "consumed_at" TIMESTAMP WITH TIME ZONE NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "attempts_count" integer NOT NULL DEFAULT '0', "max_attempts" integer NOT NULL DEFAULT '3', "otp_hash" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3def88b3f662809c2c75f04e016" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d72060b2501b9ed4cd62e7ebc6" ON "otp_records"  ("expires_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_a6edb1901634585928dbed260a" ON "otp_records"  ("destination", "purpose", "created_at") `);
        await queryRunner.query(`CREATE TABLE "customers" ("id" SERIAL NOT NULL, "customer_name" character varying(100) NOT NULL, "email" character varying(255) NOT NULL, "email_verified_at" TIMESTAMP WITH TIME ZONE, "contact_number" character varying(15) NOT NULL, "password_hash" character varying, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_8536b8b85c06969f84f0c098b03" UNIQUE ("email"), CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "customer_addresses" ("id" SERIAL NOT NULL, "customer_id" integer NOT NULL, "label" character varying(50), "address_line1" character varying NOT NULL, "address_line2" character varying, "locality" character varying, "city" character varying NOT NULL, "state" character varying NOT NULL, "postal_code" character varying(10) NOT NULL, "country" character varying NOT NULL DEFAULT 'India', "latitude" double precision, "longitude" double precision, "instructions" text, "is_default" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_336bda7b0a0cd04241f719fc834" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2c48f68c734692782a543fed24" ON "customer_addresses"  ("postal_code") `);
        await queryRunner.query(`CREATE INDEX "IDX_6be4e1a698f5c3f2c2e4c75c18" ON "customer_addresses"  ("customer_id") `);
        await queryRunner.query(`ALTER TABLE "customer_addresses" ADD CONSTRAINT "FK_6be4e1a698f5c3f2c2e4c75c186" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "customer_addresses" DROP CONSTRAINT "FK_6be4e1a698f5c3f2c2e4c75c186"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6be4e1a698f5c3f2c2e4c75c18"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2c48f68c734692782a543fed24"`);
        await queryRunner.query(`DROP TABLE "customer_addresses"`);
        await queryRunner.query(`DROP TABLE "customers"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a6edb1901634585928dbed260a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d72060b2501b9ed4cd62e7ebc6"`);
        await queryRunner.query(`DROP TABLE "otp_records"`);
        await queryRunner.query(`DROP TYPE "public"."otp_records_purpose_enum"`);
        await queryRunner.query(`DROP TYPE "public"."otp_records_channel_enum"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_status_requests_pending_target_type" ON "status_change_requests" USING btree ("entity_id", "entity_type", "request_type") WHERE (((status)::text = 'pending'::text) AND (request_type IS NOT NULL))`);
    }

}
