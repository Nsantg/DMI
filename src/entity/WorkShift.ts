import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from "typeorm";
import { User } from "./User";

export enum WorkShiftStatus {
    OPEN = "OPEN",
    CLOSED = "CLOSED",
}

@Entity("work_shifts")
export class WorkShift {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "operator_id" })
    operator!: User;

    @Column({ type: "date" })
    shiftDate!: string;

    @Column({ type: "timestamptz" })
    startedAt!: Date;

    @Column({ type: "double precision" })
    startLat!: number;

    @Column({ type: "double precision" })
    startLng!: number;

    @Column({ type: "double precision", nullable: true })
    startAccuracyM!: number | null;

    @Column({ type: "timestamptz", nullable: true })
    endedAt!: Date | null;

    @Column({ type: "double precision", nullable: true })
    endLat!: number | null;

    @Column({ type: "double precision", nullable: true })
    endLng!: number | null;

    @Column({ type: "double precision", nullable: true })
    endAccuracyM!: number | null;

    @Column({
        type: "enum",
        enum: WorkShiftStatus,
        default: WorkShiftStatus.OPEN,
    })
    status!: WorkShiftStatus;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}