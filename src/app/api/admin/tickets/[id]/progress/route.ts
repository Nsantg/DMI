import { NextRequest } from "next/server";
import { getTicketProgressForAdminController } from "@/controller/TicketController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getTicketProgressForAdminController(req, id);
}
