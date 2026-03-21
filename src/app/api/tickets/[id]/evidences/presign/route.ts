import { NextRequest } from "next/server";
import { createEvidencePresignController } from "@/controller/TicketEvidenceController";

type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return createEvidencePresignController(req, id);
}
