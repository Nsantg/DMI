import { MigrationInterface, QueryRunner } from "typeorm";

export class AddInventoryPartNameAndSku1773275000000 implements MigrationInterface {
  name = "AddInventoryPartNameAndSku1773275000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      ADD COLUMN "partName" TEXT
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      ADD COLUMN "sku" TEXT
    `);

    await queryRunner.query(`
      UPDATE "inventory_parts"
      SET "partName" = TRIM("description"),
          "sku" = UPPER(TRIM("partNumber"))
      WHERE "partName" IS NULL OR "sku" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      ALTER COLUMN "partName" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      ALTER COLUMN "sku" SET NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      DROP COLUMN IF EXISTS "sku"
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory_parts"
      DROP COLUMN IF EXISTS "partName"
    `);
  }
}
