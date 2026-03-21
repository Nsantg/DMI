import { NextRequest } from "next/server";
import {
  getInventoryPartByIdController,
  softDeleteInventoryPartController,
  updateInventoryPartController,
} from "@/controller/InventoryPartController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return getInventoryPartByIdController(req, id);
}

export async function PATCH(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return updateInventoryPartController(req, id);
}

export async function DELETE(req: NextRequest, context: Context) {
  const { id } = await context.params;
  return softDeleteInventoryPartController(req, id);
}

