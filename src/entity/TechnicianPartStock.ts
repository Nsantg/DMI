import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { InventoryPart } from "./InventoryPart";
import { User } from "./User";

@Entity("technician_part_stocks")
@Unique("UQ_technician_part_stock", ["partId", "technicianId"])
@Index("IDX_technician_part_stock_part", ["partId"])
@Index("IDX_technician_part_stock_technician", ["technicianId"])
export class TechnicianPartStock {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  partId!: string;

  @ManyToOne(() => InventoryPart, { onDelete: "CASCADE" })
  @JoinColumn({ name: "partId", foreignKeyConstraintName: "FK_technician_part_stocks_part" })
  part?: Relation<InventoryPart>;

  @Column({ type: "uuid" })
  technicianId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "technicianId", foreignKeyConstraintName: "FK_technician_part_stocks_user" })
  technician?: Relation<User>;

  @Column({ type: "integer", default: 0 })
  quantity!: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}