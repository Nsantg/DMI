import { NextResponse } from "next/server";

export class UserDeletedError extends Error {
    constructor() {
        super("SESSION_INVALID");
        this.name = "UserDeletedError";
    }
}

export async function assertActiveUser(userId: string): Promise<void> {
    const { initializeDatabase } = await import("./database");
    await initializeDatabase();

    const { getUserRepository } = await import("../repository/UserRepository");
    const repo = getUserRepository();

    const user = await repo.findOne({
        where: { id: userId },
        select: ["id", "deleted"],
    });

    if (!user || user.deleted) {
        throw new UserDeletedError();
    }
}

export function sessionInvalidResponse(): NextResponse {
    return NextResponse.json(
        { error: "Sesión no válida. Por favor inicia sesión nuevamente." },
        { status: 401 }
    );
}