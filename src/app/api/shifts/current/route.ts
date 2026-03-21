import { NextRequest } from "next/server";
import { workShiftController } from "../../../../controller/WorkShiftController";
import { initializeDatabase } from "../../../../lib/database";

const initDb = async () => {
    try {
        await initializeDatabase();
    } catch (error) {
        console.error("Database connection failed:", error);
    }
};

export async function GET(request: NextRequest) {
    await initDb();
    return workShiftController.currentShift(request);
}