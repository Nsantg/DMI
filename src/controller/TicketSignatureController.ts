import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { ticketSignatureService } from "@/service/TicketSignatureService";
import { ticketService } from "@/service/TicketService";
import { UserRole } from "@/entity/Role";
import { AppError } from "@/lib/AppError";
import { SignerType } from "@/entity/TicketSignature";

// ─── Auth helpers ─────────────────────────────────────────────────────────────

async function requireAuth() {
    const session = await getServerSession(authOptions);
    if (!session?.user)
        return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    return { session };
}

function handleError(err: unknown): NextResponse {
    if (err instanceof AppError)
        return NextResponse.json({ error: err.message }, { status: err.statusCode });
    console.error("[TicketSignatureController]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

// ─── Controllers ──────────────────────────────────────────────────────────────

export async function getTicketSignaturesController(_req: NextRequest, ticketId: string) {
    try {
        const { session, error } = await requireAuth();
        if (error) return error;
        await initializeDatabase();

        // Employee solo puede ver firmas de tickets que tenga asignados
        if (session!.user.role === UserRole.EMPLOYEE) {
            const ticket = await ticketService.getTicketById(ticketId);
            const isAssigned = ticket.assignments?.some(
                (a) => a.technicianId === session!.user.id
            );
            if (!isAssigned)
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const signatures = await ticketSignatureService.getSignatures(ticketId);
        return NextResponse.json({ signatures });
    } catch (err) {
        return handleError(err);
    }
}

export async function saveTicketSignatureController(req: NextRequest, ticketId: string) {
    try {
        const { session, error } = await requireAuth();
        if (error) return error;
        await initializeDatabase();

        // Employee solo puede firmar tickets asignados a él
        if (session!.user.role === UserRole.EMPLOYEE) {
            const ticket = await ticketService.getTicketById(ticketId);
            const isAssigned = ticket.assignments?.some(
                (a) => a.technicianId === session!.user.id
            );
            if (!isAssigned)
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await req.json();

        // Si el employee envía signerType 'tech', forzamos su propio technicianId
        if (
            session!.user.role === UserRole.EMPLOYEE &&
            body.signerType === SignerType.TECH
        ) {
            body.technicianId = session!.user.id;
        }

        const signature = await ticketSignatureService.saveSignature(ticketId, body);
        return NextResponse.json(signature, { status: 201 });
    } catch (err) {
        return handleError(err);
    }
}