import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../lib/auth";
import { UserRole } from "../entity/User";
import { getUserRepository } from "../repository/UserRepository";
import { assertActiveUser, UserDeletedError, sessionInvalidResponse } from "../lib/assertActiveUser";

const locationSchema = z.object({
    lat: z.number(),
    lng: z.number(),
    accuracy: z.number().optional(),
});

export class WorkShiftController {
    private async getService() {
        const { workShiftService } = await import("../service/WorkShiftService");
        return workShiftService;
    }

    async startShift(request: NextRequest): Promise<NextResponse> {
        try {
            const session = await getServerSession(authOptions);
            if (!session) {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }
            if (session.user.role !== UserRole.EMPLOYEE) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }

            await assertActiveUser(session.user.id);

            const body = await request.json();
            const data = locationSchema.parse(body);

            const operator = await getUserRepository().findOne({
                where: { id: session.user.id },
            });
            if (!operator) {
                return NextResponse.json({ error: "User not found" }, { status: 404 });
            }

            const service = await this.getService();
            const shift = await service.startShift(operator, data);

            return NextResponse.json(shift, { status: 201 });
        } catch (error: unknown) {
            if (error instanceof UserDeletedError) {
                return sessionInvalidResponse();
            }
            if (error instanceof z.ZodError) {
                return NextResponse.json(
                    { error: "Validation error", details: error.errors },
                    { status: 400 }
                );
            }
            if (error instanceof Error && error.message === "SHIFT_ALREADY_OPEN") {
                return NextResponse.json(
                    { error: "You already have an open shift" },
                    { status: 409 }
                );
            }
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }

    async endShift(request: NextRequest): Promise<NextResponse> {
        try {
            const session = await getServerSession(authOptions);
            if (!session) {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }
            if (session.user.role !== UserRole.EMPLOYEE) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }

            await assertActiveUser(session.user.id);

            const body = await request.json();
            const data = locationSchema.parse(body);

            const service = await this.getService();
            const shift = await service.endShift(session.user.id, data);

            return NextResponse.json(shift);
        } catch (error: unknown) {
            if (error instanceof UserDeletedError) {
                return sessionInvalidResponse();
            }
            if (error instanceof z.ZodError) {
                return NextResponse.json(
                    { error: "Validation error", details: error.errors },
                    { status: 400 }
                );
            }
            if (error instanceof Error && error.message === "NO_OPEN_SHIFT") {
                return NextResponse.json(
                    { error: "No active shift found" },
                    { status: 409 }
                );
            }
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }

    async currentShift(request: NextRequest): Promise<NextResponse> {
        try {
            const session = await getServerSession(authOptions);
            if (!session) {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }
            if (session.user.role !== UserRole.EMPLOYEE) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }

            await assertActiveUser(session.user.id);

            const service = await this.getService();
            const shift = await service.findOpenShift(session.user.id);

            return NextResponse.json({ shift: shift ?? null });
        } catch (error: unknown) {
            if (error instanceof UserDeletedError) {
                return sessionInvalidResponse();
            }
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }

    async getAllShifts(request: NextRequest): Promise<NextResponse> {
        try {
            const session = await getServerSession(authOptions);
            if (!session) {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }
            if (session.user.role !== UserRole.ADMIN) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }

            await assertActiveUser(session.user.id);

            const service = await this.getService();
            const shifts = await service.getAllShifts();
            return NextResponse.json(shifts);
        } catch (error: unknown) {
            if (error instanceof UserDeletedError) {
                return sessionInvalidResponse();
            }
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }
}

export const workShiftController = new WorkShiftController();