import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    Index,
} from "typeorm";

export enum SignerType {
    CUSTOMER = "customer",
    TECH = "tech",
}

@Entity("ticket_signatures")
@Index("IDX_ticket_signatures_ticketId", ["ticketId"])
@Index("IDX_ticket_signatures_signerType", ["signerType"])
export class TicketSignature {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "uuid" })
    ticketId!: string;

    @Column({
        type: "enum",
        enum: SignerType,
    })
    signerType!: SignerType;

    // Solo presente cuando signerType = 'tech', null si es cliente
    @Column({ type: "uuid", nullable: true })
    technicianId!: string | null;

    // Firma en Base64 capturada desde el canvas HTML
    @Column({ type: "text" })
    signature!: string;

    @CreateDateColumn({ type: "timestamptz" })
    signedAt!: Date;
}