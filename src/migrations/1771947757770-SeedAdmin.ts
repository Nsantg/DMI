import { MigrationInterface, QueryRunner } from "typeorm";
import * as bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

export class SeedAdmin1771947757770 implements MigrationInterface {

  public async up(queryRunner: QueryRunner): Promise<void> {
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      console.warn(
        "Seed default user skipped: missing ADMIN_EMAIL or ADMIN_PASSWORD."
      );
      return;
    }

    const existing = await queryRunner.query(
      `SELECT "id" FROM "users" WHERE "email" = $1 LIMIT 1`,
      [ADMIN_EMAIL]
    );

    if (existing.length > 0) {
      console.log("Seed default user skipped: user already exists.");
      return;
    }

    const userId = randomUUID();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

    await queryRunner.query(
      `INSERT INTO "user_info" ("id", "name", "lastName") VALUES ($1, $2, $3)`,
      [userId, "DMI", "Security"]
    );

    await queryRunner.query(
      `INSERT INTO "users" ("id", "email", "password", "role", "userInfoId")
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, ADMIN_EMAIL, passwordHash, "admin", userId]
    );

    console.log(`✅ Default user created: ${ADMIN_EMAIL}`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
    if (!ADMIN_EMAIL) return;

    const rows = await queryRunner.query(
      `SELECT "userInfoId" FROM "users" WHERE "email" = $1`,
      [ADMIN_EMAIL]
    );

    await queryRunner.query(`DELETE FROM "users" WHERE "email" = $1`, [
      ADMIN_EMAIL,
    ]);

    if (rows.length > 0 && rows[0].userInfoId) {
      await queryRunner.query(`DELETE FROM "user_info" WHERE "id" = $1`, [
        rows[0].userInfoId,
      ]);
    }
  }

}
