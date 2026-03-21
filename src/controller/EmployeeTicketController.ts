import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { UserRole } from "@/entity/Role";
import { AppError } from "@/lib/AppError";
import { assertActiveUser, sessionInvalidResponse, UserDeletedError } from "@/lib/assertActiveUser";
import { TicketEventType } from "@/entity/TicketEvent";
import { employeeTicketProgressService } from "@/service/EmployeeTicketProgressService";

const eventSchema = z.object({
  eventType: z.nativeEnum(TicketEventType),
  lat: z.number(),
  lng: z.number(),
  accuracy: z.number().nullable().optional(),
});

async function requireEmployee() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== UserRole.EMPLOYEE) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  await assertActiveUser(session.user.id);
  return { session };
}

function handleError(error: unknown): NextResponse {
  if (error instanceof UserDeletedError) return sessionInvalidResponse();
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: "Validation error", details: error.errors },
      { status: 400 }
    );
  }
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  console.error("[EmployeeTicketController]", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function getEmployeeTicketsController() {
  try {
    const { session, error } = await requireEmployee();
    if (error) return error;

    const tickets = await employeeTicketProgressService.getAssignedTickets(session!.user.id);
    return NextResponse.json({ items: tickets });
  } catch (error) {
    return handleError(error);
  }
}

export async function getEmployeeTicketByIdController(_req: NextRequest, ticketId: string) {
  try {
    const { session, error } = await requireEmployee();
    if (error) return error;

    const detail = await employeeTicketProgressService.getAssignedTicketDetail(
      session!.user.id,
      ticketId
    );
    return NextResponse.json(detail);
  } catch (error) {
    return handleError(error);
  }
}

export async function createEmployeeTicketEventController(req: NextRequest, ticketId: string) {
  try {
    const { session, error } = await requireEmployee();
    if (error) return error;

    const body = await req.json();
    const data = eventSchema.parse(body);
    const result = await employeeTicketProgressService.recordEvent(session!.user.id, ticketId, data.eventType, {
      lat: data.lat,
      lng: data.lng,
      accuracy: data.accuracy ?? null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
