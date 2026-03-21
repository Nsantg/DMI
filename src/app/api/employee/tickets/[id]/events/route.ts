import { NextRequest } from "next/server";
import { createEmployeeTicketEventController } from "@/controller/EmployeeTicketController";

type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return createEmployeeTicketEventController(req, id);
}
