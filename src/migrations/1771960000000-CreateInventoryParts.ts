import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateInventoryParts1771960000000 implements MigrationInterface {
  name = "CreateInventoryParts1771960000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ── Enums ──────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TYPE "public"."part_state_enum" AS ENUM(
        'NEW',
        'USED'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."part_type_enum" AS ENUM(
        'FIRE',
        'BURGLAR',
        'CCTV',
        'ACCESS',
        'SOUND',
        'OTHER'
      )
    `);

    // ── Tabla principal ────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "inventory_parts" (
        "id"          UUID            NOT NULL DEFAULT uuid_generate_v4(),
        "partNumber"  TEXT            NOT NULL,
        "description" TEXT            NOT NULL,
        "quantity"    INTEGER         NOT NULL DEFAULT 0,
        "price"       NUMERIC(10, 2)  NULL,
        "brand"       TEXT            NULL,
        "state"       "public"."part_state_enum"  NOT NULL,
        "type"        "public"."part_type_enum"   NOT NULL,
        "isActive"    BOOLEAN         NOT NULL DEFAULT true,
        "createdAt"   TIMESTAMPTZ     NOT NULL DEFAULT now(),
        "updatedAt"   TIMESTAMPTZ     NOT NULL DEFAULT now(),

        CONSTRAINT "PK_inventory_parts"        PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_parts_partNumber" UNIQUE ("partNumber"),
        CONSTRAINT "CHK_inventory_parts_quantity"  CHECK ("quantity" >= 0),
        CONSTRAINT "CHK_inventory_parts_price"     CHECK ("price" IS NULL OR "price" >= 0)
      )
    `);

    // ── Índices ────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE INDEX "IDX_inventory_parts_isActive"
        ON "inventory_parts" ("isActive")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_parts_isActive"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory_parts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."part_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."part_state_enum"`);
  }
}

