import { getTicketSignatureRepository } from "../repository/TicketSignatureRepository";
import { getTicketRepository } from "../repository/TicketRepository";
import { TicketSignature, SignerType } from "../entity/TicketSignature";
import { BadRequestError, NotFoundError } from "../lib/AppError";
import { AppDataSource } from "../lib/database";
import { User } from "../entity/User";

export interface CreateSignatureDTO {
    signerType: SignerType;
    technicianId?: string | null;
    signature: string;
}

export class TicketSignatureService {

    async getSignatures(ticketId: string): Promise<TicketSignature[]> {
        const ticket = await getTicketRepository().findOneBy({ id: ticketId });
        if (!ticket) throw new NotFoundError(`Ticket ${ticketId} not found`);

        return getTicketSignatureRepository().findByTicketId(ticketId);
    }

    async saveSignature(ticketId: string, dto: CreateSignatureDTO): Promise<TicketSignature> {
        // Verifica que el ticket existe
        const ticket = await getTicketRepository().findOneBy({ id: ticketId });
        if (!ticket) throw new NotFoundError(`Ticket ${ticketId} not found`);

        // Validaciones de signerType
        if (!dto.signerType || !Object.values(SignerType).includes(dto.signerType)) {
            throw new BadRequestError(`signerType must be one of: ${Object.values(SignerType).join(", ")}`);
        }

        if (dto.signerType === SignerType.TECH && !dto.technicianId) {
            throw new BadRequestError("technicianId is required when signerType is 'tech'");
        }

        if (dto.signerType === SignerType.CUSTOMER && dto.technicianId) {
            throw new BadRequestError("technicianId must not be provided when signerType is 'customer'");
        }

        // FIX Haiku: Validar que el technicianId exista en BD antes de guardar
        // Evita FK constraint error (500) devolviendo un 404 claro
        if (dto.signerType === SignerType.TECH && dto.technicianId) {
            const tech = await AppDataSource.getRepository(User).findOneBy({
                id: dto.technicianId,
            });
            if (!tech) throw new NotFoundError(`Technician ${dto.technicianId} not found`);
        }

        if (!dto.signature?.trim()) {
            throw new BadRequestError("signature (Base64) is required");
        }

        if (!dto.signature.startsWith("data:image/")) {
            throw new BadRequestError("signature must be a valid Base64 image string");
        }

        return getTicketSignatureRepository().saveSignature({
            ticketId,
            signerType: dto.signerType,
            technicianId: dto.signerType === SignerType.TECH ? dto.technicianId! : null,
            signature: dto.signature,
        });
    }
}

export const ticketSignatureService = new TicketSignatureService();