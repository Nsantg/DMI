import { AppDataSource } from "@/lib/database";
import { Notification } from "@/entity/Notification";

export class NotificationService {
    private get repo() {
        return AppDataSource.getRepository(Notification);
    }

    async createForUser(params: {
        userId: string;
        title: string;
        message: string;
        relatedTicketId?: string;
    }): Promise<Notification> {
        const notif = this.repo.create({
            userId: params.userId,
            title: params.title,
            message: params.message,
            relatedTicketId: params.relatedTicketId ?? null,
            isRead: false,
        });
        return this.repo.save(notif);
    }

    async getForUser(userId: string, onlyUnread = false): Promise<Notification[]> {
        const qb = this.repo
            .createQueryBuilder("n")
            .where("n.userId = :userId", { userId })
            .orderBy("n.createdAt", "DESC");

        if (onlyUnread) {
            qb.andWhere("n.isRead = false");
        }

        return qb.getMany();
    }

    async countUnread(userId: string): Promise<number> {
        return this.repo.count({ where: { userId, isRead: false } });
    }

    async markAsRead(notificationId: string, userId: string): Promise<Notification | null> {
        const notif = await this.repo.findOneBy({ id: notificationId, userId });
        if (!notif) return null;

        if (!notif.isRead) {
            notif.isRead = true;
            notif.readAt = new Date();
            await this.repo.save(notif);
        }

        return notif;
    }
}

export const notificationService = new NotificationService();