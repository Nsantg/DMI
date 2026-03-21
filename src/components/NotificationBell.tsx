"use client";

import { useState } from "react";
import Link from "next/link";
import { useNotifications } from "@/context/NotificationContext";

export default function NotificationBell() {
    const { notifications, unreadCount, loading, markRead } = useNotifications();
    const [open, setOpen] = useState(false);

    return (
        <div className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                className="relative p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                aria-label="Notifications"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                </svg>
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
                )}
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                            <span className="font-semibold text-gray-800 text-sm">Notifications</span>
                            {unreadCount > 0 && (
                                <span className="text-xs text-red-500 font-medium">{unreadCount} unread</span>
                            )}
                        </div>

                        <div className="overflow-y-auto max-h-80">
                            {loading ? (
                                <p className="text-center text-sm text-gray-400 py-6">Loading…</p>
                            ) : notifications.length === 0 ? (
                                <p className="text-center text-sm text-gray-400 py-6">No notifications</p>
                            ) : (
                                notifications.map((n) => (
                                    <div
                                        key={n.id}
                                        className={`px-4 py-3 border-b border-gray-50 ${!n.isRead ? "bg-red-50" : "bg-white"}`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-800 truncate">{n.title}</p>
                                                <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    {new Date(n.createdAt).toLocaleString()}
                                                </p>
                                                {n.relatedTicketId && (
                                                    <Link
                                                        href={`/my-tickets/${n.relatedTicketId}`}
                                                        className="text-xs text-blue-500 hover:underline mt-1 inline-block"
                                                        onClick={() => setOpen(false)}
                                                    >
                                                        View ticket →
                                                    </Link>
                                                )}
                                            </div>
                                            {!n.isRead && (
                                                <button
                                                    onClick={() => markRead(n.id)}
                                                    className="shrink-0 text-xs text-blue-600 hover:text-blue-800 font-medium whitespace-nowrap"
                                                >
                                                    Mark as read
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
