import { NextRequest } from "next/server";
import { listMyMovementsController } from "@/controller/InventoryFlowController";

export async function GET(req: NextRequest) {
  return listMyMovementsController(req);
}
