import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { userService } from "@/service/UserService";
import { UserRole } from "@/entity/Role";
import * as bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    if (session.user.role !== UserRole.EMPLOYEE) {
        return NextResponse.json({ error: "No permitido" }, { status: 403 });
    }

    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
        return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
    if (newPassword.length < 6) {
        return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres" }, { status: 400 });
    }

    await initializeDatabase();
    const user = await userService.findById(session.user.id);
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const valid = await userService.validatePassword(user, currentPassword);
    if (!valid) return NextResponse.json({ error: "Contraseña actual incorrecta" }, { status: 400 });

    const hashed = await bcrypt.hash(newPassword, 10);
    await userService.updatePassword(session.user.id, hashed);

    return NextResponse.json({ message: "Contraseña actualizada" });
}