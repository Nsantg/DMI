import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { notificationService } from "@/service/NotificationService";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await initializeDatabase();
    const count = await notificationService.countUnread(session.user.id);

    return NextResponse.json({ count });
}