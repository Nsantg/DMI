import { NextRequest } from "next/server";
import { assignTechniciansController } from "@/controller/TicketController";

type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return assignTechniciansController(req, id);
}