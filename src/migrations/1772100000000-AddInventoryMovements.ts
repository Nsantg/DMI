import { MigrationInterface, QueryRunner } from "typeorm";

export class AddInventoryMovements1772100000000 implements MigrationInterface {
  name = "AddInventoryMovements1772100000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."inventory_location_type_enum" AS ENUM(
        'HQ',
        'TECHNICIAN',
        'CONSUMED'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."part_movement_type_enum" AS ENUM(
        'INBOUND_HQ',
        'ASSIGN_TO_TECH',
        'RETURN_TO_HQ',
        'CONSUME_ON_TICKET',
        'ADJUSTMENT'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "technician_part_stocks" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "partId" uuid NOT NULL,
        "technicianId" uuid NOT NULL,
        "quantity" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_technician_part_stocks" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_technician_part_stock" UNIQUE ("partId", "technicianId"),
        CONSTRAINT "FK_technician_part_stocks_part" FOREIGN KEY ("partId")
          REFERENCES "inventory_parts"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_technician_part_stocks_user" FOREIGN KEY ("technicianId")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "part_movements" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "partId" uuid NOT NULL,
        "quantity" integer NOT NULL,
        "movementType" "public"."part_movement_type_enum" NOT NULL,
        "fromLocationType" "public"."inventory_location_type_enum" NOT NULL,
        "toLocationType" "public"."inventory_location_type_enum" NOT NULL,
        "fromUserId" uuid,
        "toUserId" uuid,
        "ticketId" uuid,
        "notes" text,
        "createdByUserId" uuid NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_part_movements" PRIMARY KEY ("id"),
        CONSTRAINT "FK_part_movements_part" FOREIGN KEY ("partId")
          REFERENCES "inventory_parts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_part_movements_from_user" FOREIGN KEY ("fromUserId")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_part_movements_to_user" FOREIGN KEY ("toUserId")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_part_movements_created_by_user" FOREIGN KEY ("createdByUserId")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_part_movements_ticket" FOREIGN KEY ("ticketId")
          REFERENCES "service_tickets"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_technician_part_stock_part" ON "technician_part_stocks" ("partId")`);
    await queryRunner.query(`CREATE INDEX "IDX_technician_part_stock_technician" ON "technician_part_stocks" ("technicianId")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_part" ON "part_movements" ("partId")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_type" ON "part_movements" ("movementType")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_from_user" ON "part_movements" ("fromUserId")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_to_user" ON "part_movements" ("toUserId")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_ticket" ON "part_movements" ("ticketId")`);
    await queryRunner.query(`CREATE INDEX "IDX_part_movement_created_at" ON "part_movements" ("createdAt")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_ticket"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_to_user"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_from_user"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_part_movement_part"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_technician_part_stock_technician"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_technician_part_stock_part"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "part_movements"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "technician_part_stocks"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."part_movement_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."inventory_location_type_enum"`);
  }
}
