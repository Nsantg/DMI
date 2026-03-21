import { NextRequest } from "next/server";
import { listInventoryMovementsController } from "@/controller/InventoryFlowController";

export async function GET(req: NextRequest) {
  return listInventoryMovementsController(req);
}
