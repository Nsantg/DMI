import { EmployeeShiftsRepository, EmployeeShiftsRow } from "@/repository/EmployeeShiftsRepository";
import { UserRole } from "@/entity/Role";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/AppError";

// ─── DTOs ──────────────────────────────────────────────────────────────────────

export interface LocationDTO {
  lat: number;
  lng: number;
  accuracyM: number | null;
}

export interface ShiftDTO {
  id: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  inProgress: boolean;
  status: string;
  startLocation: LocationDTO;
  endLocation: LocationDTO | null;
}

export interface ShiftDayDTO {
  date: string;
  shifts: ShiftDTO[];
}

export interface EmployeeSummaryDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}

export interface PaginationDTO {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetEmployeeShiftsResponseDTO {
  employee: EmployeeSummaryDTO;
  days: ShiftDayDTO[];
  pagination: PaginationDTO;
}

// ─── Validation constants ──────────────────────────────────────────────────────

const MAX_LIMIT = 10;
const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

// ─── Service ───────────────────────────────────────────────────────────────────

export class EmployeeShiftsService {
  private readonly repo: EmployeeShiftsRepository;

  constructor() {
    this.repo = new EmployeeShiftsRepository();
  }

  async getEmployeeShifts(
    rawId: string,
    rawQuery: { from?: string; to?: string; page?: string; limit?: string }
  ): Promise<GetEmployeeShiftsResponseDTO> {
    // ── Sanitize ID ──────────────────────────────────────────────────────────
    if (!ID_REGEX.test(rawId)) {
      throw new BadRequestError("Invalid employee id");
    }

    // ── Parse & validate query params ────────────────────────────────────────
    const page = rawQuery.page ? parseInt(rawQuery.page, 10) : DEFAULT_PAGE;
    const limit = rawQuery.limit
      ? Math.min(parseInt(rawQuery.limit, 10), MAX_LIMIT)
      : DEFAULT_LIMIT;

    if (!Number.isInteger(page) || page < 1)
      throw new BadRequestError("`page` must be a positive integer");
    if (!Number.isInteger(limit) || limit < 1)
      throw new BadRequestError("`limit` must be a positive integer");

    if (rawQuery.from && !DATE_REGEX.test(rawQuery.from))
      throw new BadRequestError("`from` must be YYYY-MM-DD");
    if (rawQuery.to && !DATE_REGEX.test(rawQuery.to))
      throw new BadRequestError("`to` must be YYYY-MM-DD");

    const from = rawQuery.from
      ? new Date(`${rawQuery.from}T00:00:00.000Z`)
      : undefined;
    const to = rawQuery.to
      ? new Date(`${rawQuery.to}T23:59:59.999Z`)
      : undefined;

    if (from && to && from >= to)
      throw new BadRequestError("`from` must be before `to`");

    // ── Fetch employee ───────────────────────────────────────────────────────
    const employee = await this.repo.findEmployeeById(rawId);

    if (!employee || employee.deleted) throw new NotFoundError("Employee");
    if (employee.role !== UserRole.EMPLOYEE)
      throw new ForbiddenError("Target user is not an employee");

    // ── Fetch shifts ─────────────────────────────────────────────────────────
    const { rows, total } = await this.repo.findShiftsByEmployee({
      employeeId: rawId,
      from,
      to,
      page,
      limit,
    });

    return {
      employee: {
        id: employee.id,
        name: `${employee.name} ${employee.lastName}`.trim(),
        email: employee.email,
        phone: employee.cellphone,
      },
      days: this.groupByDay(rows),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  private groupByDay(rows: EmployeeShiftsRow[]): ShiftDayDTO[] {
    const map = new Map<string, ShiftDTO[]>();

    for (const row of rows) {
      const dto = this.toShiftDTO(row);
      const existing = map.get(row.shiftDate);
      if (existing) {
        existing.push(dto);
      } else {
        map.set(row.shiftDate, [dto]);
      }
    }

    return Array.from(map.entries()).map(([date, shifts]) => ({ date, shifts }));
  }

  private toShiftDTO(row: EmployeeShiftsRow): ShiftDTO {
    const inProgress = row.endedAt === null;

    const durationSeconds =
      !inProgress && row.endedAt
        ? Math.floor(
            (new Date(row.endedAt).getTime() - new Date(row.startedAt).getTime()) /
              1000
          )
        : null;

    return {
      id: row.id,
      startedAt: new Date(row.startedAt).toISOString(),
      endedAt: row.endedAt ? new Date(row.endedAt).toISOString() : null,
      durationSeconds,
      inProgress,
      status: row.status,
      startLocation: {
        lat: row.startLat,
        lng: row.startLng,
        accuracyM: row.startAccuracyM,
      },
      endLocation:
        row.endLat !== null && row.endLng !== null
          ? { lat: row.endLat, lng: row.endLng, accuracyM: row.endAccuracyM }
          : null,
    };
  }
}

export const employeeShiftsService = new EmployeeShiftsService();