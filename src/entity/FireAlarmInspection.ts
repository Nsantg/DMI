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
import { ServiceTicket } from "./ServiceTicket";

export enum InitiationDeviceType {
  SMOKE_DETECTOR = "SMOKE_DETECTOR",
  HEAT_DETECTOR = "HEAT_DETECTOR",
  PULLSTATION = "PULLSTATION",
  CO_DETECTOR = "CO_DETECTOR",
  SPRINKLER_SYSTEM = "SPRINKLER_SYSTEM",
  OTHER = "OTHER",
}

export enum AnnunciatingDeviceType {
  KEYPAD = "KEYPAD",
  HORNSTROBE = "HORNSTROBE",
  STROBE = "STROBE",
  OTHER = "OTHER",
}

export enum NacsSystemState {
  NORMAL_CONNECTED = "NORMAL_CONNECTED",
  NOT_NORMAL_OR_DISCONNECTED = "NOT_NORMAL_OR_DISCONNECTED",
}

@Entity("fire_alarm_inspections")
@Unique("UQ_fire_alarm_inspections_ticket", ["ticketId"])
@Index("IDX_fire_alarm_inspections_ticketId", ["ticketId"])
export class FireAlarmInspection {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  ticketId!: string;

  @ManyToOne(() => ServiceTicket, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ticketId", foreignKeyConstraintName: "FK_fire_alarm_inspections_ticket" })
  ticket?: Relation<ServiceTicket>;

  @Column({ type: "boolean" })
  systemInTest!: boolean;

  @Column({ type: "integer" })
  techniciansOnTest!: number;

  @Column({ type: "text" })
  visualInspectionNotes!: string;

  @Column({ type: "date" })
  batteryStickerDate!: string;

  @Column({ type: "enum", enum: InitiationDeviceType })
  initiationDeviceType!: InitiationDeviceType;

  @Column({ type: "integer" })
  initiationDeviceCount!: number;

  @Column({ type: "enum", enum: AnnunciatingDeviceType })
  annunciatingDeviceType!: AnnunciatingDeviceType;

  @Column({ type: "integer" })
  annunciatingDeviceCount!: number;

  @Column({ type: "enum", enum: NacsSystemState })
  nacsSystemState!: NacsSystemState;

  @Column({ type: "text" })
  nacsComments!: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}