import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTicketProgressTables1771960000000 implements MigrationInterface {
  name = "CreateTicketProgressTables1771960000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."ticket_event_type_enum" AS ENUM(
        'LEFT_TO_JOB',
        'ARRIVED_AT_SITE',
        'JOB_STARTED',
        'JOB_COMPLETED'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "ticket_events" (
        "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" UUID NOT NULL,
        "employeeId" UUID NOT NULL,
        "eventType" "public"."ticket_event_type_enum" NOT NULL,
        "eventAt" TIMESTAMPTZ NOT NULL,
        "lat" DOUBLE PRECISION NOT NULL,
        "lng" DOUBLE PRECISION NOT NULL,
        "accuracyM" DOUBLE PRECISION,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ticket_events" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ticket_events_ticket" FOREIGN KEY ("ticketId") REFERENCES "service_tickets"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ticket_events_employee" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "ticket_progress" (
        "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" UUID NOT NULL,
        "employeeId" UUID NOT NULL,
        "leftToJobAt" TIMESTAMPTZ,
        "leftToJobLat" DOUBLE PRECISION,
        "leftToJobLng" DOUBLE PRECISION,
        "leftToJobAccuracyM" DOUBLE PRECISION,
        "arrivedAtSiteAt" TIMESTAMPTZ,
        "arrivedAtSiteLat" DOUBLE PRECISION,
        "arrivedAtSiteLng" DOUBLE PRECISION,
        "arrivedAtSiteAccuracyM" DOUBLE PRECISION,
        "jobStartedAt" TIMESTAMPTZ,
        "jobStartedLat" DOUBLE PRECISION,
        "jobStartedLng" DOUBLE PRECISION,
        "jobStartedAccuracyM" DOUBLE PRECISION,
        "jobCompletedAt" TIMESTAMPTZ,
        "jobCompletedLat" DOUBLE PRECISION,
        "jobCompletedLng" DOUBLE PRECISION,
        "jobCompletedAccuracyM" DOUBLE PRECISION,
        "travelDurationSeconds" INTEGER,
        "workDurationSeconds" INTEGER,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ticket_progress" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_ticket_progress_ticket_employee" UNIQUE ("ticketId", "employeeId"),
        CONSTRAINT "FK_ticket_progress_ticket" FOREIGN KEY ("ticketId") REFERENCES "service_tickets"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ticket_progress_employee" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_events_ticketId" ON "ticket_events" ("ticketId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_events_employeeId" ON "ticket_events" ("employeeId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_events_eventType" ON "ticket_events" ("eventType")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_events_eventAt" ON "ticket_events" ("eventAt")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_progress_ticketId" ON "ticket_progress" ("ticketId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ticket_progress_employeeId" ON "ticket_progress" ("employeeId")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_progress_employeeId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_progress_ticketId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_events_eventAt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_events_eventType"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_events_employeeId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ticket_events_ticketId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ticket_progress"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ticket_events"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."ticket_event_type_enum"`);
  }
}
