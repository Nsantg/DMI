import { MigrationInterface, QueryRunner } from "typeorm";

export class AddShiftSummaryReport1773861497309 implements MigrationInterface {
    name = 'AddShiftSummaryReport1773861497309'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "shift_summary_reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "fromDate" date NOT NULL, "toDate" date NOT NULL, "entries" jsonb NOT NULL, "totalAdjustedSeconds" double precision NOT NULL, "hourlyRate" double precision NOT NULL, "totalPayment" double precision NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "employee_id" uuid NOT NULL, "created_by_id" uuid NOT NULL, CONSTRAINT "PK_44375e2e9cad8aa4f81af4f5008" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TYPE "public"."ticket_event_type_enum" RENAME TO "ticket_event_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."ticket_events_eventtype_enum" AS ENUM('LEFT_TO_JOB', 'ARRIVED_AT_SITE', 'JOB_STARTED', 'JOB_COMPLETED')`);
        await queryRunner.query(`ALTER TABLE "ticket_events" ALTER COLUMN "eventType" TYPE "public"."ticket_events_eventtype_enum" USING "eventType"::"text"::"public"."ticket_events_eventtype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."ticket_event_type_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_initiation_device_type_enum" RENAME TO "fire_alarm_initiation_device_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_inspections_initiationdevicetype_enum" AS ENUM('SMOKE_DETECTOR', 'HEAT_DETECTOR', 'PULLSTATION', 'CO_DETECTOR', 'SPRINKLER_SYSTEM', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "initiationDeviceType" TYPE "public"."fire_alarm_inspections_initiationdevicetype_enum" USING "initiationDeviceType"::"text"::"public"."fire_alarm_inspections_initiationdevicetype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_initiation_device_type_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_annunciating_device_type_enum" RENAME TO "fire_alarm_annunciating_device_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_inspections_annunciatingdevicetype_enum" AS ENUM('KEYPAD', 'HORNSTROBE', 'STROBE', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "annunciatingDeviceType" TYPE "public"."fire_alarm_inspections_annunciatingdevicetype_enum" USING "annunciatingDeviceType"::"text"::"public"."fire_alarm_inspections_annunciatingdevicetype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_annunciating_device_type_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_nacs_state_enum" RENAME TO "fire_alarm_nacs_state_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_inspections_nacssystemstate_enum" AS ENUM('NORMAL_CONNECTED', 'NOT_NORMAL_OR_DISCONNECTED')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "nacsSystemState" TYPE "public"."fire_alarm_inspections_nacssystemstate_enum" USING "nacsSystemState"::"text"::"public"."fire_alarm_inspections_nacssystemstate_enum"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_nacs_state_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."part_movement_type_enum" RENAME TO "part_movement_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."part_movements_movementtype_enum" AS ENUM('INBOUND_HQ', 'ASSIGN_TO_TECH', 'RETURN_TO_HQ', 'CONSUME_ON_TICKET', 'ADJUSTMENT')`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "movementType" TYPE "public"."part_movements_movementtype_enum" USING "movementType"::"text"::"public"."part_movements_movementtype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."part_movement_type_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."inventory_location_type_enum" RENAME TO "inventory_location_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."part_movements_fromlocationtype_enum" AS ENUM('HQ', 'TECHNICIAN', 'CONSUMED')`);
        await queryRunner.query(`CREATE TYPE "public"."part_movements_tolocationtype_enum" AS ENUM('HQ', 'TECHNICIAN', 'CONSUMED')`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "fromLocationType" TYPE "public"."part_movements_fromlocationtype_enum" USING "fromLocationType"::"text"::"public"."part_movements_fromlocationtype_enum"`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "toLocationType" TYPE "public"."part_movements_tolocationtype_enum" USING "toLocationType"::"text"::"public"."part_movements_tolocationtype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."inventory_location_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "shift_summary_reports" ADD CONSTRAINT "FK_e66caa651c3c880989caf847e95" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "shift_summary_reports" ADD CONSTRAINT "FK_eb4e455a0251ae8773e59e4a45d" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "shift_summary_reports" DROP CONSTRAINT "FK_eb4e455a0251ae8773e59e4a45d"`);
        await queryRunner.query(`ALTER TABLE "shift_summary_reports" DROP CONSTRAINT "FK_e66caa651c3c880989caf847e95"`);
        await queryRunner.query(`CREATE TYPE "public"."inventory_location_type_enum_old" AS ENUM('HQ', 'TECHNICIAN', 'CONSUMED')`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "toLocationType" TYPE "public"."inventory_location_type_enum_old" USING "toLocationType"::"text"::"public"."inventory_location_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "fromLocationType" TYPE "public"."inventory_location_type_enum_old" USING "fromLocationType"::"text"::"public"."inventory_location_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."part_movements_tolocationtype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."part_movements_fromlocationtype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."inventory_location_type_enum_old" RENAME TO "inventory_location_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."part_movement_type_enum_old" AS ENUM('INBOUND_HQ', 'ASSIGN_TO_TECH', 'RETURN_TO_HQ', 'CONSUME_ON_TICKET', 'ADJUSTMENT')`);
        await queryRunner.query(`ALTER TABLE "part_movements" ALTER COLUMN "movementType" TYPE "public"."part_movement_type_enum_old" USING "movementType"::"text"::"public"."part_movement_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."part_movements_movementtype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."part_movement_type_enum_old" RENAME TO "part_movement_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_nacs_state_enum_old" AS ENUM('NORMAL_CONNECTED', 'NOT_NORMAL_OR_DISCONNECTED')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "nacsSystemState" TYPE "public"."fire_alarm_nacs_state_enum_old" USING "nacsSystemState"::"text"::"public"."fire_alarm_nacs_state_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_inspections_nacssystemstate_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_nacs_state_enum_old" RENAME TO "fire_alarm_nacs_state_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_annunciating_device_type_enum_old" AS ENUM('KEYPAD', 'HORNSTROBE', 'STROBE', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "annunciatingDeviceType" TYPE "public"."fire_alarm_annunciating_device_type_enum_old" USING "annunciatingDeviceType"::"text"::"public"."fire_alarm_annunciating_device_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_inspections_annunciatingdevicetype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_annunciating_device_type_enum_old" RENAME TO "fire_alarm_annunciating_device_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."fire_alarm_initiation_device_type_enum_old" AS ENUM('SMOKE_DETECTOR', 'HEAT_DETECTOR', 'PULLSTATION', 'CO_DETECTOR', 'SPRINKLER_SYSTEM', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "fire_alarm_inspections" ALTER COLUMN "initiationDeviceType" TYPE "public"."fire_alarm_initiation_device_type_enum_old" USING "initiationDeviceType"::"text"::"public"."fire_alarm_initiation_device_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."fire_alarm_inspections_initiationdevicetype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."fire_alarm_initiation_device_type_enum_old" RENAME TO "fire_alarm_initiation_device_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."ticket_event_type_enum_old" AS ENUM('LEFT_TO_JOB', 'ARRIVED_AT_SITE', 'JOB_STARTED', 'JOB_COMPLETED')`);
        await queryRunner.query(`ALTER TABLE "ticket_events" ALTER COLUMN "eventType" TYPE "public"."ticket_event_type_enum_old" USING "eventType"::"text"::"public"."ticket_event_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."ticket_events_eventtype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."ticket_event_type_enum_old" RENAME TO "ticket_event_type_enum"`);
        await queryRunner.query(`DROP TABLE "shift_summary_reports"`);
    }

}