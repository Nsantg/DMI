import { NextRequest } from "next/server";
import {
    getTicketSignaturesController,
    saveTicketSignatureController,
} from "@/controller/TicketSignatureController";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: Context) {
    const { id } = await context.params;
    return getTicketSignaturesController(req, id);
}

export async function POST(req: NextRequest, context: Context) {
    const { id } = await context.params;
    return saveTicketSignatureController(req, id);
}