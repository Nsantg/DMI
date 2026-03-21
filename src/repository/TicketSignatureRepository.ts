import { AppDataSource } from "../lib/database";
import { TicketSignature, SignerType } from "../entity/TicketSignature";
import { IsNull } from "typeorm";

export interface SaveSignatureDTO {
    ticketId: string;
    signerType: SignerType;
    technicianId: string | null;
    signature: string;
}

export function getTicketSignatureRepository() {
    return AppDataSource.getRepository(TicketSignature).extend({

        async findByTicketId(ticketId: string): Promise<TicketSignature[]> {
            return this.createQueryBuilder("sig")
                .where("sig.ticketId = :ticketId", { ticketId })
                .orderBy("sig.signedAt", "ASC")
                .getMany();
        },

        async saveSignature(dto: SaveSignatureDTO): Promise<TicketSignature> {
            const repo = AppDataSource.getRepository(TicketSignature);

            // Si ya existe una firma para este ticket + signerType + technicianId, la sobreescribe
            // IMPORTANTE: TypeORM no acepta null en FindOptionsWhere, usar IsNull()
            const existing = await repo.findOne({
                where: {
                    ticketId: dto.ticketId,
                    signerType: dto.signerType,
                    technicianId: dto.technicianId ?? IsNull(),
                },
            });

            if (existing) {
                existing.signature = dto.signature;
                return repo.save(existing);
            }

            return repo.save(repo.create(dto));
        },
    });
}