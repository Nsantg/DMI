import { NextRequest } from "next/server";
import { assignPartToTechnicianController } from "@/controller/InventoryFlowController";

export async function POST(req: NextRequest) {
  return assignPartToTechnicianController(req);
}
