import { NextRequest } from "next/server";
import { getTicketConsumedPartsController } from "@/controller/TicketController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getTicketConsumedPartsController(req, id);
}
