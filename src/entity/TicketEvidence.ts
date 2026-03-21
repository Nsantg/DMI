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

@Entity("ticket_evidences")
@Index("IDX_ticket_evidences_ticket", ["ticketId"])
@Index("IDX_ticket_evidences_uploaded_by", ["uploadedByUserId"])
@Index("IDX_ticket_evidences_s3_key", ["s3Key"], { unique: true })
export class TicketEvidence {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  ticketId!: string;

  @ManyToOne(() => ServiceTicket, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ticketId", foreignKeyConstraintName: "FK_ticket_evidences_ticket" })
  ticket?: Relation<ServiceTicket>;

  @Column({ type: "uuid" })
  uploadedByUserId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "uploadedByUserId", foreignKeyConstraintName: "FK_ticket_evidences_user" })
  uploadedByUser?: Relation<User>;

  @Column({ type: "text" })
  s3Key!: string;

  @Column({ type: "text" })
  originalFileName!: string;

  @Column({ type: "varchar", length: 120 })
  mimeType!: string;

  @Column({ type: "integer" })
  fileSize!: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}