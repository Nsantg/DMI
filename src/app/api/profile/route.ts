import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { userService } from "@/service/UserService";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    await initializeDatabase();
    const user = await userService.findById(session.user.id);
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    return NextResponse.json({
        name: user.userInfo?.name,
        lastName: user.userInfo?.lastName,
        cellphone: user.userInfo?.cellphone,
        email: user.email,
        role: user.role,
    });
}