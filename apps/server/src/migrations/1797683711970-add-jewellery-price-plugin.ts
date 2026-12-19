import {MigrationInterface, QueryRunner} from "typeorm";

export class AddJewelleryPricePlugin1797683711970 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "product_variant" ADD COLUMN IF NOT EXISTS "customFieldsIsjewellery" boolean DEFAULT false`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN IF EXISTS "customFieldsIsjewellery"`, undefined);
   }

}
