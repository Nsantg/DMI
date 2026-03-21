import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFireAlarmInspection1772000000000 implements MigrationInterface {
  name = "AddFireAlarmInspection1772000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "service_tickets"
      ADD COLUMN "fireAlarmInspectionEnabled" boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."fire_alarm_initiation_device_type_enum" AS ENUM(
        'SMOKE_DETECTOR',
        'HEAT_DETECTOR',
        'PULLSTATION',
        'CO_DETECTOR',
        'SPRINKLER_SYSTEM',
        'OTHER'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."fire_alarm_annunciating_device_type_enum" AS ENUM(
        'KEYPAD',
        'HORNSTROBE',
        'STROBE',
        'OTHER'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."fire_alarm_nacs_state_enum" AS ENUM(
        'NORMAL_CONNECTED',
        'NOT_NORMAL_OR_DISCONNECTED'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "fire_alarm_inspections" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" uuid NOT NULL,
        "systemInTest" boolean NOT NULL,
        "techniciansOnTest" integer NOT NULL,
        "visualInspectionNotes" text NOT NULL,
        "batteryStickerDate" date NOT NULL,
        "initiationDeviceType" "public"."fire_alarm_initiation_device_type_enum" NOT NULL,
        "initiationDeviceCount" integer NOT NULL,
        "annunciatingDeviceType" "public"."fire_alarm_annunciating_device_type_enum" NOT NULL,
        "annunciatingDeviceCount" integer NOT NULL,
        "nacsSystemState" "public"."fire_alarm_nacs_state_enum" NOT NULL,
        "nacsComments" text NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_fire_alarm_inspections" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_fire_alarm_inspections_ticket" UNIQUE ("ticketId"),
        CONSTRAINT "FK_fire_alarm_inspections_ticket" FOREIGN KEY ("ticketId")
          REFERENCES "service_tickets"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_fire_alarm_inspections_ticketId"
      ON "fire_alarm_inspections" ("ticketId")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_fire_alarm_inspections_ticketId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "fire_alarm_inspections"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."fire_alarm_nacs_state_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."fire_alarm_annunciating_device_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."fire_alarm_initiation_device_type_enum"`);
    await queryRunner.query(`
      ALTER TABLE "service_tickets"
      DROP COLUMN IF EXISTS "fireAlarmInspectionEnabled"
    `);
  }
}
