import { NextRequest } from "next/server";
import {
  createTicketController,
  getTicketsController,
} from "@/controller/TicketController";

export async function GET(req: NextRequest) {
  return getTicketsController(req);
}

export async function POST(req: NextRequest) {
  return createTicketController(req);
}