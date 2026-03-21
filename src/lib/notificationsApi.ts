async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Request failed");
    return data as T;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message: string;
    relatedTicketId: string | null;
    isRead: boolean;
    readAt: string | null;
    createdAt: string;
}

export const notificationsApi = {
    list: (onlyUnread = false) =>
        apiFetch<{ items: NotificationItem[] }>(
            `/api/employee/notifications${onlyUnread ? "?unread=true" : ""}`
        ),

    unreadCount: () =>
        apiFetch<{ count: number }>("/api/employee/notifications/unread-count"),

    markRead: (id: string) =>
        apiFetch<{ ok: boolean }>(`/api/employee/notifications/${id}/read`, {
            method: "PATCH",
        }),
};