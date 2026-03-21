import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { ServiceTicket } from "./ServiceTicket";
import { User } from "./User";

@Entity("ticket_progress")
@Unique("UQ_ticket_progress_ticket_employee", ["ticketId", "employeeId"])
@Index("IDX_ticket_progress_ticketId", ["ticketId"])
@Index("IDX_ticket_progress_employeeId", ["employeeId"])
export class TicketProgress {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  ticketId!: string;

  @ManyToOne(() => ServiceTicket, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ticketId", foreignKeyConstraintName: "FK_ticket_progress_ticket" })
  ticket?: Relation<ServiceTicket>;

  @Column({ type: "uuid" })
  employeeId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "employeeId", foreignKeyConstraintName: "FK_ticket_progress_employee" })
  employee?: Relation<User>;

  @Column({ type: "timestamptz", nullable: true })
  leftToJobAt!: Date | null;

  @Column({ type: "double precision", nullable: true })
  leftToJobLat!: number | null;

  @Column({ type: "double precision", nullable: true })
  leftToJobLng!: number | null;

  @Column({ type: "double precision", nullable: true })
  leftToJobAccuracyM!: number | null;

  @Column({ type: "timestamptz", nullable: true })
  arrivedAtSiteAt!: Date | null;

  @Column({ type: "double precision", nullable: true })
  arrivedAtSiteLat!: number | null;

  @Column({ type: "double precision", nullable: true })
  arrivedAtSiteLng!: number | null;

  @Column({ type: "double precision", nullable: true })
  arrivedAtSiteAccuracyM!: number | null;

  @Column({ type: "timestamptz", nullable: true })
  jobStartedAt!: Date | null;

  @Column({ type: "double precision", nullable: true })
  jobStartedLat!: number | null;

  @Column({ type: "double precision", nullable: true })
  jobStartedLng!: number | null;

  @Column({ type: "double precision", nullable: true })
  jobStartedAccuracyM!: number | null;

  @Column({ type: "timestamptz", nullable: true })
  jobCompletedAt!: Date | null;

  @Column({ type: "double precision", nullable: true })
  jobCompletedLat!: number | null;

  @Column({ type: "double precision", nullable: true })
  jobCompletedLng!: number | null;

  @Column({ type: "double precision", nullable: true })
  jobCompletedAccuracyM!: number | null;

  @Column({ type: "integer", nullable: true })
  travelDurationSeconds!: number | null;

  @Column({ type: "integer", nullable: true })
  workDurationSeconds!: number | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}