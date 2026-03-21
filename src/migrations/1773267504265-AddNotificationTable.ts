import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotificationTable1773267504265 implements MigrationInterface {
    name = 'AddNotificationTable1773267504265'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "service_tickets" DROP CONSTRAINT "FK_service_tickets_admin"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" DROP CONSTRAINT "FK_ticket_assignments_ticket"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" DROP CONSTRAINT "FK_ticket_assignments_technician"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" DROP CONSTRAINT "FK_ticket_assignments_admin"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_service_tickets_status"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_service_tickets_scheduledAt"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ticket_assignments_ticketId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ticket_assignments_technicianId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_inventory_parts_isActive"`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" DROP CONSTRAINT "CHK_inventory_parts_quantity"`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" DROP CONSTRAINT "CHK_inventory_parts_price"`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "title" text NOT NULL, "message" text NOT NULL, "relatedTicketId" uuid, "isRead" boolean NOT NULL DEFAULT false, "readAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TYPE "public"."ticket_status_enum" RENAME TO "ticket_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."service_tickets_status_enum" AS ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED')`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" TYPE "public"."service_tickets_status_enum" USING "status"::"text"::"public"."service_tickets_status_enum"`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" SET DEFAULT 'OPEN'`);
        await queryRunner.query(`DROP TYPE "public"."ticket_status_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."service_tickets_serviceReportType_enum" RENAME TO "service_tickets_serviceReportType_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."service_tickets_servicereporttype_enum" AS ENUM('BILLABLE', 'FULL_WARRANTY', 'EXTENDED_WARRANTY', 'MATERIAL_WARRANTY_ONLY', 'LABOR_WARRANTY_ONLY', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "serviceReportType" TYPE "public"."service_tickets_servicereporttype_enum" USING "serviceReportType"::"text"::"public"."service_tickets_servicereporttype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."service_tickets_serviceReportType_enum_old"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ALTER COLUMN "isPrimary" SET NOT NULL`);
        await queryRunner.query(`ALTER TYPE "public"."part_state_enum" RENAME TO "part_state_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."inventory_parts_state_enum" AS ENUM('NEW', 'USED')`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ALTER COLUMN "state" TYPE "public"."inventory_parts_state_enum" USING "state"::"text"::"public"."inventory_parts_state_enum"`);
        await queryRunner.query(`DROP TYPE "public"."part_state_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."part_type_enum" RENAME TO "part_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."inventory_parts_type_enum" AS ENUM('FIRE', 'BURGLAR', 'CCTV', 'ACCESS', 'SOUND', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ALTER COLUMN "type" TYPE "public"."inventory_parts_type_enum" USING "type"::"text"::"public"."inventory_parts_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."part_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ADD CONSTRAINT "FK_ef61bd417790946c95d0a0ecfbd" FOREIGN KEY ("createdByAdminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ADD CONSTRAINT "FK_81aaae03be70066c53256a4321f" FOREIGN KEY ("technicianId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ADD CONSTRAINT "FK_07ab22dc05d12f183f41328fd4c" FOREIGN KEY ("assignedByAdminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_7635c68f6c9f35a20f6168cfe2a" FOREIGN KEY ("relatedTicketId") REFERENCES "service_tickets"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_7635c68f6c9f35a20f6168cfe2a"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" DROP CONSTRAINT "FK_07ab22dc05d12f183f41328fd4c"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" DROP CONSTRAINT "FK_81aaae03be70066c53256a4321f"`);
        await queryRunner.query(`ALTER TABLE "service_tickets" DROP CONSTRAINT "FK_ef61bd417790946c95d0a0ecfbd"`);
        await queryRunner.query(`CREATE TYPE "public"."part_type_enum_old" AS ENUM('FIRE', 'BURGLAR', 'CCTV', 'ACCESS', 'SOUND', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ALTER COLUMN "type" TYPE "public"."part_type_enum_old" USING "type"::"text"::"public"."part_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."inventory_parts_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."part_type_enum_old" RENAME TO "part_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."part_state_enum_old" AS ENUM('NEW', 'USED')`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ALTER COLUMN "state" TYPE "public"."part_state_enum_old" USING "state"::"text"::"public"."part_state_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."inventory_parts_state_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."part_state_enum_old" RENAME TO "part_state_enum"`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ALTER COLUMN "isPrimary" DROP NOT NULL`);
        await queryRunner.query(`CREATE TYPE "public"."service_tickets_serviceReportType_enum_old" AS ENUM('BILLABLE', 'FULL_WARRANTY', 'EXTENDED_WARRANTY', 'MATERIAL_WARRANTY_ONLY', 'LABOR_WARRANTY_ONLY', 'OTHER')`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "serviceReportType" TYPE "public"."service_tickets_serviceReportType_enum_old" USING "serviceReportType"::"text"::"public"."service_tickets_serviceReportType_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."service_tickets_servicereporttype_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."service_tickets_serviceReportType_enum_old" RENAME TO "service_tickets_serviceReportType_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."ticket_status_enum_old" AS ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED')`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" TYPE "public"."ticket_status_enum_old" USING "status"::"text"::"public"."ticket_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ALTER COLUMN "status" SET DEFAULT 'OPEN'`);
        await queryRunner.query(`DROP TYPE "public"."service_tickets_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."ticket_status_enum_old" RENAME TO "ticket_status_enum"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ADD CONSTRAINT "CHK_inventory_parts_price" CHECK (((price IS NULL) OR (price >= (0)::numeric)))`);
        await queryRunner.query(`ALTER TABLE "inventory_parts" ADD CONSTRAINT "CHK_inventory_parts_quantity" CHECK ((quantity >= 0))`);
        await queryRunner.query(`CREATE INDEX "IDX_inventory_parts_isActive" ON "inventory_parts" ("isActive") `);
        await queryRunner.query(`CREATE INDEX "IDX_ticket_assignments_technicianId" ON "ticket_assignments" ("technicianId") `);
        await queryRunner.query(`CREATE INDEX "IDX_ticket_assignments_ticketId" ON "ticket_assignments" ("ticketId") `);
        await queryRunner.query(`CREATE INDEX "IDX_service_tickets_scheduledAt" ON "service_tickets" ("scheduledAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_service_tickets_status" ON "service_tickets" ("status") `);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ADD CONSTRAINT "FK_ticket_assignments_admin" FOREIGN KEY ("assignedByAdminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ADD CONSTRAINT "FK_ticket_assignments_technician" FOREIGN KEY ("technicianId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_assignments" ADD CONSTRAINT "FK_ticket_assignments_ticket" FOREIGN KEY ("ticketId") REFERENCES "service_tickets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "service_tickets" ADD CONSTRAINT "FK_service_tickets_admin" FOREIGN KEY ("createdByAdminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

}
