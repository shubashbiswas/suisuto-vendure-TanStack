import {MigrationInterface, QueryRunner} from "typeorm";

export class AddJewelleryPricePlugin1797682204369 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`CREATE SEQUENCE IF NOT EXISTS "jewellery_metal_rate_id_seq" OWNED BY "jewellery_metal_rate"."id"`, undefined);
        await queryRunner.query(`ALTER TABLE "jewellery_metal_rate" ALTER COLUMN "id" SET DEFAULT nextval('"jewellery_metal_rate_id_seq"')`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "jewellery_metal_rate" ALTER COLUMN "id" DROP DEFAULT`, undefined);
        await queryRunner.query(`DROP SEQUENCE "jewellery_metal_rate_id_seq"`, undefined);
   }

}
