import { NextRequest } from "next/server";
import { getEmployeeTicketByIdController } from "@/controller/EmployeeTicketController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getEmployeeTicketByIdController(req, id);
}
