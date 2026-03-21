import { NextRequest } from "next/server";
import {
  createInventoryPartController,
  listInventoryPartsController,
} from "@/controller/InventoryPartController";

export async function GET(req: NextRequest) {
  return listInventoryPartsController(req);
}

export async function POST(req: NextRequest) {
  return createInventoryPartController(req);
}

