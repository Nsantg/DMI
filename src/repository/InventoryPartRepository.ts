import { AppDataSource } from "../lib/database";
import { InventoryPart, PartState, PartType } from "../entity/InventoryPart";

// ── Tipos públicos ─────────────────────────────────────────────────────────────

export interface InventoryPartFilters {
  q?: string;
  type?: PartType;
  state?: PartState;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface PaginatedInventoryParts {
  items: InventoryPart[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

// ── Factory ────────────────────────────────────────────────────────────────────

export function getInventoryPartRepository() {
  return AppDataSource.getRepository(InventoryPart).extend({

    /**
     * Listado paginado con filtros opcionales.
     *  - q      → ILIKE en partName, sku, partNumber, description y brand
     *  - type   → filtro exacto por PartType
     *  - state  → filtro exacto por PartState
     *  - isActive → default true
     */
    async findAllPaginated(
      filters: InventoryPartFilters
    ): Promise<PaginatedInventoryParts> {
      const page  = Math.max(1, filters.page  ?? 1);
      const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
      const skip  = (page - 1) * limit;

      // isActive es true por defecto cuando no se especifica
      const isActive = filters.isActive ?? true;

      const qb = this.createQueryBuilder("part")
        .where("part.isActive = :isActive", { isActive })
        .orderBy("part.partName", "ASC")
        .addOrderBy("part.partNumber", "ASC")
        .skip(skip)
        .take(limit);

      if (filters.q) {
        const term = `%${filters.q.trim()}%`;
        qb.andWhere(
          "(part.partName ILIKE :term OR part.sku ILIKE :term OR part.partNumber ILIKE :term OR part.description ILIKE :term OR part.brand ILIKE :term)",
          { term }
        );
      }

      if (filters.type) {
        qb.andWhere("part.type = :type", { type: filters.type });
      }

      if (filters.state) {
        qb.andWhere("part.state = :state", { state: filters.state });
      }

      const [items, totalItems] = await qb.getManyAndCount();

      return {
        items,
        pagination: {
          page,
          limit,
          totalItems,
          totalPages: Math.ceil(totalItems / limit),
        },
      };
    },

    /**
     * Busca una parte por UUID; retorna null si no existe.
     */
    async findById(id: string): Promise<InventoryPart | null> {
      return this.findOneBy({ id });
    },

    /**
     * Comprueba si ya existe un partNumber (case-insensitive, normalizado).
     * Acepta un excludeId para ignorar el registro propio en ediciones.
     */
    async existsByPartNumber(
      partNumber: string,
      excludeId?: string
    ): Promise<boolean> {
      const normalized = partNumber.trim().toUpperCase();

      const qb = this.createQueryBuilder("part")
        .where("UPPER(part.partNumber) = :pn", { pn: normalized });

      if (excludeId) {
        qb.andWhere("part.id != :excludeId", { excludeId });
      }

      const count = await qb.getCount();
      return count > 0;
    },
  });
}
