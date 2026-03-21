import { NextRequest } from "next/server";
import {
  getTicketByIdController,
  updateTicketController,
} from "@/controller/TicketController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getTicketByIdController(req, id);
}

export async function PATCH(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return updateTicketController(req, id);
}