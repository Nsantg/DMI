import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
  type Relation,
} from "typeorm";
import { User } from "./User";

@Entity("ticket_assignments")
@Unique("UQ_ticket_technician", ["ticketId", "technicianId"])
export class TicketAssignment {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  // Solo guardamos el FK como columna simple, sin relación ORM hacia ServiceTicket
  // Esto rompe el ciclo circular sin perder funcionalidad
  @Column({ type: "uuid" })
  ticketId!: string;

  @Column({ type: "uuid" })
  technicianId!: string;

  @ManyToOne(() => User, { eager: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "technicianId" })
  technician!: Relation<User>;

  @Column({ type: "uuid" })
  assignedByAdminId!: string;

  @ManyToOne(() => User, { eager: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "assignedByAdminId" })
  assignedByAdmin!: Relation<User>;

  @CreateDateColumn({ type: "timestamptz" })
  assignedAt!: Date;

  @Column({ type: "boolean", default: false })
  isPrimary!: boolean;
}