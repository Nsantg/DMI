import { ShiftSummaryRepository, FindAllShiftsOptions } from "@/repository/ShiftSummaryRepository";
import { EmployeeShiftsRepository } from "@/repository/EmployeeShiftsRepository";
import { ShiftSummaryEntry } from "@/entity/ShiftSummaryReport";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/AppError";
import { UserRole } from "@/entity/Role";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export interface ShiftForSummaryDTO {
    shiftId: string;
    startedAt: string;
    endedAt: string;
    originalDurationSeconds: number;
}

export interface SaveReportDTO {
    employeeId: string;
    createdById: string;
    fromDate: string;
    toDate: string;
    entries: { shiftId: string; adjustedDurationSeconds: number }[];
    hourlyRate: number;
}

export class ShiftSummaryService {
    private readonly summaryRepo = new ShiftSummaryRepository();
    private readonly empRepo = new EmployeeShiftsRepository();

    async getShiftsForSummary(
        rawId: string,
        rawFrom: string,
        rawTo: string
    ): Promise<ShiftForSummaryDTO[]> {
        this.validateId(rawId);
        this.validateDate(rawFrom, "from");
        this.validateDate(rawTo, "to");

        const from = new Date(`${rawFrom}T00:00:00.000Z`);
        const to = new Date(`${rawTo}T23:59:59.999Z`);
        if (from >= to) throw new BadRequestError("`from` must be before `to`");

        await this.assertEmployee(rawId);

        const shifts = await this.summaryRepo.findAllShiftsInRange({ employeeId: rawId, from, to });

        return shifts.map((ws) => {
            const originalDurationSeconds = Math.floor(
                (new Date(ws.endedAt!).getTime() - new Date(ws.startedAt).getTime()) / 1000
            );
            return {
                shiftId: ws.id,
                startedAt: ws.startedAt.toISOString(),
                endedAt: ws.endedAt!.toISOString(),
                originalDurationSeconds,
            };
        });
    }

    async saveReport(dto: SaveReportDTO) {
        this.validateId(dto.employeeId);
        this.validateDate(dto.fromDate, "fromDate");
        this.validateDate(dto.toDate, "toDate");

        if (dto.hourlyRate <= 0) throw new BadRequestError("hourlyRate must be positive");
        if (!dto.entries.length) throw new BadRequestError("entries cannot be empty");

        await this.assertEmployee(dto.employeeId);

        const from = new Date(`${dto.fromDate}T00:00:00.000Z`);
        const to = new Date(`${dto.toDate}T23:59:59.999Z`);
        const shifts = await this.summaryRepo.findAllShiftsInRange({
            employeeId: dto.employeeId,
            from,
            to,
        });

        const shiftMap = new Map(
            shifts.map((s) => [
                s.id,
                {
                    startedAt: s.startedAt.toISOString(),
                    endedAt: s.endedAt!.toISOString(),
                    originalDurationSeconds: Math.floor(
                        (new Date(s.endedAt!).getTime() - new Date(s.startedAt).getTime()) / 1000
                    ),
                },
            ])
        );

        const entries: ShiftSummaryEntry[] = dto.entries.map((e) => {
            const base = shiftMap.get(e.shiftId);
            if (!base) throw new BadRequestError(`Shift ${e.shiftId} not found in range`);
            if (e.adjustedDurationSeconds < 0)
                throw new BadRequestError("adjustedDurationSeconds cannot be negative");
            return {
                shiftId: e.shiftId,
                startedAt: base.startedAt,
                endedAt: base.endedAt,
                originalDurationSeconds: base.originalDurationSeconds,
                adjustedDurationSeconds: e.adjustedDurationSeconds,
            };
        });

        const totalAdjustedSeconds = entries.reduce((acc, e) => acc + e.adjustedDurationSeconds, 0);
        const totalHours = totalAdjustedSeconds / 3600;
        const totalPayment = totalHours * dto.hourlyRate;

        return this.summaryRepo.saveReport({
            employeeId: dto.employeeId,
            createdById: dto.createdById,
            fromDate: dto.fromDate,
            toDate: dto.toDate,
            entries,
            totalAdjustedSeconds,
            hourlyRate: dto.hourlyRate,
            totalPayment,
        });
    }

    async getReports(rawId: string) {
        this.validateId(rawId);
        await this.assertEmployee(rawId);
        const reports = await this.summaryRepo.findReportsByEmployee(rawId);
        return reports.map((r) => ({
            id: r.id,
            fromDate: r.fromDate,
            toDate: r.toDate,
            totalAdjustedSeconds: r.totalAdjustedSeconds,
            hourlyRate: r.hourlyRate,
            totalPayment: r.totalPayment,
            entriesCount: r.entries.length,
            createdAt: r.createdAt,
            createdBy: r.createdBy?.email ?? "—",
        }));
    }

    private validateId(id: string) {
        if (!ID_REGEX.test(id)) throw new BadRequestError("Invalid id");
    }

    private validateDate(d: string, field: string) {
        if (!DATE_REGEX.test(d)) throw new BadRequestError(`\`${field}\` must be YYYY-MM-DD`);
    }

    private async assertEmployee(id: string) {
        const emp = await this.empRepo.findEmployeeById(id);
        if (!emp || emp.deleted) throw new NotFoundError("Employee");
        if (emp.role !== UserRole.EMPLOYEE)
            throw new ForbiddenError("Target user is not an employee");
    }
}

export const shiftSummaryService = new ShiftSummaryService();