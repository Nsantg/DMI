import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../lib/auth";
import { initializeDatabase } from "../lib/database";
import { inventoryPartService } from "../service/InventoryPartService";
import { UserRole } from "../entity/Role";
import { AppError } from "../lib/AppError";
import { PartState, PartType } from "../entity/InventoryPart";

// ─── Auth helper ──────────────────────────────────────────────────────────────

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (session.user.role !== UserRole.ADMIN)
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { session };
}

// ─── Error handler ────────────────────────────────────────────────────────────

function handleError(err: unknown): NextResponse {
  if (err instanceof AppError)
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

// ─── Controllers ──────────────────────────────────────────────────────────────

/** GET /api/admin/inventory/parts */
export async function listInventoryPartsController(req: NextRequest) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const { searchParams } = new URL(req.url);

    // page / limit
    const pageRaw  = searchParams.get("page");
    const limitRaw = searchParams.get("limit");
    const page     = pageRaw  ? Math.max(1, parseInt(pageRaw,  10)) : 1;
    const limit    = limitRaw ? Math.min(50, Math.max(1, parseInt(limitRaw, 10))) : 20;

    // isActive
    const isActiveRaw = searchParams.get("isActive");
    const isActive =
      isActiveRaw === null
        ? true
        : isActiveRaw === "false"
        ? false
        : true;

    // type / state
    const typeRaw  = searchParams.get("type")  ?? undefined;
    const stateRaw = searchParams.get("state") ?? undefined;

    if (typeRaw && !Object.values(PartType).includes(typeRaw as PartType)) {
      return NextResponse.json({ error: `Invalid type: ${typeRaw}` }, { status: 400 });
    }
    if (stateRaw && !Object.values(PartState).includes(stateRaw as PartState)) {
      return NextResponse.json({ error: `Invalid state: ${stateRaw}` }, { status: 400 });
    }

    const result = await inventoryPartService.findAll({
      q:        searchParams.get("q")    ?? undefined,
      type:     typeRaw  as PartType  | undefined,
      state:    stateRaw as PartState | undefined,
      isActive,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}

/** POST /api/admin/inventory/parts */
export async function createInventoryPartController(req: NextRequest) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const body = await req.json();
    const part = await inventoryPartService.create(body);
    return NextResponse.json(part, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/** GET /api/admin/inventory/parts/:id */
export async function getInventoryPartByIdController(
  _req: NextRequest,
  id: string
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const part = await inventoryPartService.findById(id);
    return NextResponse.json(part);
  } catch (err) {
    return handleError(err);
  }
}

/** PATCH /api/admin/inventory/parts/:id */
export async function updateInventoryPartController(
  req: NextRequest,
  id: string
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const body = await req.json();
    const part = await inventoryPartService.update(id, body);
    return NextResponse.json(part);
  } catch (err) {
    return handleError(err);
  }
}

/** POST /api/admin/inventory/parts/:id/adjust */
export async function adjustInventoryPartQuantityController(
  req: NextRequest,
  id: string
) {
  try {
    const { session, error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const body = await req.json();

    if (body.delta === undefined || body.delta === null) {
      return NextResponse.json({ error: "delta is required" }, { status: 400 });
    }
    if (typeof body.delta !== "number" || !Number.isInteger(body.delta)) {
      return NextResponse.json(
        { error: "delta must be an integer" },
        { status: 400 }
      );
    }

    const result = await inventoryPartService.adjustQuantity(
      id,
      body.delta,
      body.reason,
      session!.user.id
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}

/** DELETE /api/admin/inventory/parts/:id */
export async function softDeleteInventoryPartController(
  _req: NextRequest,
  id: string
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    await inventoryPartService.softDelete(id);
    return NextResponse.json({ message: `Part ${id} has been deactivated` });
  } catch (err) {
    return handleError(err);
  }
}

/** PATCH /api/admin/inventory/parts/:id/restore */
export async function restoreInventoryPartController(
  _req: NextRequest,
  id: string
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await initializeDatabase();

    const part = await inventoryPartService.restore(id);
    return NextResponse.json(part);
  } catch (err) {
    return handleError(err);
  }
}
