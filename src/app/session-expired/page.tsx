"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";

export default function SessionExpiredPage() {
    useEffect(() => {
        signOut({ callbackUrl: "/login?reason=session_expired" });
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
                <p className="text-gray-600 text-lg">
                    Sesión no válida. Redirigiendo al inicio de sesión...
                </p>
            </div>
        </div>
    );
}