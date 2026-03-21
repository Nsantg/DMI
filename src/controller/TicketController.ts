import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../lib/auth";
import { initializeDatabase } from "../lib/database";
import { ticketService } from "../service/TicketService";
import { UserRole } from "../entity/Role";
import { AppError } from "../lib/AppError";
import { TicketStatus } from "@/entity/ServiceTicket";
import { employeeTicketProgressService } from "@/service/EmployeeTicketProgressService";
import { inventoryFlowService } from "@/service/InventoryFlowService";

// ─── Auth helpers ─────────────────────────────────────────────────────────────

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (session.user.role !== UserRole.ADMIN)
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { session };
}

/** Admin ve todo; Employee solo ve sus propios tickets */
async function requireAuth() {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  return { session };
}

function handleError(err: unknown): NextResponse {
  if (err instanceof AppError)
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  console.error("[TicketController]", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

// ─── Controllers ──────────────────────────────────────────────────────────────

export async function createTicketController(req: NextRequest) {
  try {
    const { session, error } = await requireAdmin();
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const ticket = await ticketService.createTicket(body, session!.user.id);
    return NextResponse.json(ticket, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function getTicketsController(req: NextRequest) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();

    const { searchParams } = new URL(req.url);
    const isEmployee = session!.user.role === UserRole.EMPLOYEE;

    // Si es employee: forzar technicianId al suyo propio, ignorar el que venga del query
    const technicianId = isEmployee
      ? session!.user.id
      : (searchParams.get("technicianId") ?? undefined);

    const result = await ticketService.getTickets({
      status:        searchParams.get("status")        ?? undefined,
      customerName:  searchParams.get("customerName")  ?? undefined,
      from:          searchParams.get("from")          ?? undefined,
      to:            searchParams.get("to")            ?? undefined,
      page:          searchParams.get("page")          ?? undefined,
      limit:         searchParams.get("limit")         ?? undefined,
      technicianId,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function getTicketByIdController(_req: NextRequest, id: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();
    const ticket = await ticketService.getTicketById(id);

    if (session!.user.role === UserRole.EMPLOYEE) {
      const isAssigned = ticket.assignments?.some(
          (a) => a.technicianId === session!.user.id
      );
      if (!isAssigned)
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(ticket);
  } catch (err) {
    return handleError(err);
  }
}

export async function updateTicketController(req: NextRequest, id: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();

    let ticketForEmployeeValidation: Awaited<ReturnType<typeof ticketService.getTicketById>> | null = null;
    if (session!.user.role === UserRole.EMPLOYEE) {
      const ticket = await ticketService.getTicketById(id);
      ticketForEmployeeValidation = ticket;
      const isAssigned = ticket.assignments?.some(
          (a) => a.technicianId === session!.user.id
      );
      if (!isAssigned)
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      if (ticket.status === TicketStatus.COMPLETED) {
        return NextResponse.json(
          { error: "Employees cannot edit a closed ticket" },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    if (
      session!.user.role === UserRole.EMPLOYEE &&
      ticketForEmployeeValidation?.fireAlarmInspectionEnabled &&
      !ticketForEmployeeValidation.fireAlarmInspection &&
      !body.fireAlarmInspection
    ) {
      return NextResponse.json(
        { error: "Fire Alarm Inspection checklist must be completed by the assigned technician." },
        { status: 400 }
      );
    }
    const ticket = await ticketService.updateTicket(id, body);
    return NextResponse.json(ticket);
  } catch (err) {
    return handleError(err);
  }
}

export async function getTicketProgressForAdminController(_req: NextRequest, id: string) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;
    await initializeDatabase();
    const items = await employeeTicketProgressService.getProgressForAdmin(id);
    return NextResponse.json({ items });
  } catch (err) {
    return handleError(err);
  }
}

export async function getTicketConsumedPartsController(_req: NextRequest, id: string) {
  try {
    const { session, error } = await requireAuth();
    if (error) return error;
    await initializeDatabase();

    if (session!.user.role === UserRole.EMPLOYEE) {
      const ticket = await ticketService.getTicketById(id);
      const isAssigned = ticket.assignments?.some(
        (a) => a.technicianId === session!.user.id
      );
      if (!isAssigned) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const items = await inventoryFlowService.getConsumedPartsByTicket(id);
    return NextResponse.json({ items });
  } catch (err) {
    return handleError(err);
  }
}

export async function assignTechniciansController(req: NextRequest, id: string) {
  try {
    const { session, error } = await requireAdmin();
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const ticket = await ticketService.assignTechnicians(id, body, session!.user.id);
    return NextResponse.json(ticket);
  } catch (err) {
    return handleError(err);
  }
}
