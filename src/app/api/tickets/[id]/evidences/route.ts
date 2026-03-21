import { NextRequest } from "next/server";
import {
  listTicketEvidencesController,
  registerTicketEvidenceController,
} from "@/controller/TicketEvidenceController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return listTicketEvidencesController(req, id);
}

export async function POST(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return registerTicketEvidenceController(req, id);
}
