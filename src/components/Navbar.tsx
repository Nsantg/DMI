"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { data: session } = useSession();
  const isEmployee = session?.user?.role === "employee";

  return (
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between h-16 px-4 lg:px-6">
          {/* Logo mobile only */}
          <div className="lg:hidden">
            <h1 className="text-lg font-bold text-gray-800">
              DMI <span className="text-red-600">Security</span>
            </h1>
          </div>

          {/* Empty space on desktop */}
          <div className="hidden lg:block" />

          {/* Right side icons */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            {isEmployee && <NotificationBell />}

            {/* User icon (mobile only) */}
            <Link
                href="/profile"
                className="lg:hidden p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors border border-gray-200"
                aria-label="Profile"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </Link>
          </div>
        </div>
      </header>
  );
}