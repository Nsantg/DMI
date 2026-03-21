import { NextRequest } from "next/server";
import { adjustInventoryPartQuantityController } from "@/controller/InventoryPartController";

type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return adjustInventoryPartQuantityController(req, id);
}

