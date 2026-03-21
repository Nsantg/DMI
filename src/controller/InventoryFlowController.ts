import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { UserRole } from "@/entity/Role";
import { AppError } from "@/lib/AppError";
import { inventoryFlowService } from "@/service/InventoryFlowService";
import { assertActiveUser, sessionInvalidResponse, UserDeletedError } from "@/lib/assertActiveUser";

async function requireRole(role: UserRole) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== role) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  await assertActiveUser(session.user.id);
  return { session };
}

function handleError(error: unknown) {
  if (error instanceof UserDeletedError) return sessionInvalidResponse();
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  console.error("[InventoryFlowController]", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function assignPartToTechnicianController(req: NextRequest) {
  try {
    const { session, error } = await requireRole(UserRole.ADMIN);
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const result = await inventoryFlowService.assignPartToTechnician(body, session!.user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function getTechnicianStockByIdController(_req: NextRequest, technicianId: string) {
  try {
    const { error } = await requireRole(UserRole.ADMIN);
    if (error) return error;
    await initializeDatabase();
    const items = await inventoryFlowService.getTechnicianStock(technicianId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleError(error);
  }
}

export async function listInventoryMovementsController(req: NextRequest) {
  try {
    const { error } = await requireRole(UserRole.ADMIN);
    if (error) return error;
    await initializeDatabase();
    const { searchParams } = new URL(req.url);
    const technicianId = searchParams.get("technicianId") ?? undefined;
    const partId = searchParams.get("partId") ?? undefined;
    const limit = searchParams.get("limit");
    const items = await inventoryFlowService.getMovements({
      technicianId,
      partId,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
    return NextResponse.json({ items });
  } catch (error) {
    return handleError(error);
  }
}

export async function getMyStockController() {
  try {
    const { session, error } = await requireRole(UserRole.EMPLOYEE);
    if (error) return error;
    await initializeDatabase();
    const items = await inventoryFlowService.getTechnicianStock(session!.user.id);
    return NextResponse.json({ items });
  } catch (error) {
    return handleError(error);
  }
}

export async function consumePartOnTicketController(req: NextRequest) {
  try {
    const { session, error } = await requireRole(UserRole.EMPLOYEE);
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const result = await inventoryFlowService.consumePartOnTicket(body, session!.user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function returnPartToHqController(req: NextRequest) {
  try {
    const { session, error } = await requireRole(UserRole.EMPLOYEE);
    if (error) return error;
    await initializeDatabase();
    const body = await req.json();
    const result = await inventoryFlowService.returnPartToHq(body, session!.user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function listMyMovementsController(req: NextRequest) {
  try {
    const { session, error } = await requireRole(UserRole.EMPLOYEE);
    if (error) return error;
    await initializeDatabase();
    const { searchParams } = new URL(req.url);
    const partId = searchParams.get("partId") ?? undefined;
    const limit = searchParams.get("limit");
    const items = await inventoryFlowService.getMovements({
      technicianId: session!.user.id,
      partId,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
    return NextResponse.json({ items });
  } catch (error) {
    return handleError(error);
  }
}
