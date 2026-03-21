import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { employeeShiftsService } from "@/service/EmployeeShiftsService";
import { AppError, ForbiddenError, UnauthorizedError } from "@/lib/AppError";
import { UserRole } from "@/entity/User";

// Next.js 15+: params es Promise
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await initializeDatabase();

    const session = await getServerSession(authOptions);
    if (!session?.user) throw new UnauthorizedError();

    if (session.user.role !== UserRole.ADMIN) {
      throw new ForbiddenError();
    }

    // Next.js 15: await obligatorio
    const { id } = await context.params;

    const { searchParams } = request.nextUrl;

    const result = await employeeShiftsService.getEmployeeShifts(id, {
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json(err.toResponse(), { status: err.statusCode });
    }
    console.error("[GET /api/admin/employees/:id/shifts]", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error" } },
      { status: 500 }
    );
  }
}