"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import { useSession } from "next-auth/react";
import { notificationsApi, type NotificationItem } from "@/lib/notificationsApi";
import { getSocket } from "@/lib/socket";

const SOUND_INTERVAL_MS = 30_000;

interface NotificationContextValue {
    notifications: NotificationItem[];
    unreadCount: number;
    loading: boolean;
    markRead: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue>({
    notifications: [],
    unreadCount: 0,
    loading: false,
    markRead: async () => {},
});

export function useNotifications() {
    return useContext(NotificationContext);
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const { data: session } = useSession();
    const isEmployee = session?.user?.role === "employee";

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(false);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const soundPlayedRef = useRef(false);

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    const fetchNotifications = useCallback(async () => {
        if (!session?.user || !isEmployee) return;
        try {
            setLoading(true);
            const { items } = await notificationsApi.list();
            setNotifications(items);
        } catch {
        } finally {
            setLoading(false);
        }
    }, [session?.user, isEmployee]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    useEffect(() => {
        if (!session?.user?.id || !isEmployee) return;

        const socket = getSocket(session.user.id);
        const handleConnect = () => {
            fetchNotifications();
        };

        const handleNewNotification = (notif: NotificationItem) => {
            setNotifications((prev) => [notif, ...prev]);
        };

        socket.on("connect", handleConnect);
        socket.on("notification:new", handleNewNotification);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("notification:new", handleNewNotification);
        };
    }, [session?.user?.id, fetchNotifications]);

    const playSound = useCallback(() => {
        if (!audioRef.current) return;
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
    }, []);

    useEffect(() => {
        if (!isEmployee) return;

        if (unreadCount > 0) {
            if (!soundPlayedRef.current) {
                playSound();
                soundPlayedRef.current = true;
            }
            if (!intervalRef.current) {
                intervalRef.current = setInterval(() => {
                    playSound();
                }, SOUND_INTERVAL_MS);
            }
        } else {
            soundPlayedRef.current = false;
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [unreadCount, playSound, isEmployee]);

    const markRead = async (id: string) => {
        await notificationsApi.markRead(id);
        setNotifications((prev) =>
            prev.map((n) =>
                n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
            )
        );
    };

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, loading, markRead }}>
            <audio ref={audioRef} src="/sounds/notification.mp3" preload="auto" />
            {children}
        </NotificationContext.Provider>
    );
}