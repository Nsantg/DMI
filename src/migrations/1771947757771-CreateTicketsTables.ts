import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTicketsTables1771947757771 implements MigrationInterface {

  name = "CreateTicketsTables1771947757771";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ── Enum ──────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TYPE "public"."ticket_status_enum" AS ENUM(
        'OPEN',
        'ASSIGNED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELED'
      )
    `);

    // ── service_tickets ───────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "service_tickets" (
        "id"                UUID          NOT NULL DEFAULT uuid_generate_v4(),
        "customerName"      TEXT          NOT NULL,
        "scheduledAt"       TIMESTAMPTZ   NOT NULL,
        "status"            "public"."ticket_status_enum"
                                          NOT NULL DEFAULT 'OPEN',
        "createdByAdminId"  UUID          NOT NULL,
        "createdAt"         TIMESTAMPTZ   NOT NULL DEFAULT now(),
        "updatedAt"         TIMESTAMPTZ   NOT NULL DEFAULT now(),

        CONSTRAINT "PK_service_tickets" PRIMARY KEY ("id"),
        CONSTRAINT "FK_service_tickets_admin"
          FOREIGN KEY ("createdByAdminId")
          REFERENCES "users"("id")
          ON DELETE RESTRICT
      )
    `);

    // ── ticket_assignments ────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "ticket_assignments" (
        "id"                UUID          NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId"          UUID          NOT NULL,
        "technicianId"      UUID          NOT NULL,
        "assignedByAdminId" UUID          NOT NULL,
        "assignedAt"        TIMESTAMPTZ   NOT NULL DEFAULT now(),
        "isPrimary"         BOOLEAN               DEFAULT false,

        CONSTRAINT "PK_ticket_assignments" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_ticket_technician"
          UNIQUE ("ticketId", "technicianId"),
        CONSTRAINT "FK_ticket_assignments_ticket"
          FOREIGN KEY ("ticketId")
          REFERENCES "service_tickets"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_ticket_assignments_technician"
          FOREIGN KEY ("technicianId")
          REFERENCES "users"("id")
          ON DELETE RESTRICT,
        CONSTRAINT "FK_ticket_assignments_admin"
          FOREIGN KEY ("assignedByAdminId")
          REFERENCES "users"("id")
          ON DELETE RESTRICT
      )
    `);

    // ── Índices ────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE INDEX "IDX_service_tickets_status"
        ON "service_tickets" ("status")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_service_tickets_scheduledAt"
        ON "service_tickets" ("scheduledAt")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_assignments_ticketId"
        ON "ticket_assignments" ("ticketId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_assignments_technicianId"
        ON "ticket_assignments" ("technicianId")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ticket_assignments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "service_tickets"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."ticket_status_enum"`);
  }
}
