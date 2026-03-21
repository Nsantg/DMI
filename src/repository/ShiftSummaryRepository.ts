import { AppDataSource } from "@/lib/database";
import { WorkShift } from "@/entity/WorkShift";
import { ShiftSummaryReport, ShiftSummaryEntry } from "@/entity/ShiftSummaryReport";
import { User } from "@/entity/User";

export interface FindAllShiftsOptions {
    employeeId: string;
    from: Date;
    to: Date;
}

export class ShiftSummaryRepository {
    async findAllShiftsInRange(options: FindAllShiftsOptions): Promise<WorkShift[]> {
        const { employeeId, from, to } = options;

        return AppDataSource.getRepository(WorkShift)
            .createQueryBuilder("ws")
            .where("ws.operator.id = :employeeId", { employeeId })
            .andWhere("ws.startedAt >= :from", { from })
            .andWhere("ws.startedAt <= :to", { to })
            .andWhere("ws.endedAt IS NOT NULL")
            .orderBy("ws.startedAt", "ASC")
            .getMany();
    }

    async saveReport(data: {
        employeeId: string;
        createdById: string;
        fromDate: string;
        toDate: string;
        entries: ShiftSummaryEntry[];
        totalAdjustedSeconds: number;
        hourlyRate: number;
        totalPayment: number;
    }): Promise<ShiftSummaryReport> {
        const repo = AppDataSource.getRepository(ShiftSummaryReport);
        const report = repo.create({
            employee: { id: data.employeeId } as User,
            createdBy: { id: data.createdById } as User,
            fromDate: data.fromDate,
            toDate: data.toDate,
            entries: data.entries,
            totalAdjustedSeconds: data.totalAdjustedSeconds,
            hourlyRate: data.hourlyRate,
            totalPayment: data.totalPayment,
        });
        return repo.save(report);
    }

    async findReportsByEmployee(employeeId: string): Promise<ShiftSummaryReport[]> {
        return AppDataSource.getRepository(ShiftSummaryReport).find({
            where: { employee: { id: employeeId } },
            relations: ["createdBy"],
            order: { createdAt: "DESC" },
        });
    }
}