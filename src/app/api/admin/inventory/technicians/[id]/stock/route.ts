import { NextRequest } from "next/server";
import { getTechnicianStockByIdController } from "@/controller/InventoryFlowController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getTechnicianStockByIdController(req, id);
}
