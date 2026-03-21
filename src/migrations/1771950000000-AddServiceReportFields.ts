import { MigrationInterface, QueryRunner } from "typeorm";

export class AddServiceReportFields1771950000000 implements MigrationInterface {
  name = "AddServiceReportFields1771950000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Crear enum solo si no existe
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "public"."service_tickets_serviceReportType_enum"
          AS ENUM('BILLABLE','FULL_WARRANTY','EXTENDED_WARRANTY','MATERIAL_WARRANTY_ONLY','LABOR_WARRANTY_ONLY','OTHER');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    // Agregar cada columna solo si no existe
    const cols: Array<{ name: string; def: string }> = [
      { name: "accountNumber",    def: `ADD "accountNumber" character varying(255)` },
      { name: "system",           def: `ADD "system" character varying(255)` },
      { name: "serviceReportType",def: `ADD "serviceReportType" "public"."service_tickets_serviceReportType_enum"` },
      { name: "address",          def: `ADD "address" character varying(255)` },
      { name: "panel",            def: `ADD "panel" character varying(255)` },
      { name: "model",            def: `ADD "model" character varying(255)` },
      { name: "requestedBy",      def: `ADD "requestedBy" character varying(255)` },
      { name: "phoneNumber",      def: `ADD "phoneNumber" character varying(50)` },
      { name: "cellphoneNumber",  def: `ADD "cellphoneNumber" character varying(50)` },
      { name: "panelLocation",    def: `ADD "panelLocation" character varying(255)` },
      { name: "acAdapterLocation",def: `ADD "acAdapterLocation" character varying(255)` },
      { name: "reasonForCall",    def: `ADD "reasonForCall" text` },
      { name: "correctiveAction", def: `ADD "correctiveAction" text` },
      { name: "notes",            def: `ADD "notes" text` },
    ];

    for (const col of cols) {
      const exists = await queryRunner.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_name = 'service_tickets' AND column_name = $1`,
        [col.name]
      );
      if (!exists.length) {
        await queryRunner.query(`ALTER TABLE "service_tickets" ${col.def}`);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const drops = [
      "notes","correctiveAction","reasonForCall","acAdapterLocation",
      "panelLocation","cellphoneNumber","phoneNumber","requestedBy",
      "model","panel","address","serviceReportType","system","accountNumber",
    ];
    for (const col of drops) {
      await queryRunner.query(`ALTER TABLE "service_tickets" DROP COLUMN IF EXISTS "${col}"`);
    }
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."service_tickets_serviceReportType_enum"`
    );
  }
}

