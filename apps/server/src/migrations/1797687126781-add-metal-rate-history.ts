import {MigrationInterface, QueryRunner} from "typeorm";

export class AddMetalRateHistory1797687126781 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "jewellery_metal_rate_history" ("createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "metalRateId" character varying(64), "metalType" character varying(32) NOT NULL, "purity" character varying(64) NOT NULL, "currencyCode" character varying(8) NOT NULL, "previousRatePerGram" numeric(14,4), "newRatePerGram" numeric(14,4) NOT NULL, "deltaPerGram" numeric(14,4) NOT NULL DEFAULT '0', "changePercent" numeric(8,2), "effectiveDate" character varying(32), "circularNote" character varying(255), "changedByUserId" character varying(64), "id" SERIAL NOT NULL, CONSTRAINT "PK_f3717914c509316abce3da11877" PRIMARY KEY ("id"))`, undefined);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_1efbdda058c3a9b6a6b5816718" ON "jewellery_metal_rate_history" ("currencyCode", "metalType", "purity") `, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_1efbdda058c3a9b6a6b5816718"`, undefined);
        await queryRunner.query(`DROP TABLE IF EXISTS "jewellery_metal_rate_history"`, undefined);
   }

}
