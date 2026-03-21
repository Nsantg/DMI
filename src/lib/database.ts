import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { User } from "@/entity/User";
import { UserInfo } from "@/entity/UserInfo";
import { WorkShift } from "@/entity/WorkShift";
import { ServiceTicket } from "@/entity/ServiceTicket";
import { TicketAssignment } from "@/entity/TicketAssignment";
import { TicketEvent } from "@/entity/TicketEvent";
import { TicketProgress } from "@/entity/TicketProgress";
import { FireAlarmInspection } from "@/entity/FireAlarmInspection";
import { InventoryPart } from "@/entity/InventoryPart";
import { TechnicianPartStock } from "@/entity/TechnicianPartStock";
import { PartMovement } from "@/entity/PartMovement";
import { TicketEvidence } from "@/entity/TicketEvidence";
import { Notification } from "@/entity/Notification";
import { TicketSignature } from "@/entity/TicketSignature"; // ← NUEVO

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DATABASE_HOST,
  port: parseInt(process.env.DATABASE_PORT || "5432"),
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  synchronize: false,
  logging: process.env.NODE_ENV === "development",
  entities: [
    User,
    UserInfo,
    WorkShift,
    ServiceTicket,
    TicketAssignment,
    TicketEvent,
    TicketProgress,
    FireAlarmInspection,
    InventoryPart,
    TechnicianPartStock,
    PartMovement,
    TicketEvidence,
    Notification,
    TicketSignature, // ← NUEVO
  ],
  migrations:
      process.env.TYPEORM_CLI === "true" ? ["src/migrations/*.ts"] : [],
  subscribers: [],
});

let initialized = false;

async function connectWithRetry(retries = 10, delayMs = 3000): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await AppDataSource.initialize();
      console.log("✅ Database connected successfully");
      return;
    } catch (error) {
      console.error(`❌ DB connection attempt ${attempt}/${retries} failed:`, error);
      if (attempt === retries) throw error;
      console.log(`⏳ Retrying in ${delayMs / 1000}s...`);
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }
}

export const initializeDatabase = async (): Promise<DataSource> => {
  if (!AppDataSource.isInitialized && !initialized) {
    initialized = true;
    try {
      await connectWithRetry();
    } catch (error) {
      initialized = false;
      console.error("Database initialization error:", error);
      throw error;
    }
  }
  return AppDataSource;
};