import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from "typeorm";

export enum PartState {
  NEW = "NEW",
  USED = "USED",
}

export enum PartType {
  FIRE = "FIRE",
  BURGLAR = "BURGLAR",
  CCTV = "CCTV",
  ACCESS = "ACCESS",
  SOUND = "SOUND",
  OTHER = "OTHER",
}

@Entity("inventory_parts")
export class InventoryPart {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "text", unique: true })
  partNumber!: string;

  @Column({ type: "text" })
  partName!: string;

  @Column({ type: "text" })
  sku!: string;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "int", default: 0 })
  quantity!: number;

  @Column({ type: "numeric", precision: 10, scale: 2, nullable: true })
  price?: number | null;

  @Column({ type: "text", nullable: true })
  brand?: string | null;

  @Column({
    type: "enum",
    enum: PartState,
  })
  state!: PartState;

  @Column({
    type: "enum",
    enum: PartType,
  })
  type!: PartType;

  @Column({ type: "boolean", default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;

  // ── Normalización ──────────────────────────────────────────────────────

  @BeforeInsert()
  @BeforeUpdate()
  normalizeFields() {
    if (this.partNumber) {
      this.partNumber = this.partNumber.trim().toUpperCase();
    }
    if (this.sku) {
      this.sku = this.sku.trim().toUpperCase();
    }
    if (this.partName) {
      this.partName = this.partName.trim();
    }
  }

  // ── Validaciones de dominio ────────────────────────────────────────────

  @BeforeInsert()
  @BeforeUpdate()
  validateConstraints() {
    if (this.quantity < 0) {
      throw new Error("quantity must be >= 0");
    }
    if (this.price != null && this.price < 0) {
      throw new Error("price must be >= 0 if provided");
    }
  }
}
