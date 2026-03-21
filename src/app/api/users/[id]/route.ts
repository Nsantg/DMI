import { userController } from "../../../../controller/UserController";
import { initializeDatabase } from "../../../../lib/database";
import { NextRequest, NextResponse } from "next/server";

const initDb = async () => {
  try {
    await initializeDatabase();
  } catch (error) {
    console.error("Database connection failed:", error);
  }
};

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  await initDb();
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 });
  }
  return userController.update(request, id);
}


export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  await initDb();
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 });
  }
  return userController.delete(request, id);
}
