import { getMyStockController } from "@/controller/InventoryFlowController";

export async function GET() {
  return getMyStockController();
}
