import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTicketSignatures1773850000000 implements MigrationInterface {
    name = "AddTicketSignatures1773850000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
      CREATE TYPE "public"."ticket_signatures_signertype_enum" AS ENUM(
        'customer',
        'tech'
      )
    `);

        await queryRunner.query(`
      CREATE TABLE "ticket_signatures" (
        "id"            UUID          NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId"      UUID          NOT NULL,
        "signerType"    "public"."ticket_signatures_signertype_enum" NOT NULL,
        "technicianId"  UUID,
        "signature"     TEXT          NOT NULL,
        "signedAt"      TIMESTAMPTZ   NOT NULL DEFAULT now(),

        CONSTRAINT "PK_ticket_signatures" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ticket_signatures_ticket"
          FOREIGN KEY ("ticketId")
          REFERENCES "service_tickets"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_ticket_signatures_technician"
          FOREIGN KEY ("technicianId")
          REFERENCES "users"("id")
          ON DELETE SET NULL
      )
    `);

        await queryRunner.query(`
      CREATE INDEX "IDX_ticket_signatures_ticketId"
        ON "ticket_signatures" ("ticketId")
    `);

        await queryRunner.query(`
      CREATE INDEX "IDX_ticket_signatures_signerType"
        ON "ticket_signatures" ("signerType")
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_signatures_signerType"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_signatures_ticketId"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "ticket_signatures"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."ticket_signatures_signertype_enum"`);
    }
}