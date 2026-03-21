import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTicketEvidences1772200000000 implements MigrationInterface {
  name = "AddTicketEvidences1772200000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ticket_evidences" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" uuid NOT NULL,
        "uploadedByUserId" uuid NOT NULL,
        "s3Key" text NOT NULL,
        "originalFileName" text NOT NULL,
        "mimeType" varchar(120) NOT NULL,
        "fileSize" integer NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ticket_evidences" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ticket_evidences_ticket" FOREIGN KEY ("ticketId")
          REFERENCES "service_tickets"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ticket_evidences_user" FOREIGN KEY ("uploadedByUserId")
          REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ticket_evidences_s3_key" ON "ticket_evidences" ("s3Key")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ticket_evidences_ticket" ON "ticket_evidences" ("ticketId")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ticket_evidences_uploaded_by" ON "ticket_evidences" ("uploadedByUserId")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_evidences_uploaded_by"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_evidences_ticket"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_evidences_s3_key"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ticket_evidences"`);
  }
}
