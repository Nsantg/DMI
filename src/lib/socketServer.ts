import type { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";

declare global {
    var __socketIO: SocketIOServer | undefined;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
    if (global.__socketIO) return global.__socketIO;

    const clientUrl = process.env.NEXTAUTH_URL;
    if (!clientUrl) throw new Error("NEXTAUTH_URL is not defined in environment variables");

    global.__socketIO = new SocketIOServer(httpServer, {
        path: "/api/socket",
        cors: {
            origin: clientUrl,
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    global.__socketIO.on("connection", (socket) => {
        const userId = socket.handshake.auth?.userId as string | undefined;
        if (userId) {
            socket.join(`user:${userId}`);
            console.log(`[Socket.IO] User ${userId} connected → joined room user:${userId}`);
        }

        socket.on("disconnect", () => {
            console.log(`[Socket.IO] Socket ${socket.id} disconnected`);
        });
    });

    return global.__socketIO;
}

export function getSocketServer(): SocketIOServer | null {
    return global.__socketIO ?? null;
}