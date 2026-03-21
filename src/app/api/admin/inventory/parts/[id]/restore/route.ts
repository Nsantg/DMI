import { NextRequest } from "next/server";
import { restoreInventoryPartController } from "@/controller/InventoryPartController";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return restoreInventoryPartController(req, id);
}

