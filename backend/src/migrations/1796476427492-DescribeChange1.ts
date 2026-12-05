import { MigrationInterface, QueryRunner } from "typeorm";

export class DescribeChange11796476427492 implements MigrationInterface {
    name = 'DescribeChange11796476427492'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "otp_hash"`);
        await queryRunner.query(`ALTER TABLE "customer_addresses" ADD "is_active" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "resend_count" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "verifier" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP CONSTRAINT "PK_3def88b3f662809c2c75f04e016"`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "id" character varying(64) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD CONSTRAINT "PK_3def88b3f662809c2c75f04e016" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "otp_records" ALTER COLUMN "consumed_at" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "otp_records" ALTER COLUMN "consumed_at" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP CONSTRAINT "PK_3def88b3f662809c2c75f04e016"`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD CONSTRAINT "PK_3def88b3f662809c2c75f04e016" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "verifier"`);
        await queryRunner.query(`ALTER TABLE "otp_records" DROP COLUMN "resend_count"`);
        await queryRunner.query(`ALTER TABLE "customer_addresses" DROP COLUMN "is_active"`);
        await queryRunner.query(`ALTER TABLE "otp_records" ADD "otp_hash" character varying NOT NULL`);
    }

}
