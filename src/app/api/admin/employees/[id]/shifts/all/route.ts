import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { shiftSummaryService } from "@/service/ShiftSummaryService";
import { AppError, ForbiddenError, UnauthorizedError } from "@/lib/AppError";
import { UserRole } from "@/entity/User";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
    try {
        await initializeDatabase();

        const session = await getServerSession(authOptions);
        if (!session?.user) throw new UnauthorizedError();
        if (session.user.role !== UserRole.ADMIN) throw new ForbiddenError();

        const { id } = await context.params;
        const { searchParams } = request.nextUrl;

        const from = searchParams.get("from") ?? "";
        const to = searchParams.get("to") ?? "";

        const shifts = await shiftSummaryService.getShiftsForSummary(id, from, to);
        return NextResponse.json({ shifts }, { status: 200 });
    } catch (err) {
        if (err instanceof AppError)
            return NextResponse.json(err.toResponse(), { status: err.statusCode });
        console.error("[GET /api/admin/employees/:id/shifts/all]", err);
        return NextResponse.json({ error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error" } }, { status: 500 });
    }
}