"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Package } from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
}

function AdminLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { data: session } = useSession();
  if (session?.user?.role !== "admin") return null;
  const isActive = pathname.startsWith(item.href);
  return (
    <Link
      href={item.href}
      className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium transition-colors min-w-0 flex-1 ${
        isActive ? "text-red-600" : "text-gray-500 hover:text-gray-700"
      }`}
    >
      {item.icon}
      <span className="truncate w-full text-center">{item.name}</span>
    </Link>
  );
}

function EmployeeLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { data: session } = useSession();
  if (session?.user?.role !== "employee") return null;
  const isActive = pathname.startsWith(item.href);
  return (
      <Link
          href={item.href}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium transition-colors min-w-0 flex-1 ${
              isActive ? "text-red-600" : "text-gray-500 hover:text-gray-700"
          }`}
      >
        {item.icon}
        <span className="truncate w-full text-center">{item.name}</span>
      </Link>
  );
}

const employeeItems: NavItem[] = [
  {
    name: "My Tickets",
    href: "/my-tickets",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
        </svg>
    ),
  },
  {
    name: "My Inv",
    href: "/my-inventory",
    icon: <Package className="h-5 w-5 shrink-0" />,
  },
];

const publicItems: NavItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

const adminItems: NavItem[] = [
  {
    name: "Employees",
    href: "/employees",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-4a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    name: "Tickets",
    href: "/tickets",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
      </svg>
    ),
  },
  {
    name: "Inventory",
    href: "/inventory",
    icon: <Package className="h-5 w-5 shrink-0" />,
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="flex items-center w-full py-1">
        {publicItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium transition-colors min-w-0 flex-1 ${
                isActive ? "text-red-600" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {item.icon}
              <span className="truncate w-full text-center">{item.name}</span>
            </Link>
          );
        })}

        {adminItems.map((item) => (
          <AdminLink key={item.name} item={item} pathname={pathname} />
        ))}
        {employeeItems.map((item) => (
            <EmployeeLink key={item.name} item={item} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
