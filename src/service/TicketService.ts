import { AppDataSource } from "../lib/database";
import { ServiceTicket, TicketStatus, ServiceReportType } from "../entity/ServiceTicket";
import { TicketAssignment } from "../entity/TicketAssignment";
import {
  FireAlarmInspection,
  InitiationDeviceType,
  AnnunciatingDeviceType,
  NacsSystemState,
} from "../entity/FireAlarmInspection";
import { getTicketRepository, getAssignmentRepository, PaginatedTickets } from "../repository/TicketRepository";
import { User } from "../entity/User";
import { UserRole } from "../entity/Role";
import { BadRequestError, NotFoundError } from "../lib/AppError";
import { notificationService } from "./NotificationService";
import { getSocketServer } from "@/lib/socketServer";

export interface CreateTicketDTO {
  customerName: string;
  scheduledAt: string;
  status?: TicketStatus;
  accountNumber?: string;
  system?: string;
  serviceReportType?: ServiceReportType;
  address?: string;
  panel?: string;
  model?: string;
  requestedBy?: string;
  phoneNumber?: string;
  cellphoneNumber?: string;
  panelLocation?: string;
  acAdapterLocation?: string;
  reasonForCall?: string;
  correctiveAction?: string;
  notes?: string;
  fireAlarmInspectionEnabled?: boolean;
  fireAlarmInspection?: FireAlarmInspectionDTO;
}

export interface UpdateTicketDTO {
  customerName?: string;
  scheduledAt?: string;
  status?: TicketStatus;
  accountNumber?: string | null;
  system?: string | null;
  serviceReportType?: ServiceReportType | null;
  address?: string | null;
  panel?: string | null;
  model?: string | null;
  requestedBy?: string | null;
  phoneNumber?: string | null;
  cellphoneNumber?: string | null;
  panelLocation?: string | null;
  acAdapterLocation?: string | null;
  reasonForCall?: string | null;
  correctiveAction?: string | null;
  notes?: string | null;
  fireAlarmInspectionEnabled?: boolean;
  fireAlarmInspection?: FireAlarmInspectionDTO | null;
}

export interface FireAlarmInspectionDTO {
  systemInTest: boolean;
  techniciansOnTest: number;
  visualInspectionNotes: string;
  batteryStickerDate: string;
  initiationDeviceType: InitiationDeviceType;
  initiationDeviceCount: number;
  annunciatingDeviceType: AnnunciatingDeviceType;
  annunciatingDeviceCount: number;
  nacsSystemState: NacsSystemState;
  nacsComments: string;
}

export interface AssignTicketDTO {
  technicianIdsToAdd?: string[];
  technicianIdsToRemove?: string[];
}

export interface GetTicketsQuery {
  status?: string;
  customerName?: string;
  from?: string;
  to?: string;
  technicianId?: string;
  page?: string;
  limit?: string;
}

export class TicketService {
  private validateFireAlarmInspection(dto: FireAlarmInspectionDTO): FireAlarmInspectionDTO {
    if (typeof dto.systemInTest !== "boolean") {
      throw new BadRequestError("fireAlarmInspection.systemInTest is required");
    }

    const techniciansOnTest = Number(dto.techniciansOnTest);
    if (!Number.isInteger(techniciansOnTest) || techniciansOnTest < 1) {
      throw new BadRequestError("fireAlarmInspection.techniciansOnTest must be an integer >= 1");
    }

    if (!dto.visualInspectionNotes?.trim()) {
      throw new BadRequestError("fireAlarmInspection.visualInspectionNotes is required");
    }

    if (!dto.batteryStickerDate) {
      throw new BadRequestError("fireAlarmInspection.batteryStickerDate is required");
    }
    const batteryDate = new Date(dto.batteryStickerDate);
    if (isNaN(batteryDate.getTime())) {
      throw new BadRequestError("fireAlarmInspection.batteryStickerDate must be a valid date");
    }

    if (!Object.values(InitiationDeviceType).includes(dto.initiationDeviceType)) {
      throw new BadRequestError("fireAlarmInspection.initiationDeviceType is invalid");
    }
    const initiationDeviceCount = Number(dto.initiationDeviceCount);
    if (!Number.isInteger(initiationDeviceCount) || initiationDeviceCount < 0) {
      throw new BadRequestError(
        "fireAlarmInspection.initiationDeviceCount must be an integer >= 0"
      );
    }

    if (!Object.values(AnnunciatingDeviceType).includes(dto.annunciatingDeviceType)) {
      throw new BadRequestError("fireAlarmInspection.annunciatingDeviceType is invalid");
    }
    const annunciatingDeviceCount = Number(dto.annunciatingDeviceCount);
    if (!Number.isInteger(annunciatingDeviceCount) || annunciatingDeviceCount < 0) {
      throw new BadRequestError(
        "fireAlarmInspection.annunciatingDeviceCount must be an integer >= 0"
      );
    }

    if (!Object.values(NacsSystemState).includes(dto.nacsSystemState)) {
      throw new BadRequestError("fireAlarmInspection.nacsSystemState is invalid");
    }
    if (!dto.nacsComments?.trim()) {
      throw new BadRequestError("fireAlarmInspection.nacsComments is required");
    }

    return {
      systemInTest: dto.systemInTest,
      techniciansOnTest,
      visualInspectionNotes: dto.visualInspectionNotes.trim(),
      batteryStickerDate: dto.batteryStickerDate,
      initiationDeviceType: dto.initiationDeviceType,
      initiationDeviceCount,
      annunciatingDeviceType: dto.annunciatingDeviceType,
      annunciatingDeviceCount,
      nacsSystemState: dto.nacsSystemState,
      nacsComments: dto.nacsComments.trim(),
    };
  }

  async createTicket(dto: CreateTicketDTO, adminId: string): Promise<ServiceTicket> {
    if (!dto.customerName?.trim()) throw new BadRequestError("customerName is required");
    if (!dto.scheduledAt) throw new BadRequestError("scheduledAt is required");

    const scheduledAt = new Date(dto.scheduledAt);
    if (isNaN(scheduledAt.getTime())) throw new BadRequestError("scheduledAt must be a valid ISO date");
    if (dto.status && !Object.values(TicketStatus).includes(dto.status))
      throw new BadRequestError(`Invalid status: ${dto.status}`);

    const fireAlarmInspectionEnabled = dto.fireAlarmInspectionEnabled === true;
    let validatedInspection: FireAlarmInspectionDTO | null = null;
    if (fireAlarmInspectionEnabled && dto.fireAlarmInspection) {
      validatedInspection = this.validateFireAlarmInspection(dto.fireAlarmInspection);
    }

    const savedTicketId = await AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ServiceTicket);
      const ticket = repo.create({
        customerName: dto.customerName.trim(),
        scheduledAt,
        status: dto.status ?? TicketStatus.OPEN,
        createdByAdminId: adminId,
        accountNumber: dto.accountNumber?.trim() || null,
        system: dto.system?.trim() || null,
        serviceReportType: dto.serviceReportType ?? null,
        address: dto.address?.trim() || null,
        panel: dto.panel?.trim() || null,
        model: dto.model?.trim() || null,
        requestedBy: dto.requestedBy?.trim() || null,
        phoneNumber: dto.phoneNumber?.trim() || null,
        cellphoneNumber: dto.cellphoneNumber?.trim() || null,
        panelLocation: dto.panelLocation?.trim() || null,
        acAdapterLocation: dto.acAdapterLocation?.trim() || null,
        reasonForCall: dto.reasonForCall?.trim() || null,
        correctiveAction: dto.correctiveAction?.trim() || null,
        notes: dto.notes?.trim() || null,
        fireAlarmInspectionEnabled,
      });
      const savedTicket = await repo.save(ticket);

      if (fireAlarmInspectionEnabled && validatedInspection) {
        const inspectionRepo = manager.getRepository(FireAlarmInspection);
        await inspectionRepo.save(
          inspectionRepo.create({
            ticketId: savedTicket.id,
            ...validatedInspection,
          })
        );
      }

      return savedTicket.id;
    });
    return this.getTicketById(savedTicketId);
  }

  async getTickets(query: GetTicketsQuery): Promise<PaginatedTickets> {
    const filters: Parameters<ReturnType<typeof getTicketRepository>["findAllWithFilters"]>[0] = {};

    if (query.status) {
      if (!Object.values(TicketStatus).includes(query.status as TicketStatus))
        throw new BadRequestError(`Invalid status filter: ${query.status}`);
      filters.status = query.status as TicketStatus;
    }
    if (query.customerName) filters.customerName = query.customerName;
    if (query.from) {
      const from = new Date(query.from);
      if (isNaN(from.getTime())) throw new BadRequestError("Invalid 'from' date");
      filters.from = from;
    }
    if (query.to) {
      const to = new Date(query.to);
      if (isNaN(to.getTime())) throw new BadRequestError("Invalid 'to' date");
      filters.to = to;
    }
    if (query.technicianId) filters.technicianId = query.technicianId;
    if (query.page) {
      const p = parseInt(query.page, 10);
      if (isNaN(p) || p < 1) throw new BadRequestError("Invalid 'page' value");
      filters.page = p;
    }
    if (query.limit) {
      const l = parseInt(query.limit, 10);
      if (isNaN(l) || l < 1) throw new BadRequestError("Invalid 'limit' value");
      filters.limit = l;
    }

    return getTicketRepository().findAllWithFilters(filters);
  }

  async getTicketById(id: string): Promise<ServiceTicket> {
    const ticket = await getTicketRepository().findByIdWithAssignments(id);
    if (!ticket) throw new NotFoundError(`Ticket ${id} not found`);
    return ticket;
  }

  async updateTicket(id: string, dto: UpdateTicketDTO): Promise<ServiceTicket> {
    await AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ServiceTicket);
      const ticket = await repo.findOneBy({ id });
      if (!ticket) throw new NotFoundError(`Ticket ${id} not found`);

      if (dto.customerName !== undefined) {
        if (!dto.customerName.trim()) throw new BadRequestError("customerName cannot be empty");
        ticket.customerName = dto.customerName.trim();
      }
      if (dto.scheduledAt !== undefined) {
        const date = new Date(dto.scheduledAt);
        if (isNaN(date.getTime())) throw new BadRequestError("scheduledAt must be a valid ISO date");
        ticket.scheduledAt = date;
      }
      if (dto.status !== undefined) {
        if (!Object.values(TicketStatus).includes(dto.status))
          throw new BadRequestError(`Invalid status: ${dto.status}`);
        ticket.status = dto.status;
      }
      if ("accountNumber" in dto) ticket.accountNumber = dto.accountNumber?.trim() ?? null;
      if ("system" in dto) ticket.system = dto.system?.trim() ?? null;
      if ("serviceReportType" in dto) ticket.serviceReportType = dto.serviceReportType ?? null;
      if ("address" in dto) ticket.address = dto.address?.trim() ?? null;
      if ("panel" in dto) ticket.panel = dto.panel?.trim() ?? null;
      if ("model" in dto) ticket.model = dto.model?.trim() ?? null;
      if ("requestedBy" in dto) ticket.requestedBy = dto.requestedBy?.trim() ?? null;
      if ("phoneNumber" in dto) ticket.phoneNumber = dto.phoneNumber?.trim() ?? null;
      if ("cellphoneNumber" in dto) ticket.cellphoneNumber = dto.cellphoneNumber?.trim() ?? null;
      if ("panelLocation" in dto) ticket.panelLocation = dto.panelLocation?.trim() ?? null;
      if ("acAdapterLocation" in dto) ticket.acAdapterLocation = dto.acAdapterLocation?.trim() ?? null;
      if ("reasonForCall" in dto) ticket.reasonForCall = dto.reasonForCall?.trim() ?? null;
      if ("correctiveAction" in dto) ticket.correctiveAction = dto.correctiveAction?.trim() ?? null;
      if ("notes" in dto) ticket.notes = dto.notes?.trim() ?? null;

      const inspectionRepo = manager.getRepository(FireAlarmInspection);
      const existingInspection = await inspectionRepo.findOneBy({ ticketId: id });

      if (dto.fireAlarmInspectionEnabled !== undefined) {
        ticket.fireAlarmInspectionEnabled = dto.fireAlarmInspectionEnabled;
      }

      if (ticket.fireAlarmInspectionEnabled) {
        if (dto.fireAlarmInspection) {
          const validated = this.validateFireAlarmInspection(dto.fireAlarmInspection);
          if (existingInspection) {
            Object.assign(existingInspection, validated);
            await inspectionRepo.save(existingInspection);
          } else {
            await inspectionRepo.save(
              inspectionRepo.create({
                ticketId: id,
                ...validated,
              })
            );
          }
        }
      } else {
        if (existingInspection) {
          await inspectionRepo.delete({ ticketId: id });
        }
      }

      await repo.save(ticket);
    });
    return this.getTicketById(id);
  }

  async assignTechnicians(ticketId: string, dto: AssignTicketDTO, adminId: string): Promise<ServiceTicket> {
    const ticketRepo = getTicketRepository();
    const assignRepo = getAssignmentRepository();

    const ticket = await ticketRepo.findOneBy({ id: ticketId });
    if (!ticket) throw new NotFoundError(`Ticket ${ticketId} not found`);

    const idsToRemove = dto.technicianIdsToRemove ?? [];
    if (idsToRemove.length > 0) {
      await AppDataSource.createQueryBuilder()
        .delete()
        .from(TicketAssignment)
        .where("ticketId = :ticketId", { ticketId })
        .andWhere("technicianId IN (:...ids)", { ids: idsToRemove })
        .execute();
    }

    const idsToAdd = dto.technicianIdsToAdd ?? [];
    if (idsToAdd.length > 0) {
      const userRepo = AppDataSource.getRepository(User);
      const users = await userRepo.findBy(idsToAdd.map((id) => ({ id })));

      if (users.length !== idsToAdd.length) {
        const foundIds = users.map((u) => u.id);
        const missing = idsToAdd.filter((id) => !foundIds.includes(id));
        throw new NotFoundError(`Users not found: ${missing.join(", ")}`);
      }

      const nonEmployees = users.filter((u) => u.role !== UserRole.EMPLOYEE);
      if (nonEmployees.length > 0)
        throw new BadRequestError(
          `These users are not employees: ${nonEmployees.map((u) => u.id).join(", ")}`
        );

      const existing = await assignRepo.findBy({ ticketId });
      const existingIds = existing.map((a) => a.technicianId);
      const newIds = idsToAdd.filter((id) => !existingIds.includes(id));

      if (newIds.length > 0) {
        const assignments = newIds.map((technicianId) =>
          assignRepo.create({ ticketId, technicianId, assignedByAdminId: adminId })
        );
        await assignRepo.save(assignments);
        for (const technicianId of newIds) {
          const notif = await notificationService.createForUser({
            userId: technicianId,
            title: "New ticket assigned",
            message: "A new service ticket has been assigned to you.",
            relatedTicketId: ticketId,
          });

          try {
            const io = getSocketServer();
            if (io) {
              io.to(`user:${technicianId}`).emit("notification:new", {
                id: notif.id,
                type: "TICKET_ASSIGNED",
                title: notif.title,
                message: notif.message,
                relatedTicketId: notif.relatedTicketId,
                isRead: notif.isRead,
                readAt: notif.readAt ?? null,
                createdAt: notif.createdAt,
              });
            }
          } catch {
          }
        }
      }
    }

    return this.getTicketById(ticketId);
  }
}

export const ticketService = new TicketService();
