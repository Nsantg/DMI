import { AppDataSource } from "@/lib/database";
import { InventoryPart } from "@/entity/InventoryPart";
import { TechnicianPartStock } from "@/entity/TechnicianPartStock";
import {
  InventoryLocationType,
  PartMovement,
  PartMovementType,
} from "@/entity/PartMovement";
import { User } from "@/entity/User";
import { UserRole } from "@/entity/Role";
import { TicketAssignment } from "@/entity/TicketAssignment";
import { ServiceTicket } from "@/entity/ServiceTicket";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/AppError";

export interface AssignPartDTO {
  partId: string;
  technicianId: string;
  quantity: number;
  notes?: string;
}

export interface ConsumePartDTO {
  partId: string;
  ticketId: string;
  quantity: number;
  notes?: string;
}

export interface ReturnPartDTO {
  partId: string;
  quantity: number;
  notes?: string;
}

export class InventoryFlowService {
  async assignPartToTechnician(dto: AssignPartDTO, adminUserId: string) {
    if (!dto.partId) throw new BadRequestError("partId is required");
    if (!dto.technicianId) throw new BadRequestError("technicianId is required");
    if (!Number.isInteger(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestError("quantity must be an integer greater than 0");
    }

    return AppDataSource.transaction(async (manager) => {
      const partRepo = manager.getRepository(InventoryPart);
      const stockRepo = manager.getRepository(TechnicianPartStock);
      const movementRepo = manager.getRepository(PartMovement);
      const userRepo = manager.getRepository(User);

      const part = await partRepo.findOneBy({ id: dto.partId });
      if (!part) throw new NotFoundError(`InventoryPart ${dto.partId}`);
      if (!part.isActive) throw new BadRequestError("Cannot assign an inactive part");
      if (part.quantity < dto.quantity) {
        throw new BadRequestError("HQ stock is not enough for this assignment");
      }

      const technician = await userRepo.findOneBy({ id: dto.technicianId });
      if (!technician) throw new NotFoundError(`User ${dto.technicianId}`);
      if (technician.role !== UserRole.EMPLOYEE) {
        throw new BadRequestError("technicianId must belong to an employee");
      }

      const techStock = await stockRepo.findOneBy({
        partId: dto.partId,
        technicianId: dto.technicianId,
      });
      const nextHqQty = part.quantity - dto.quantity;
      const nextTechQty = (techStock?.quantity ?? 0) + dto.quantity;

      await partRepo.update({ id: part.id }, { quantity: nextHqQty });

      if (techStock) {
        await stockRepo.update({ id: techStock.id }, { quantity: nextTechQty });
      } else {
        await stockRepo.insert({
          partId: dto.partId,
          technicianId: dto.technicianId,
          quantity: nextTechQty,
        });
      }

      await movementRepo.insert({
        partId: dto.partId,
        quantity: dto.quantity,
        movementType: PartMovementType.ASSIGN_TO_TECH,
        fromLocationType: InventoryLocationType.HQ,
        toLocationType: InventoryLocationType.TECHNICIAN,
        fromUserId: null,
        toUserId: dto.technicianId,
        ticketId: null,
        notes: dto.notes?.trim() || null,
        createdByUserId: adminUserId,
      });

      return {
        partId: part.id,
        partNumber: part.partNumber,
        hqQuantity: nextHqQty,
        technicianId: dto.technicianId,
        technicianQuantity: nextTechQty,
      };
    });
  }

  async consumePartOnTicket(dto: ConsumePartDTO, employeeUserId: string) {
    if (!dto.partId) throw new BadRequestError("partId is required");
    if (!dto.ticketId) throw new BadRequestError("ticketId is required");
    if (!Number.isInteger(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestError("quantity must be an integer greater than 0");
    }

    return AppDataSource.transaction(async (manager) => {
      const stockRepo = manager.getRepository(TechnicianPartStock);
      const movementRepo = manager.getRepository(PartMovement);
      const ticketRepo = manager.getRepository(ServiceTicket);

      const assigned = await manager.getRepository(TicketAssignment).exist({
        where: {
          ticketId: dto.ticketId,
          technicianId: employeeUserId,
        },
      });
      if (!assigned) {
        throw new ForbiddenError("You can only consume parts on your assigned tickets");
      }

      const ticket = await ticketRepo.findOneBy({ id: dto.ticketId });
      if (!ticket) throw new NotFoundError(`Ticket ${dto.ticketId}`);

      const techStock = await stockRepo.findOneBy({
        partId: dto.partId,
        technicianId: employeeUserId,
      });
      if (!techStock || techStock.quantity < dto.quantity) {
        throw new BadRequestError("Technician stock is not enough for this consume action");
      }

      const remainingQuantity = techStock.quantity - dto.quantity;
      await stockRepo.update({ id: techStock.id }, { quantity: remainingQuantity });

      await movementRepo.insert({
        partId: dto.partId,
        quantity: dto.quantity,
        movementType: PartMovementType.CONSUME_ON_TICKET,
        fromLocationType: InventoryLocationType.TECHNICIAN,
        toLocationType: InventoryLocationType.CONSUMED,
        fromUserId: employeeUserId,
        toUserId: null,
        ticketId: dto.ticketId,
        notes: dto.notes?.trim() || null,
        createdByUserId: employeeUserId,
      });

      return {
        partId: dto.partId,
        ticketId: dto.ticketId,
        technicianId: employeeUserId,
        remainingQuantity,
      };
    });
  }

  async returnPartToHq(dto: ReturnPartDTO, employeeUserId: string) {
    if (!dto.partId) throw new BadRequestError("partId is required");
    if (!Number.isInteger(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestError("quantity must be an integer greater than 0");
    }

    return AppDataSource.transaction(async (manager) => {
      const partRepo = manager.getRepository(InventoryPart);
      const stockRepo = manager.getRepository(TechnicianPartStock);
      const movementRepo = manager.getRepository(PartMovement);

      const part = await partRepo.findOneBy({ id: dto.partId });
      if (!part) throw new NotFoundError(`InventoryPart ${dto.partId}`);

      const techStock = await stockRepo.findOneBy({
        partId: dto.partId,
        technicianId: employeeUserId,
      });
      if (!techStock || techStock.quantity < dto.quantity) {
        throw new BadRequestError("Technician stock is not enough for this return");
      }

      const technicianQuantity = techStock.quantity - dto.quantity;
      const hqQuantity = part.quantity + dto.quantity;

      await stockRepo.update({ id: techStock.id }, { quantity: technicianQuantity });
      await partRepo.update({ id: part.id }, { quantity: hqQuantity });

      await movementRepo.insert({
        partId: dto.partId,
        quantity: dto.quantity,
        movementType: PartMovementType.RETURN_TO_HQ,
        fromLocationType: InventoryLocationType.TECHNICIAN,
        toLocationType: InventoryLocationType.HQ,
        fromUserId: employeeUserId,
        toUserId: null,
        ticketId: null,
        notes: dto.notes?.trim() || null,
        createdByUserId: employeeUserId,
      });

      return {
        partId: dto.partId,
        technicianId: employeeUserId,
        technicianQuantity,
        hqQuantity,
      };
    });
  }

  async getTechnicianStock(technicianId: string) {
    const rows = await AppDataSource.getRepository(TechnicianPartStock)
      .createQueryBuilder("stock")
      .innerJoin(InventoryPart, "part", "part.id = stock.partId")
      .where("stock.technicianId = :technicianId", { technicianId })
      .andWhere("stock.quantity > 0")
      .select([
        "stock.partId AS \"partId\"",
        "stock.technicianId AS \"technicianId\"",
        "stock.quantity AS \"quantity\"",
        "part.partNumber AS \"partNumber\"",
        "part.description AS \"description\"",
        "part.type AS \"type\"",
        "part.state AS \"state\"",
        "part.brand AS \"brand\"",
      ])
      .orderBy("part.partNumber", "ASC")
      .getRawMany();

    return rows.map((row) => ({
      partId: row.partId,
      technicianId: row.technicianId,
      quantity: Number(row.quantity),
      partNumber: row.partNumber,
      description: row.description,
      type: row.type,
      state: row.state,
      brand: row.brand,
    }));
  }

  async getMovements(filters?: { technicianId?: string; partId?: string; limit?: number }) {
    const qb = AppDataSource.getRepository(PartMovement)
      .createQueryBuilder("m")
      .innerJoin(InventoryPart, "part", "part.id = m.partId")
      .leftJoin(User, "fromUser", "fromUser.id = m.fromUserId")
      .leftJoin(User, "toUser", "toUser.id = m.toUserId")
      .select([
        "m.id AS \"id\"",
        "m.partId AS \"partId\"",
        "m.quantity AS \"quantity\"",
        "m.movementType AS \"movementType\"",
        "m.fromLocationType AS \"fromLocationType\"",
        "m.toLocationType AS \"toLocationType\"",
        "m.fromUserId AS \"fromUserId\"",
        "m.toUserId AS \"toUserId\"",
        "m.ticketId AS \"ticketId\"",
        "m.notes AS \"notes\"",
        "m.createdByUserId AS \"createdByUserId\"",
        "m.createdAt AS \"createdAt\"",
        "part.partNumber AS \"partNumber\"",
        "part.description AS \"partDescription\"",
        "fromUser.email AS \"fromUserEmail\"",
        "toUser.email AS \"toUserEmail\"",
      ])
      .orderBy("m.createdAt", "DESC")
      .take(Math.min(200, Math.max(1, filters?.limit ?? 50)));

    if (filters?.technicianId) {
      qb.andWhere("(m.fromUserId = :tid OR m.toUserId = :tid)", {
        tid: filters.technicianId,
      });
    }
    if (filters?.partId) {
      qb.andWhere("m.partId = :partId", { partId: filters.partId });
    }

    const rows = await qb.getRawMany();
    return rows.map((row) => ({
      id: row.id,
      partId: row.partId,
      partNumber: row.partNumber,
      partDescription: row.partDescription,
      quantity: Number(row.quantity),
      movementType: row.movementType as PartMovementType,
      fromLocationType: row.fromLocationType as InventoryLocationType,
      toLocationType: row.toLocationType as InventoryLocationType,
      fromUserId: row.fromUserId,
      fromUserEmail: row.fromUserEmail,
      toUserId: row.toUserId,
      toUserEmail: row.toUserEmail,
      ticketId: row.ticketId,
      notes: row.notes,
      createdByUserId: row.createdByUserId,
      createdAt: row.createdAt,
    }));
  }

  async getConsumedPartsByTicket(ticketId: string) {
    if (!ticketId) throw new BadRequestError("ticketId is required");

    const ticketExists = await AppDataSource.getRepository(ServiceTicket).exist({
      where: { id: ticketId },
    });
    if (!ticketExists) throw new NotFoundError(`Ticket ${ticketId}`);

    const rows = await AppDataSource.getRepository(PartMovement)
      .createQueryBuilder("m")
      .innerJoin(InventoryPart, "part", "part.id = m.partId")
      .leftJoin(User, "fromUser", "fromUser.id = m.fromUserId")
      .where("m.ticketId = :ticketId", { ticketId })
      .andWhere("m.movementType = :movementType", {
        movementType: PartMovementType.CONSUME_ON_TICKET,
      })
      .select([
        "m.id AS \"movementId\"",
        "m.partId AS \"partId\"",
        "m.quantity AS \"quantity\"",
        "m.fromUserId AS \"technicianId\"",
        "m.notes AS \"notes\"",
        "m.createdAt AS \"createdAt\"",
        "part.partNumber AS \"partNumber\"",
        "part.description AS \"partDescription\"",
        "fromUser.email AS \"technicianEmail\"",
      ])
      .orderBy("m.createdAt", "DESC")
      .getRawMany<{
        movementId: string;
        partId: string;
        quantity: string;
        technicianId: string | null;
        notes: string | null;
        createdAt: string;
        partNumber: string;
        partDescription: string;
        technicianEmail: string | null;
      }>();

    const grouped = new Map<
      string,
      {
        partId: string;
        partNumber: string;
        partDescription: string;
        totalQuantity: number;
        usages: {
          movementId: string;
          quantity: number;
          technicianId: string | null;
          technicianEmail: string | null;
          notes: string | null;
          createdAt: string;
        }[];
      }
    >();

    for (const row of rows) {
      const key = row.partId;
      const qty = Number(row.quantity);
      const current = grouped.get(key);
      if (!current) {
        grouped.set(key, {
          partId: row.partId,
          partNumber: row.partNumber,
          partDescription: row.partDescription,
          totalQuantity: qty,
          usages: [
            {
              movementId: row.movementId,
              quantity: qty,
              technicianId: row.technicianId,
              technicianEmail: row.technicianEmail,
              notes: row.notes,
              createdAt: row.createdAt,
            },
          ],
        });
      } else {
        current.totalQuantity += qty;
        current.usages.push({
          movementId: row.movementId,
          quantity: qty,
          technicianId: row.technicianId,
          technicianEmail: row.technicianEmail,
          notes: row.notes,
          createdAt: row.createdAt,
        });
      }
    }

    return Array.from(grouped.values()).sort((a, b) =>
      a.partNumber.localeCompare(b.partNumber)
    );
  }
}

export const inventoryFlowService = new InventoryFlowService();
