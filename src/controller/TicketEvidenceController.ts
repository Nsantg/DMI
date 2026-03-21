import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { UserRole } from "@/entity/Role";
import { initializeDatabase } from "@/lib/database";
import { AppError } from "@/lib/AppError";
import { ticketEvidenceService } from "@/service/TicketEvidenceService";
import { assertActiveUser, sessionInvalidResponse, UserDeletedError } from "@/lib/assertActiveUser";

async function requireAuth() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  await assertActiveUser(session.user.id);
  return { session };
}

function handleError(error: unknown) {
  if (error instanceof UserDeletedError) return sessionInvalidResponse();
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  if (error instanceof Error && error.message.startsWith("Missing required environment variable:")) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  console.error("[TicketEvidenceController]", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function createEvidencePresignController(req: NextRequest, ticketId: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const data = await ticketEvidenceService.createUploadPresign(
      ticketId,
      session!.user.id,
      session!.user.role as UserRole,
      body
    );
    return NextResponse.json(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function registerTicketEvidenceController(req: NextRequest, ticketId: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const evidence = await ticketEvidenceService.registerEvidence(
      ticketId,
      session!.user.id,
      session!.user.role as UserRole,
      body
    );
    return NextResponse.json(evidence, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function listTicketEvidencesController(_req: NextRequest, ticketId: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();
    const items = await ticketEvidenceService.listByTicket(
      ticketId,
      session!.user.id,
      session!.user.role as UserRole
    );
    return NextResponse.json({ items });
  } catch (error) {
    return handleError(error);
  }
}
