import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    type Relation,
} from "typeorm";
import { User } from "./User";
import { ServiceTicket } from "./ServiceTicket";

@Entity("notifications")
export class Notification {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "uuid" })
    userId!: string;

    @ManyToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user?: Relation<User>;

    @Column({ type: "text" })
    title!: string;

    @Column({ type: "text" })
    message!: string;

    @Column({ type: "uuid", nullable: true })
    relatedTicketId?: string | null;

    @ManyToOne(() => ServiceTicket, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "relatedTicketId" })
    relatedTicket?: Relation<ServiceTicket> | null;

    @Column({ type: "boolean", default: false })
    isRead!: boolean;

    @Column({ type: "timestamptz", nullable: true })
    readAt?: Date | null;

    @CreateDateColumn({ type: "timestamptz" })
    createdAt!: Date;
}