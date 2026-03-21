import { AppDataSource } from "../lib/database";
import { ServiceTicket, TicketStatus } from "../entity/ServiceTicket";
import { TicketAssignment } from "../entity/TicketAssignment";
import { FireAlarmInspection } from "../entity/FireAlarmInspection";

export interface TicketFilters {
  status?: TicketStatus;
  customerName?: string;
  from?: Date;
  to?: Date;
  technicianId?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedTickets {
  data: ServiceTicket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function getTicketRepository() {
  return AppDataSource.getRepository(ServiceTicket).extend({

    async findAllWithFilters(filters: TicketFilters): Promise<PaginatedTickets> {
      const page  = Math.max(1, filters.page  ?? 1);
      const limit = Math.min(100, Math.max(1, filters.limit ?? 10));
      const skip  = (page - 1) * limit;

      const qb = this.createQueryBuilder("ticket")
        .leftJoinAndSelect(
          (qb2) =>
            qb2
              .select("ta.ticketId", "ticketId")
              .addSelect("COUNT(ta.id)", "count")
              .from(TicketAssignment, "ta")
              .groupBy("ta.ticketId"),
          "counts",
          "counts.\"ticketId\" = ticket.id"
        )
        .addSelect('COALESCE(counts.count, 0)', 'technicianCount')
        .orderBy("ticket.scheduledAt", "ASC")
        .skip(skip)
        .take(limit);

      // Cuando se filtra por técnico específico, incluir su fecha de asignación
      if (filters.technicianId) {
        qb.leftJoin(
          TicketAssignment,
          "my_assignment",
          "my_assignment.ticketId = ticket.id AND my_assignment.technicianId = :myTechId",
          { myTechId: filters.technicianId }
        );
        qb.addSelect("my_assignment.assignedAt", "assignedAt");
      }

      if (filters.status) {
        qb.andWhere("ticket.status = :status", { status: filters.status });
      }
      if (filters.customerName) {
        qb.andWhere("ticket.customerName ILIKE :name", {
          name: `%${filters.customerName}%`,
        });
      }
      if (filters.from) {
        qb.andWhere("ticket.scheduledAt >= :from", { from: filters.from });
      }
      if (filters.to) {
        qb.andWhere("ticket.scheduledAt <= :to", { to: filters.to });
      }
      if (filters.technicianId) {
        qb.andWhere((qb2) => {
          const sub = qb2
            .subQuery()
            .select("1")
            .from(TicketAssignment, "ta2")
            .where("ta2.ticketId = ticket.id")
            .andWhere("ta2.technicianId = :technicianId", {
              technicianId: filters.technicianId,
            })
            .getQuery();
          return "EXISTS " + sub;
        });
      }

      // getRawAndEntities permite mapear columnas virtuales como technicianCount
      const { entities, raw } = await qb.getRawAndEntities();
      const total = await qb.getCount();

      const ticketIds = entities.map((entity) => entity.id);
      const technicianNamesByTicket = new Map<string, string[]>();

      if (ticketIds.length > 0) {
        const assignmentRows = await AppDataSource.getRepository(TicketAssignment)
          .createQueryBuilder("ta")
          .leftJoin("users", "u", "u.id = ta.technicianId")
          .leftJoin("user_info", "ui", "ui.id = u.\"userInfoId\"")
          .where("ta.ticketId IN (:...ticketIds)", { ticketIds })
          .select([
            "ta.ticketId AS \"ticketId\"",
            "u.email AS \"email\"",
            "ui.name AS \"firstName\"",
            "ui.lastName AS \"lastName\"",
          ])
          .orderBy("ta.assignedAt", "ASC")
          .getRawMany<{
            ticketId: string;
            email: string | null;
            firstName: string | null;
            lastName: string | null;
          }>();

        for (const row of assignmentRows) {
          const fullName = [row.firstName, row.lastName].filter(Boolean).join(" ").trim();
          const displayName = fullName || row.email || "Unknown";
          const current = technicianNamesByTicket.get(row.ticketId) ?? [];
          if (!current.includes(displayName)) current.push(displayName);
          technicianNamesByTicket.set(row.ticketId, current);
        }
      }

      // Mapear technicianCount (y assignedAt si aplica) desde raw al entity
      const data = entities.map((entity, i) => {
        entity.technicianCount = parseInt(raw[i]?.technicianCount ?? "0", 10);
        entity.technicianNames = technicianNamesByTicket.get(entity.id) ?? [];
        if (filters.technicianId) {
          // TypeORM puede retornar el alias como "assignedAt" o "my_assignment_assignedAt"
          const rawAssignedAt =
            raw[i]?.assignedAt ??
            raw[i]?.my_assignment_assignedAt ??
            null;
          entity.assignedAt = rawAssignedAt ? new Date(rawAssignedAt) : null;
        }
        return entity;
      });

      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    },

    async findByIdWithAssignments(id: string): Promise<ServiceTicket | null> {
      return this.createQueryBuilder("ticket")
        .leftJoinAndMapMany(
          "ticket.assignments",
          TicketAssignment,
          "assignment",
          "assignment.ticketId = ticket.id"
        )
        .leftJoinAndMapOne(
          "assignment.technician",
          "users",
          "technician",
          "technician.id = assignment.technicianId"
        )
        .leftJoinAndMapOne(
          "technician.userInfo",
          "user_info",
          "ui",
          "ui.id = technician.userInfoId"
        )
        .leftJoinAndMapOne(
          "ticket.fireAlarmInspection",
          FireAlarmInspection,
          "inspection",
          "inspection.ticketId = ticket.id"
        )
        .where("ticket.id = :id", { id })
        .getOne();
    },
  });
}

export function getAssignmentRepository() {
  return AppDataSource.getRepository(TicketAssignment);
}
