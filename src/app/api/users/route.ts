import { NextResponse } from "next/server";
import { userController } from "../../../controller/UserController";
import { initializeDatabase } from "../../../lib/database";
import { NextRequest } from "next/server";
import { applyRateLimit } from "../../../lib/rateLimiter";

// Initialize database connection before handling requests
const initDb = async () => {
  try {
    await initializeDatabase();
  } catch (error) {
    console.error("Database connection failed:", error);
  }
};

export async function POST(request: NextRequest) {
  const limited = await applyRateLimit(request, "sensitive");
  if (limited) return limited;
  await initDb();
  return userController.create(request);
}

export async function GET(request: NextRequest) {
  await initDb();
  return userController.getAll(request);
}

export async function DELETE(request: NextRequest) {
  await initDb();
  // Extraer el id de la URL (Next.js route handler)
  const url = new URL(request.url);
  const id = url.pathname.split("/").pop();
  if (!id) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 });
  }
  return userController.delete(request, id);
}
