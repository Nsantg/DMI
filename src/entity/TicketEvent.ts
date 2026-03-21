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
import { ServiceTicket } from "./ServiceTicket";
import { User } from "./User";

export enum TicketEventType {
  LEFT_TO_JOB = "LEFT_TO_JOB",
  ARRIVED_AT_SITE = "ARRIVED_AT_SITE",
  JOB_STARTED = "JOB_STARTED",
  JOB_COMPLETED = "JOB_COMPLETED",
}

@Entity("ticket_events")
@Index("IDX_ticket_events_ticketId", ["ticketId"])
@Index("IDX_ticket_events_employeeId", ["employeeId"])
@Index("IDX_ticket_events_eventType", ["eventType"])
@Index("IDX_ticket_events_eventAt", ["eventAt"])
export class TicketEvent {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  ticketId!: string;

  @ManyToOne(() => ServiceTicket, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ticketId", foreignKeyConstraintName: "FK_ticket_events_ticket" })
  ticket?: Relation<ServiceTicket>;

  @Column({ type: "uuid" })
  employeeId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "employeeId", foreignKeyConstraintName: "FK_ticket_events_employee" })
  employee?: Relation<User>;

  @Column({
    type: "enum",
    enum: TicketEventType,
  })
  eventType!: TicketEventType;

  @Column({ type: "timestamptz" })
  eventAt!: Date;

  @Column({ type: "double precision" })
  lat!: number;

  @Column({ type: "double precision" })
  lng!: number;

  @Column({ type: "double precision", nullable: true })
  accuracyM!: number | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}