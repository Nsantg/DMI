import { getWorkShiftRepository } from "../repository/WorkShiftRepository";
import { WorkShift, WorkShiftStatus } from "../entity/WorkShift";
import { User } from "../entity/User";

export interface StartShiftDTO {
    lat: number;
    lng: number;
    accuracy?: number;
}

export interface EndShiftDTO {
    lat: number;
    lng: number;
    accuracy?: number;
}

export class WorkShiftService {
    async findOpenShift(operatorId: string): Promise<WorkShift | null> {
        return getWorkShiftRepository().findOne({
            where: {
                operator: { id: operatorId },
                status: WorkShiftStatus.OPEN,
            },
            relations: ["operator"],
        });
    }

    async startShift(operator: User, data: StartShiftDTO): Promise<WorkShift> {
        const existing = await this.findOpenShift(operator.id);
        if (existing) {
            throw new Error("SHIFT_ALREADY_OPEN");
        }

        const now = new Date();
        const shift = new WorkShift();
        shift.operator = operator;
        shift.startedAt = now;
        shift.shiftDate = now.toISOString().split("T")[0];
        shift.startLat = data.lat;
        shift.startLng = data.lng;
        shift.startAccuracyM = data.accuracy ?? null;
        shift.status = WorkShiftStatus.OPEN;

        return getWorkShiftRepository().save(shift);
    }

    async endShift(operatorId: string, data: EndShiftDTO): Promise<WorkShift> {
        const shift = await this.findOpenShift(operatorId);
        if (!shift) {
            throw new Error("NO_OPEN_SHIFT");
        }

        shift.endedAt = new Date();
        shift.endLat = data.lat;
        shift.endLng = data.lng;
        shift.endAccuracyM = data.accuracy ?? null;
        shift.status = WorkShiftStatus.CLOSED;

        return getWorkShiftRepository().save(shift);
    }

    async getAllShifts(): Promise<WorkShift[]> {
        return getWorkShiftRepository().find({
            relations: ["operator"],
            order: { startedAt: "DESC" },
        });
    }
}

export const workShiftService = new WorkShiftService();