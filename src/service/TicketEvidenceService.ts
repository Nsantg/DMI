import { randomUUID } from "crypto";
import { AppDataSource } from "@/lib/database";
import { TicketEvidence } from "@/entity/TicketEvidence";
import { TicketAssignment } from "@/entity/TicketAssignment";
import { ServiceTicket } from "@/entity/ServiceTicket";
import { UserRole } from "@/entity/Role";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/AppError";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createS3Client, getS3Settings } from "@/lib/s3";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 8 * 1024 * 1024;

export class TicketEvidenceService {
  private async ensureTicketAccess(ticketId: string, userId: string, role: UserRole) {
    const ticketExists = await AppDataSource.getRepository(ServiceTicket).exist({
      where: { id: ticketId },
    });
    if (!ticketExists) throw new NotFoundError(`Ticket ${ticketId}`);

    if (role === UserRole.ADMIN) return;

    const assigned = await AppDataSource.getRepository(TicketAssignment).exist({
      where: { ticketId, technicianId: userId },
    });
    if (!assigned) throw new ForbiddenError("You are not assigned to this ticket");
  }

  private validateImage(contentType: string, fileSize: number) {
    if (!ALLOWED_MIME.has(contentType)) {
      throw new BadRequestError("Only JPEG, PNG or WEBP files are allowed");
    }
    if (!Number.isInteger(fileSize) || fileSize <= 0) {
      throw new BadRequestError("fileSize must be a positive integer");
    }
    if (fileSize > MAX_FILE_SIZE) {
      throw new BadRequestError("File exceeds max size of 8MB");
    }
  }

  private extFromMime(contentType: string): string {
    if (contentType === "image/jpeg") return "jpg";
    if (contentType === "image/png") return "png";
    if (contentType === "image/webp") return "webp";
    return "bin";
  }

  async createUploadPresign(
    ticketId: string,
    userId: string,
    role: UserRole,
    dto: { fileName: string; contentType: string; fileSize: number }
  ) {
    await this.ensureTicketAccess(ticketId, userId, role);
    this.validateImage(dto.contentType, dto.fileSize);
    const s3 = createS3Client();
    const settings = getS3Settings();

    const ext = this.extFromMime(dto.contentType);
    const key = `${settings.prefix}/${ticketId}/evidences/${userId}/${Date.now()}-${randomUUID()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: settings.bucket,
      Key: key,
      ContentType: dto.contentType,
    });
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return { uploadUrl, key, expiresIn: 300 };
  }

  async registerEvidence(
    ticketId: string,
    userId: string,
    role: UserRole,
    dto: {
      key: string;
      originalFileName: string;
      mimeType: string;
      fileSize: number;
    }
  ) {
    await this.ensureTicketAccess(ticketId, userId, role);
    this.validateImage(dto.mimeType, dto.fileSize);
    const settings = getS3Settings();
    if (!dto.key?.startsWith(`${settings.prefix}/${ticketId}/evidences/`)) {
      throw new BadRequestError("Invalid S3 key for this ticket");
    }
    if (!dto.originalFileName?.trim()) {
      throw new BadRequestError("originalFileName is required");
    }

    const repo = AppDataSource.getRepository(TicketEvidence);
    const existing = await repo.findOneBy({ s3Key: dto.key });
    if (existing) return existing;

    const evidence = repo.create({
      ticketId,
      uploadedByUserId: userId,
      s3Key: dto.key,
      originalFileName: dto.originalFileName.trim(),
      mimeType: dto.mimeType,
      fileSize: dto.fileSize,
    });
    return repo.save(evidence);
  }

  async listByTicket(ticketId: string, userId: string, role: UserRole) {
    await this.ensureTicketAccess(ticketId, userId, role);
    const s3 = createS3Client();
    const settings = getS3Settings();
    const items = await AppDataSource.getRepository(TicketEvidence).find({
      where: { ticketId },
      order: { createdAt: "DESC" },
    });

    const withUrls = await Promise.all(
      items.map(async (item) => {
        const viewUrl = await getSignedUrl(
          s3,
          new GetObjectCommand({
            Bucket: settings.bucket,
            Key: item.s3Key,
          }),
          { expiresIn: 3600 }
        );
        return {
          id: item.id,
          ticketId: item.ticketId,
          uploadedByUserId: item.uploadedByUserId,
          originalFileName: item.originalFileName,
          mimeType: item.mimeType,
          fileSize: item.fileSize,
          createdAt: item.createdAt,
          viewUrl,
        };
      })
    );
    return withUrls;
  }
}

export const ticketEvidenceService = new TicketEvidenceService();
