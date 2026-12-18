import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoutureTailoringFields1790160000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Couture & Made-to-Order Custom Fields on Product
        await queryRunner.query(
            `ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "customFieldsLeadtimedays" integer DEFAULT 0;`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "customFieldsIscustomizable" boolean DEFAULT false;`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "customFieldsCustomtailoringfeepercent" double precision DEFAULT 0;`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "customFieldsRunwayvideourl" character varying(255);`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "customFieldsPairedproductslugs" character varying(255);`,
            undefined,
        );

        // Custom Tailoring Measurement Fields on OrderLine
        await queryRunner.query(
            `ALTER TABLE "order_line" ADD COLUMN IF NOT EXISTS "customFieldsSizingmode" character varying(255) DEFAULT 'standard';`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "order_line" ADD COLUMN IF NOT EXISTS "customFieldsCustommeasurements" text;`,
            undefined,
        );
        await queryRunner.query(
            `ALTER TABLE "order_line" ADD COLUMN IF NOT EXISTS "customFieldsTailoringnotes" text;`,
            undefined,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_line" DROP COLUMN IF EXISTS "customFieldsTailoringnotes";`, undefined);
        await queryRunner.query(`ALTER TABLE "order_line" DROP COLUMN IF EXISTS "customFieldsCustommeasurements";`, undefined);
        await queryRunner.query(`ALTER TABLE "order_line" DROP COLUMN IF EXISTS "customFieldsSizingmode";`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN IF EXISTS "customFieldsPairedproductslugs";`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN IF EXISTS "customFieldsRunwayvideourl";`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN IF EXISTS "customFieldsCustomtailoringfeepercent";`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN IF EXISTS "customFieldsIscustomizable";`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN IF EXISTS "customFieldsLeadtimedays";`, undefined);
    }
}
