import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(userId: string): Socket {
    if (!socket) {
        socket = io({
            path: "/api/socket",
            auth: { userId },
            reconnection: true,
            reconnectionAttempts: Infinity,
            transports: ["websocket"],
        });
    }
    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}