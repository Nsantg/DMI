import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { User } from "./User";

export enum TicketStatus {
  OPEN = "OPEN",
  ASSIGNED = "ASSIGNED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELED = "CANCELED",
}

export enum ServiceReportType {
  BILLABLE = "BILLABLE",
  FULL_WARRANTY = "FULL_WARRANTY",
  EXTENDED_WARRANTY = "EXTENDED_WARRANTY",
  MATERIAL_WARRANTY_ONLY = "MATERIAL_WARRANTY_ONLY",
  LABOR_WARRANTY_ONLY = "LABOR_WARRANTY_ONLY",
  OTHER = "OTHER",
}

@Entity("service_tickets")
export class ServiceTicket {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "text" })
  customerName!: string;

  @Column({ type: "timestamptz" })
  scheduledAt!: Date;

  @Column({ type: "enum", enum: TicketStatus, default: TicketStatus.OPEN })
  status!: TicketStatus;

  @Column({ type: "varchar", length: 255, nullable: true })
  accountNumber?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  system?: string | null;

  @Column({ type: "enum", enum: ServiceReportType, nullable: true })
  serviceReportType?: ServiceReportType | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  address?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  panel?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  model?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  requestedBy?: string | null;

  @Column({ type: "varchar", length: 50, nullable: true })
  phoneNumber?: string | null;

  @Column({ type: "varchar", length: 50, nullable: true })
  cellphoneNumber?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  panelLocation?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  acAdapterLocation?: string | null;

  @Column({ type: "text", nullable: true })
  reasonForCall?: string | null;

  @Column({ type: "text", nullable: true })
  correctiveAction?: string | null;

  @Column({ type: "text", nullable: true })
  notes?: string | null;

  @Column({ type: "boolean", default: false })
  fireAlarmInspectionEnabled!: boolean;
  fireAlarmInspection?: import("./FireAlarmInspection").FireAlarmInspection | null;

  @Column({ type: "uuid" })
  createdByAdminId!: string;

  @ManyToOne(() => User, { eager: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "createdByAdminId" })
  createdByAdmin!: Relation<User>;

  // assignments se mapean via leftJoinAndMapMany en el repository
  // No usamos @OneToMany para evitar la referencia circular con TicketAssignment
  assignments?: import("./TicketAssignment").TicketAssignment[];
  technicianCount?: number;
  technicianNames?: string[];
  /** Fecha de asignación al técnico autenticado (campo virtual, solo presente en queries de employee) */
  assignedAt?: Date | null;

  // signatures se mapean via leftJoinAndMapMany en el repository (igual que assignments)
  signatures?: import("./TicketSignature").TicketSignature[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}