import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { InventoryPart } from "./InventoryPart";
import { User } from "./User";
import { ServiceTicket } from "./ServiceTicket";

export enum InventoryLocationType {
  HQ = "HQ",
  TECHNICIAN = "TECHNICIAN",
  CONSUMED = "CONSUMED",
}

export enum PartMovementType {
  INBOUND_HQ = "INBOUND_HQ",
  ASSIGN_TO_TECH = "ASSIGN_TO_TECH",
  RETURN_TO_HQ = "RETURN_TO_HQ",
  CONSUME_ON_TICKET = "CONSUME_ON_TICKET",
  ADJUSTMENT = "ADJUSTMENT",
}

@Entity("part_movements")
@Index("IDX_part_movement_part", ["partId"])
@Index("IDX_part_movement_type", ["movementType"])
@Index("IDX_part_movement_from_user", ["fromUserId"])
@Index("IDX_part_movement_to_user", ["toUserId"])
@Index("IDX_part_movement_ticket", ["ticketId"])
@Index("IDX_part_movement_created_at", ["createdAt"])
export class PartMovement {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  partId!: string;

  @ManyToOne(() => InventoryPart, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "partId", foreignKeyConstraintName: "FK_part_movements_part" })
  part?: Relation<InventoryPart>;

  @Column({ type: "integer" })
  quantity!: number;

  @Column({ type: "enum", enum: PartMovementType })
  movementType!: PartMovementType;

  @Column({ type: "enum", enum: InventoryLocationType })
  fromLocationType!: InventoryLocationType;

  @Column({ type: "enum", enum: InventoryLocationType })
  toLocationType!: InventoryLocationType;

  @Column({ type: "uuid", nullable: true })
  fromUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "fromUserId", foreignKeyConstraintName: "FK_part_movements_from_user" })
  fromUser?: Relation<User> | null;

  @Column({ type: "uuid", nullable: true })
  toUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "toUserId", foreignKeyConstraintName: "FK_part_movements_to_user" })
  toUser?: Relation<User> | null;

  @Column({ type: "uuid", nullable: true })
  ticketId!: string | null;

  @ManyToOne(() => ServiceTicket, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "ticketId", foreignKeyConstraintName: "FK_part_movements_ticket" })
  ticket?: Relation<ServiceTicket> | null;

  @Column({ type: "text", nullable: true })
  notes!: string | null;

  @Column({ type: "uuid" })
  createdByUserId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "createdByUserId", foreignKeyConstraintName: "FK_part_movements_created_by_user" })
  createdByUser?: Relation<User>;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}