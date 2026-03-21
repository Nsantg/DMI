import { AppDataSource } from "@/lib/database";
import { ServiceTicket, TicketStatus } from "@/entity/ServiceTicket";
import { TicketAssignment } from "@/entity/TicketAssignment";
import { TicketEvent, TicketEventType } from "@/entity/TicketEvent";
import { TicketProgress } from "@/entity/TicketProgress";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/AppError";

export interface EventLocationDTO {
  lat: number;
  lng: number;
  accuracy?: number | null;
}

export interface EmployeeTicketBasicDTO {
  id: string;
  customerName: string;
  scheduledAt: Date;
  status: TicketStatus;
}

export interface EmployeeTicketProgressDTO {
  leftToJobAt: Date | null;
  leftToJobLat: number | null;
  leftToJobLng: number | null;
  leftToJobAccuracyM: number | null;
  arrivedAtSiteAt: Date | null;
  arrivedAtSiteLat: number | null;
  arrivedAtSiteLng: number | null;
  arrivedAtSiteAccuracyM: number | null;
  jobStartedAt: Date | null;
  jobStartedLat: number | null;
  jobStartedLng: number | null;
  jobStartedAccuracyM: number | null;
  jobCompletedAt: Date | null;
  jobCompletedLat: number | null;
  jobCompletedLng: number | null;
  jobCompletedAccuracyM: number | null;
  travelDurationSeconds: number | null;
  workDurationSeconds: number | null;
}

export interface AdminTicketProgressItemDTO {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  progress: EmployeeTicketProgressDTO;
  events: {
    eventType: TicketEventType;
    eventAt: Date;
    lat: number;
    lng: number;
    accuracyM: number | null;
  }[];
}

export type NextAllowedEvent = TicketEventType | null;

export class EmployeeTicketProgressService {
  private getRawString(
    row: Record<string, unknown>,
    camelKey: string,
    fallbackSnakeOrLowerKey?: string
  ): string | null {
    const direct = row[camelKey];
    if (typeof direct === "string") return direct;
    if (fallbackSnakeOrLowerKey) {
      const fallback = row[fallbackSnakeOrLowerKey];
      if (typeof fallback === "string") return fallback;
    }
    return null;
  }

  private normalizeId(value: unknown): string {
    if (typeof value !== "string") return "";
    return value.trim().toLowerCase();
  }

  private async ensureAssigned(employeeId: string, ticketId: string): Promise<void> {
    const exists = await AppDataSource.getRepository(TicketAssignment).exist({
      where: { ticketId, technicianId: employeeId },
    });
    if (!exists) throw new ForbiddenError("Ticket is not assigned to this employee");
  }

  private computeNextAllowedEvent(progress: TicketProgress | null): NextAllowedEvent {
    if (!progress?.leftToJobAt) return TicketEventType.LEFT_TO_JOB;
    if (!progress.arrivedAtSiteAt) return TicketEventType.ARRIVED_AT_SITE;
    if (!progress.jobStartedAt) return TicketEventType.JOB_STARTED;
    if (!progress.jobCompletedAt) return TicketEventType.JOB_COMPLETED;
    return null;
  }

  private toProgressDTO(progress: TicketProgress | null): EmployeeTicketProgressDTO {
    return {
      leftToJobAt: progress?.leftToJobAt ?? null,
      leftToJobLat: progress?.leftToJobLat ?? null,
      leftToJobLng: progress?.leftToJobLng ?? null,
      leftToJobAccuracyM: progress?.leftToJobAccuracyM ?? null,
      arrivedAtSiteAt: progress?.arrivedAtSiteAt ?? null,
      arrivedAtSiteLat: progress?.arrivedAtSiteLat ?? null,
      arrivedAtSiteLng: progress?.arrivedAtSiteLng ?? null,
      arrivedAtSiteAccuracyM: progress?.arrivedAtSiteAccuracyM ?? null,
      jobStartedAt: progress?.jobStartedAt ?? null,
      jobStartedLat: progress?.jobStartedLat ?? null,
      jobStartedLng: progress?.jobStartedLng ?? null,
      jobStartedAccuracyM: progress?.jobStartedAccuracyM ?? null,
      jobCompletedAt: progress?.jobCompletedAt ?? null,
      jobCompletedLat: progress?.jobCompletedLat ?? null,
      jobCompletedLng: progress?.jobCompletedLng ?? null,
      jobCompletedAccuracyM: progress?.jobCompletedAccuracyM ?? null,
      travelDurationSeconds: progress?.travelDurationSeconds ?? null,
      workDurationSeconds: progress?.workDurationSeconds ?? null,
    };
  }

  async getAssignedTickets(employeeId: string): Promise<EmployeeTicketBasicDTO[]> {
    const tickets = await AppDataSource.getRepository(ServiceTicket)
      .createQueryBuilder("ticket")
      .innerJoin(
        TicketAssignment,
        "assignment",
        "assignment.ticketId = ticket.id AND assignment.technicianId = :employeeId",
        { employeeId }
      )
      .select(["ticket.id", "ticket.customerName", "ticket.scheduledAt", "ticket.status"])
      .distinct(true)
      .orderBy("ticket.scheduledAt", "ASC")
      .getMany();

    return tickets.map((t) => ({
      id: t.id,
      customerName: t.customerName,
      scheduledAt: t.scheduledAt,
      status: t.status,
    }));
  }

  async getAssignedTicketDetail(employeeId: string, ticketId: string): Promise<{
    ticket: EmployeeTicketBasicDTO;
    progress: EmployeeTicketProgressDTO;
    nextAllowedEvent: NextAllowedEvent;
  }> {
    await this.ensureAssigned(employeeId, ticketId);

    const ticket = await AppDataSource.getRepository(ServiceTicket).findOne({
      where: { id: ticketId },
      select: ["id", "customerName", "scheduledAt", "status"],
    });
    if (!ticket) throw new NotFoundError(`Ticket ${ticketId}`);

    const progress = await AppDataSource.getRepository(TicketProgress).findOneBy({
      ticketId,
      employeeId,
    });

    return {
      ticket,
      progress: this.toProgressDTO(progress),
      nextAllowedEvent: this.computeNextAllowedEvent(progress),
    };
  }

  async getProgressForAdmin(ticketId: string): Promise<AdminTicketProgressItemDTO[]> {
    const ticket = await AppDataSource.getRepository(ServiceTicket).findOneBy({ id: ticketId });
    if (!ticket) throw new NotFoundError(`Ticket ${ticketId}`);

    const assignments = await AppDataSource.getRepository(TicketAssignment)
      .createQueryBuilder("assignment")
      .innerJoin("users", "u", "u.id = assignment.technicianId")
      .leftJoin("user_info", "ui", "ui.id = u.\"userInfoId\"")
      .where("assignment.ticketId = :ticketId", { ticketId })
      .select([
        "assignment.technicianId AS \"employeeId\"",
        "u.email AS \"employeeEmail\"",
        "ui.name AS \"firstName\"",
        "ui.lastName AS \"lastName\"",
      ])
      .orderBy("u.email", "ASC")
      .getRawMany<{
        employeeId: string;
        employeeEmail: string;
        firstName: string | null;
        lastName: string | null;
      }>();

    const progressRows = await AppDataSource.getRepository(TicketProgress).find({
      where: { ticketId },
    });
    const progressMap = new Map(
      progressRows.map((row) => [this.normalizeId(row.employeeId), row])
    );

    const rawEvents = await AppDataSource.getRepository(TicketEvent).find({
      where: { ticketId },
      order: { eventAt: "ASC" },
    });
    const eventsByEmployee = new Map<string, TicketEvent[]>();
    for (const event of rawEvents) {
      const key = this.normalizeId(event.employeeId);
      const list = eventsByEmployee.get(key);
      if (list) list.push(event);
      else eventsByEmployee.set(key, [event]);
    }

    return assignments.map((row) => {
      const employeeId =
        this.getRawString(row as unknown as Record<string, unknown>, "employeeId", "employeeid") ??
        "";
      const employeeEmail =
        this.getRawString(
          row as unknown as Record<string, unknown>,
          "employeeEmail",
          "employeeemail"
        ) ?? "";
      const firstName = this.getRawString(
        row as unknown as Record<string, unknown>,
        "firstName",
        "firstname"
      );
      const lastName = this.getRawString(
        row as unknown as Record<string, unknown>,
        "lastName",
        "lastname"
      );

      const normalizedEmployeeId = this.normalizeId(employeeId);
      const events = eventsByEmployee.get(normalizedEmployeeId) ?? [];
      let progress = progressMap.get(normalizedEmployeeId) ?? null;
      if (!progress && events.length > 0) {
        progress = AppDataSource.getRepository(TicketProgress).create({
          ticketId,
          employeeId,
          leftToJobAt: null,
          leftToJobLat: null,
          leftToJobLng: null,
          leftToJobAccuracyM: null,
          arrivedAtSiteAt: null,
          arrivedAtSiteLat: null,
          arrivedAtSiteLng: null,
          arrivedAtSiteAccuracyM: null,
          jobStartedAt: null,
          jobStartedLat: null,
          jobStartedLng: null,
          jobStartedAccuracyM: null,
          jobCompletedAt: null,
          jobCompletedLat: null,
          jobCompletedLng: null,
          jobCompletedAccuracyM: null,
          travelDurationSeconds: null,
          workDurationSeconds: null,
        });
      }

      if (progress && events.length > 0) {
        const byType = new Map<TicketEventType, TicketEvent>();
        for (const event of events) byType.set(event.eventType, event);
        const left = byType.get(TicketEventType.LEFT_TO_JOB);
        const arrived = byType.get(TicketEventType.ARRIVED_AT_SITE);
        const started = byType.get(TicketEventType.JOB_STARTED);
        const completed = byType.get(TicketEventType.JOB_COMPLETED);

        if (!progress.leftToJobAt && left) {
          progress.leftToJobAt = left.eventAt;
          progress.leftToJobLat = left.lat;
          progress.leftToJobLng = left.lng;
          progress.leftToJobAccuracyM = left.accuracyM;
        }
        if (!progress.arrivedAtSiteAt && arrived) {
          progress.arrivedAtSiteAt = arrived.eventAt;
          progress.arrivedAtSiteLat = arrived.lat;
          progress.arrivedAtSiteLng = arrived.lng;
          progress.arrivedAtSiteAccuracyM = arrived.accuracyM;
        }
        if (!progress.jobStartedAt && started) {
          progress.jobStartedAt = started.eventAt;
          progress.jobStartedLat = started.lat;
          progress.jobStartedLng = started.lng;
          progress.jobStartedAccuracyM = started.accuracyM;
        }
        if (!progress.jobCompletedAt && completed) {
          progress.jobCompletedAt = completed.eventAt;
          progress.jobCompletedLat = completed.lat;
          progress.jobCompletedLng = completed.lng;
          progress.jobCompletedAccuracyM = completed.accuracyM;
        }
        if (
          progress.travelDurationSeconds == null &&
          progress.leftToJobAt &&
          progress.arrivedAtSiteAt
        ) {
          progress.travelDurationSeconds = Math.max(
            0,
            Math.floor(
              (progress.arrivedAtSiteAt.getTime() - progress.leftToJobAt.getTime()) / 1000
            )
          );
        }
        if (
          progress.workDurationSeconds == null &&
          progress.jobStartedAt &&
          progress.jobCompletedAt
        ) {
          progress.workDurationSeconds = Math.max(
            0,
            Math.floor(
              (progress.jobCompletedAt.getTime() - progress.jobStartedAt.getTime()) / 1000
            )
          );
        }
      }

      const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
      return {
        employeeId,
        employeeEmail,
        employeeName: fullName || employeeEmail || "Unknown employee",
        progress: this.toProgressDTO(progress),
        events: events.map((event) => ({
          eventType: event.eventType,
          eventAt: event.eventAt,
          lat: event.lat,
          lng: event.lng,
          accuracyM: event.accuracyM,
        })),
      };
    });
  }

  async recordEvent(
    employeeId: string,
    ticketId: string,
    eventType: TicketEventType,
    location: EventLocationDTO
  ): Promise<{
    progress: EmployeeTicketProgressDTO;
    nextAllowedEvent: NextAllowedEvent;
  }> {
    return AppDataSource.transaction(async (manager) => {
      const assignmentExists = await manager.getRepository(TicketAssignment).exist({
        where: { ticketId, technicianId: employeeId },
      });
      if (!assignmentExists) throw new ForbiddenError("Ticket is not assigned to this employee");

      const ticket = await manager.getRepository(ServiceTicket).findOneBy({ id: ticketId });
      if (!ticket) throw new NotFoundError(`Ticket ${ticketId}`);

      let progress = await manager.getRepository(TicketProgress).findOneBy({
        ticketId,
        employeeId,
      });
      if (!progress) {
        progress = {
          id: "",
          ticketId,
          employeeId,
          leftToJobAt: null,
          leftToJobLat: null,
          leftToJobLng: null,
          leftToJobAccuracyM: null,
          arrivedAtSiteAt: null,
          arrivedAtSiteLat: null,
          arrivedAtSiteLng: null,
          arrivedAtSiteAccuracyM: null,
          jobStartedAt: null,
          jobStartedLat: null,
          jobStartedLng: null,
          jobStartedAccuracyM: null,
          jobCompletedAt: null,
          jobCompletedLat: null,
          jobCompletedLng: null,
          jobCompletedAccuracyM: null,
          travelDurationSeconds: null,
          workDurationSeconds: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as TicketProgress;
      }

      const now = new Date();
      const accuracy = location.accuracy ?? null;

      switch (eventType) {
        case TicketEventType.LEFT_TO_JOB: {
          if (progress.leftToJobAt) {
            throw new ConflictError("LEFT_TO_JOB already marked");
          }
          progress.leftToJobAt = now;
          progress.leftToJobLat = location.lat;
          progress.leftToJobLng = location.lng;
          progress.leftToJobAccuracyM = accuracy;
          break;
        }
        case TicketEventType.ARRIVED_AT_SITE: {
          if (!progress.leftToJobAt) {
            throw new ConflictError("Cannot mark ARRIVED_AT_SITE before LEFT_TO_JOB");
          }
          if (progress.arrivedAtSiteAt) {
            throw new ConflictError("ARRIVED_AT_SITE already marked");
          }
          progress.arrivedAtSiteAt = now;
          progress.arrivedAtSiteLat = location.lat;
          progress.arrivedAtSiteLng = location.lng;
          progress.arrivedAtSiteAccuracyM = accuracy;
          progress.travelDurationSeconds = Math.max(
            0,
            Math.floor((now.getTime() - progress.leftToJobAt.getTime()) / 1000)
          );
          break;
        }
        case TicketEventType.JOB_STARTED: {
          if (!progress.arrivedAtSiteAt) {
            throw new ConflictError("Cannot mark JOB_STARTED before ARRIVED_AT_SITE");
          }
          if (progress.jobStartedAt) {
            throw new ConflictError("JOB_STARTED already marked");
          }
          progress.jobStartedAt = now;
          progress.jobStartedLat = location.lat;
          progress.jobStartedLng = location.lng;
          progress.jobStartedAccuracyM = accuracy;

          if (ticket.status !== TicketStatus.IN_PROGRESS) {
            await manager.getRepository(ServiceTicket).update(
              { id: ticket.id },
              { status: TicketStatus.IN_PROGRESS }
            );
            ticket.status = TicketStatus.IN_PROGRESS;
          }
          break;
        }
        case TicketEventType.JOB_COMPLETED: {
          if (!progress.jobStartedAt) {
            throw new ConflictError("Cannot mark JOB_COMPLETED before JOB_STARTED");
          }
          if (progress.jobCompletedAt) {
            throw new ConflictError("JOB_COMPLETED already marked");
          }
          progress.jobCompletedAt = now;
          progress.jobCompletedLat = location.lat;
          progress.jobCompletedLng = location.lng;
          progress.jobCompletedAccuracyM = accuracy;
          progress.workDurationSeconds = Math.max(
            0,
            Math.floor((now.getTime() - progress.jobStartedAt.getTime()) / 1000)
          );
          break;
        }
      }

      await manager.getRepository(TicketEvent).insert({
        ticketId,
        employeeId,
        eventType,
        eventAt: now,
        lat: location.lat,
        lng: location.lng,
        accuracyM: accuracy,
      });

      const progressPayload = {
        ticketId,
        employeeId,
        leftToJobAt: progress.leftToJobAt,
        leftToJobLat: progress.leftToJobLat,
        leftToJobLng: progress.leftToJobLng,
        leftToJobAccuracyM: progress.leftToJobAccuracyM,
        arrivedAtSiteAt: progress.arrivedAtSiteAt,
        arrivedAtSiteLat: progress.arrivedAtSiteLat,
        arrivedAtSiteLng: progress.arrivedAtSiteLng,
        arrivedAtSiteAccuracyM: progress.arrivedAtSiteAccuracyM,
        jobStartedAt: progress.jobStartedAt,
        jobStartedLat: progress.jobStartedLat,
        jobStartedLng: progress.jobStartedLng,
        jobStartedAccuracyM: progress.jobStartedAccuracyM,
        jobCompletedAt: progress.jobCompletedAt,
        jobCompletedLat: progress.jobCompletedLat,
        jobCompletedLng: progress.jobCompletedLng,
        jobCompletedAccuracyM: progress.jobCompletedAccuracyM,
        travelDurationSeconds: progress.travelDurationSeconds,
        workDurationSeconds: progress.workDurationSeconds,
      };

      await manager.getRepository(TicketProgress).upsert(progressPayload, {
        conflictPaths: ["ticketId", "employeeId"],
        skipUpdateIfNoValuesChanged: false,
      });

      const savedProgress = await manager.getRepository(TicketProgress).findOneBy({
        ticketId,
        employeeId,
      });
      if (!savedProgress) {
        throw new NotFoundError("Could not persist ticket progress");
      }

      return {
        progress: this.toProgressDTO(savedProgress),
        nextAllowedEvent: this.computeNextAllowedEvent(savedProgress),
      };
    });
  }
}

export const employeeTicketProgressService = new EmployeeTicketProgressService();
