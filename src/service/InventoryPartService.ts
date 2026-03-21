import { InventoryPart, PartState, PartType } from "../entity/InventoryPart";
import { InventoryLocationType, PartMovement, PartMovementType } from "@/entity/PartMovement";
import { AppDataSource } from "@/lib/database";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/AppError";
import {
  getInventoryPartRepository,
  InventoryPartFilters,
  PaginatedInventoryParts,
} from "../repository/InventoryPartRepository";

// ── DTOs ───────────────────────────────────────────────────────────────────────

export interface CreateInventoryPartDTO {
  partName: string;
  sku: string;
  partNumber: string;
  description: string;
  quantity?: number;
  price?: number | null;
  brand?: string | null;
  state: PartState;
  type: PartType;
  isActive?: boolean;
}

export interface UpdateInventoryPartDTO {
  partName?: string;
  sku?: string;
  partNumber?: string;
  description?: string;
  quantity?: number;
  price?: number | null;
  brand?: string | null;
  state?: PartState;
  type?: PartType;
  isActive?: boolean;
}

export interface AdjustQuantityResult {
  id: string;
  partNumber: string;
  quantity: number;
}

// ── Servicio ───────────────────────────────────────────────────────────────────

export class InventoryPartService {

  // ── findAll ────────────────────────────────────────────────────────────

  async findAll(filters: InventoryPartFilters): Promise<PaginatedInventoryParts> {
    return getInventoryPartRepository().findAllPaginated(filters);
  }

  // ── findById ───────────────────────────────────────────────────────────

  async findById(id: string): Promise<InventoryPart> {
    const part = await getInventoryPartRepository().findById(id);
    if (!part) throw new NotFoundError(`InventoryPart ${id}`);
    return part;
  }

  // ── create ─────────────────────────────────────────────────────────────

  async create(dto: CreateInventoryPartDTO): Promise<InventoryPart> {
    if (!dto.partName?.trim()) {
      throw new BadRequestError("partName is required");
    }
    if (!dto.sku?.trim()) {
      throw new BadRequestError("sku is required");
    }
    if (!dto.partNumber?.trim()) {
      throw new BadRequestError("partNumber is required");
    }
    if (!dto.description?.trim()) {
      throw new BadRequestError("description is required");
    }
    if (!Object.values(PartState).includes(dto.state)) {
      throw new BadRequestError(`Invalid state: ${dto.state}`);
    }
    if (!Object.values(PartType).includes(dto.type)) {
      throw new BadRequestError(`Invalid type: ${dto.type}`);
    }

    const normalizedPartNumber = dto.partNumber.trim().toUpperCase();
    const normalizedSku = dto.sku.trim().toUpperCase();

    const repo = getInventoryPartRepository();

    const duplicate = await repo.existsByPartNumber(normalizedPartNumber);
    if (duplicate) {
      throw new ConflictError(
        `A part with partNumber '${normalizedPartNumber}' already exists`
      );
    }

    const part = repo.create({
      partName: dto.partName.trim(),
      sku: normalizedSku,
      partNumber:  normalizedPartNumber,
      description: dto.description.trim(),
      quantity:    dto.quantity    ?? 0,
      price:       dto.price       ?? null,
      brand:       dto.brand?.trim() || null,
      state:       dto.state,
      type:        dto.type,
      isActive:    dto.isActive    ?? true,
    });

    return repo.save(part);
  }

  // ── update ─────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateInventoryPartDTO): Promise<InventoryPart> {
    const repo = getInventoryPartRepository();
    const part = await repo.findById(id);
    if (!part) throw new NotFoundError(`InventoryPart ${id}`);

    if (dto.partNumber !== undefined) {
      if (!dto.partNumber.trim()) {
        throw new BadRequestError("partNumber cannot be empty");
      }

      const normalized = dto.partNumber.trim().toUpperCase();
      const duplicate  = await repo.existsByPartNumber(normalized, id);
      if (duplicate) {
        throw new ConflictError(
          `A part with partNumber '${normalized}' already exists`
        );
      }
      part.partNumber = normalized;
    }

    if (dto.partName !== undefined) {
      if (!dto.partName.trim()) {
        throw new BadRequestError("partName cannot be empty");
      }
      part.partName = dto.partName.trim();
    }

    if (dto.sku !== undefined) {
      if (!dto.sku.trim()) {
        throw new BadRequestError("sku cannot be empty");
      }
      part.sku = dto.sku.trim().toUpperCase();
    }

    if (dto.description !== undefined) {
      if (!dto.description.trim()) {
        throw new BadRequestError("description cannot be empty");
      }
      part.description = dto.description.trim();
    }

    if (dto.quantity !== undefined) {
      if (dto.quantity < 0) {
        throw new BadRequestError("quantity must be >= 0");
      }
      part.quantity = dto.quantity;
    }

    if (dto.price !== undefined) {
      if (dto.price !== null && dto.price < 0) {
        throw new BadRequestError("price must be >= 0 if provided");
      }
      part.price = dto.price;
    }

    if (dto.brand !== undefined) {
      part.brand = dto.brand?.trim() || null;
    }

    if (dto.state !== undefined) {
      if (!Object.values(PartState).includes(dto.state)) {
        throw new BadRequestError(`Invalid state: ${dto.state}`);
      }
      part.state = dto.state;
    }

    if (dto.type !== undefined) {
      if (!Object.values(PartType).includes(dto.type)) {
        throw new BadRequestError(`Invalid type: ${dto.type}`);
      }
      part.type = dto.type;
    }

    if (dto.isActive !== undefined) {
      part.isActive = dto.isActive;
    }

    return repo.save(part);
  }

  // ── adjustQuantity ─────────────────────────────────────────────────────

  /**
   * Aplica un delta (positivo o negativo) a la cantidad de una parte.
   * Lanza BadRequestError si la cantidad resultante sería negativa.
   *
   * @param id      UUID de la parte
   * @param delta   Número entero; negativo para decrementos
   * @param _reason Texto informativo opcional (reservado para auditoría futura)
   */
  async adjustQuantity(
    id: string,
    delta: number,
    reason?: string,
    actorUserId?: string
  ): Promise<AdjustQuantityResult> {
    if (!Number.isInteger(delta)) {
      throw new BadRequestError("delta must be an integer");
    }

    return AppDataSource.transaction(async (manager) => {
      const partRepo = manager.getRepository(InventoryPart);
      const movementRepo = manager.getRepository(PartMovement);
      const part = await partRepo.findOneBy({ id });
      if (!part) throw new NotFoundError(`InventoryPart ${id}`);

      const newQty = part.quantity + delta;
      if (newQty < 0) {
        throw new BadRequestError("Quantity cannot be negative");
      }

      await partRepo.update({ id: part.id }, { quantity: newQty });

      if (actorUserId) {
        await movementRepo.insert({
          partId: part.id,
          quantity: Math.abs(delta),
          movementType: PartMovementType.ADJUSTMENT,
          fromLocationType: InventoryLocationType.HQ,
          toLocationType: InventoryLocationType.HQ,
          fromUserId: null,
          toUserId: null,
          ticketId: null,
          notes: reason?.trim() || `Manual adjustment delta=${delta}`,
          createdByUserId: actorUserId,
        });
      }

      return { id: part.id, partNumber: part.partNumber, quantity: newQty };
    });
  }

  // ── softDelete ─────────────────────────────────────────────────────────

  async softDelete(id: string): Promise<void> {
    const repo = getInventoryPartRepository();
    const part = await repo.findById(id);
    if (!part) throw new NotFoundError(`InventoryPart ${id}`);

    part.isActive = false;
    await repo.save(part);
  }

  // ── restore ────────────────────────────────────────────────────────────────

  async restore(id: string): Promise<InventoryPart> {
    const repo = getInventoryPartRepository();
    const part = await repo.findById(id);
    if (!part) throw new NotFoundError(`InventoryPart ${id}`);

    if (part.isActive) {
      throw new BadRequestError(`Part is already active`);
    }

    part.isActive = true;
    return repo.save(part);
  }
}

export const inventoryPartService = new InventoryPartService();
