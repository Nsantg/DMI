import { AppDataSource } from "@/lib/database";
import { User } from "@/entity/User";
import { WorkShift } from "@/entity/WorkShift";
import { UserRole } from "@/entity/Role";

export interface EmployeeShiftsRow {
  id: string;
  shiftDate: string;
  startedAt: Date;
  endedAt: Date | null;
  startLat: number;
  startLng: number;
  startAccuracyM: number | null;
  endLat: number | null;
  endLng: number | null;
  endAccuracyM: number | null;
  status: string;
}

export interface EmployeeRecord {
  id: string;
  email: string;
  role: string;
  deleted: boolean;
  name: string;
  lastName: string;
  cellphone: string | null;
}

export interface FindShiftsOptions {
  employeeId: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

export interface FindShiftsResult {
  rows: EmployeeShiftsRow[];
  total: number;
}

export class EmployeeShiftsRepository {
  async findEmployeeById(id: string): Promise<EmployeeRecord | null> {
    const user = await AppDataSource.getRepository(User).findOne({
      where: { id },
      relations: ["userInfo"],
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      deleted: user.deleted,
      name: user.userInfo?.name ?? "",
      lastName: user.userInfo?.lastName ?? "",
      cellphone: user.userInfo?.cellphone ?? null,
    };
  }

  async findShiftsByEmployee(options: FindShiftsOptions): Promise<FindShiftsResult> {
    const { employeeId, from, to, page, limit } = options;
    const offset = (page - 1) * limit;

    const qb = AppDataSource.getRepository(WorkShift)
      .createQueryBuilder("ws")
      .where("ws.operator.id = :employeeId", { employeeId })
      .orderBy("ws.startedAt", "DESC")
      .skip(offset)
      .take(limit);

    if (from) {
      qb.andWhere("ws.startedAt >= :from", { from });
    }
    if (to) {
      qb.andWhere("ws.startedAt <= :to", { to });
    }

    const [shifts, total] = await qb.getManyAndCount();

    const rows: EmployeeShiftsRow[] = shifts.map((ws) => ({
      id: ws.id,
      shiftDate: ws.shiftDate,
      startedAt: ws.startedAt,
      endedAt: ws.endedAt,
      startLat: ws.startLat,
      startLng: ws.startLng,
      startAccuracyM: ws.startAccuracyM,
      endLat: ws.endLat,
      endLng: ws.endLng,
      endAccuracyM: ws.endAccuracyM,
      status: ws.status,
    }));

    return { rows, total };
  }
}