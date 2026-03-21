import { NextRequest } from "next/server";
import { workShiftController } from "../../../../controller/WorkShiftController";
import { initializeDatabase } from "../../../../lib/database";
import { applyRateLimit } from "../../../../lib/rateLimiter";

const initDb = async () => {
    try {
        await initializeDatabase();
    } catch (error) {
        console.error("Database connection failed:", error);
    }
};

export async function POST(request: NextRequest) {
    const limited = await applyRateLimit(request, "general");
    if (limited) return limited;
    await initDb();
    return workShiftController.startShift(request);
}