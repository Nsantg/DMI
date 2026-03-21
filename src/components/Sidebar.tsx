"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Package } from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
}

function AdminOnlyLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { data: session } = useSession();
  if (session?.user?.role !== "admin") return null;
  const isActive = pathname.startsWith(item.href);
  return (
      <Link
          href={item.href}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              isActive
                  ? "bg-red-50 text-red-600 border-l-4 border-red-600"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          }`}
      >
        {item.icon}
        {item.name}
      </Link>
  );
}

function EmployeeOnlyLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { data: session } = useSession();
  if (session?.user?.role !== "employee") return null;
  const isActive = pathname.startsWith(item.href);
  return (
      <Link
          href={item.href}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              isActive
                  ? "bg-red-50 text-red-600 border-l-4 border-red-600"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          }`}
      >
        {item.icon}
        {item.name}
      </Link>
  );
}

const publicItems: NavItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1h-2z" />
        </svg>
    ),
  },
];

const adminItems: NavItem[] = [
  {
    name: "Employees",
    href: "/employees",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-4a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
    ),
  },
  {
    name: "Tickets",
    href: "/tickets",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
        </svg>
    ),
  },
  {
    name: "Inventory",
    href: "/inventory",
    icon: <Package className="h-5 w-5" />,
  },
];

const employeeItems: NavItem[] = [
  {
    name: "My Tickets",
    href: "/my-tickets",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
        </svg>
    ),
  },
  {
    name: "My Inventory",
    href: "/my-inventory",
    icon: <Package className="h-5 w-5" />,
  },
];


export default function Sidebar() {
  const pathname = usePathname();

  return (
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-gray-200 shadow-sm">
        {/* Logo */}
        <div className="flex items-center justify-center h-16 border-b border-gray-200 px-4">
          <div className="flex items-center gap-3">
            <img
                src="https://dmi-security.s3.us-east-1.amazonaws.com/dmiSecurityLogo.png"
                alt="DMI Security"
                className="h-8 w-auto"
            />
            <h1 className="text-xl font-bold text-gray-800">
              DMI <span className="text-red-600">Security</span>
            </h1>
          </div>
        </div>

        {/* Navegación */}
        <nav className="flex-1 px-4 py-6 space-y-2">

          {publicItems.map((item) => {
            const isActive = pathname === item.href;
            return (
                <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                            ? "bg-red-50 text-red-600 border-l-4 border-red-600"
                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                >
                  {item.icon}
                  {item.name}
                </Link>
            );
          })}

          {adminItems.map((item) => (
              <AdminOnlyLink key={item.name} item={item} pathname={pathname} />
          ))}

          {/* Items solo para Employee */}
          {employeeItems.map((item) => (
              <EmployeeOnlyLink key={item.name} item={item} pathname={pathname} />
          ))}

        </nav>

          {/* Perfil / Account */}
          <div className="px-4 py-4 border-t border-gray-200">
              <Link
                  href="/profile"
                  className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  My Profile
              </Link>
          </div>
      </aside>
  );
}
