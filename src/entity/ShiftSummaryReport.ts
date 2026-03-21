import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from "typeorm";
import { User } from "./User";

export interface ShiftSummaryEntry {
    shiftId: string;
    startedAt: string;
    endedAt: string;
    originalDurationSeconds: number;
    adjustedDurationSeconds: number;
}

@Entity("shift_summary_reports")
export class ShiftSummaryReport {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "employee_id" })
    employee!: User;

    @Column({ type: "date" })
    fromDate!: string;

    @Column({ type: "date" })
    toDate!: string;

    @Column({ type: "jsonb" })
    entries!: ShiftSummaryEntry[];

    @Column({ type: "double precision" })
    totalAdjustedSeconds!: number;

    @Column({ type: "double precision" })
    hourlyRate!: number;

    @Column({ type: "double precision" })
    totalPayment!: number;

    @ManyToOne(() => User, { nullable: false })
    @JoinColumn({ name: "created_by_id" })
    createdBy!: User;

    @CreateDateColumn()
    createdAt!: Date;
}