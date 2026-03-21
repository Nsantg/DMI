import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { notificationService } from "@/service/NotificationService";

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const onlyUnread = searchParams.get("unread") === "true";

    await initializeDatabase();
    const items = await notificationService.getForUser(session.user.id, onlyUnread);

    return NextResponse.json({
        items: items.map((n) => ({
            id: n.id,
            type: "TICKET_ASSIGNED",
            title: n.title,
            message: n.message,
            relatedTicketId: n.relatedTicketId ?? null,
            isRead: n.isRead,
            readAt: n.readAt ?? null,
            createdAt: n.createdAt,
        })),
    });
}