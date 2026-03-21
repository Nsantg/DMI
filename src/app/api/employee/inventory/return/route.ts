import { NextRequest } from "next/server";
import { returnPartToHqController } from "@/controller/InventoryFlowController";

export async function POST(req: NextRequest) {
  return returnPartToHqController(req);
}
