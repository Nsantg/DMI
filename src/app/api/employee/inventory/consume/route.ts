import { NextRequest } from "next/server";
import { consumePartOnTicketController } from "@/controller/InventoryFlowController";

export async function POST(req: NextRequest) {
  return consumePartOnTicketController(req);
}
