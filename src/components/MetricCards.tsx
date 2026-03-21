"use client";

import { useSession } from "next-auth/react";
import { useDashboardMetrics } from "@/hooks/useDashboardMetrics";

function SkeletonCard({ colored }: { colored?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 lg:p-6 shadow-sm animate-pulse ${colored ? "bg-gray-300" : "bg-white border border-gray-100"}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="h-3 w-24 rounded bg-gray-200" />
        <div className="h-9 w-9 rounded-xl bg-gray-200" />
      </div>
      <div className="h-8 w-12 rounded bg-gray-200 mt-1" />
      <div className="h-3 w-16 rounded bg-gray-200 mt-2" />
    </div>
  );
}

function AdminOnlyCards({ loading, activeOperators, inProgressTickets }: {
  loading: boolean;
  activeOperators: number;
  inProgressTickets: number;
}) {
  const { data: session } = useSession();
  if (session?.user?.role !== "admin") return null;

  if (loading) {
    return (
      <>
        <SkeletonCard />
        <SkeletonCard colored />
      </>
    );
  }

  return (
    <>
      {/* Active Operators */}
      <div className="bg-white rounded-2xl p-4 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-gray-500 font-medium">Active Operators</p>
          <div className="p-2 bg-red-50 rounded-xl">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>
        <p className="text-3xl font-bold text-gray-900">{activeOperators}</p>
        <p className="text-sm text-gray-400 mt-1">employees not deleted</p>
      </div>

      {/* In Progress */}
      <div className="bg-amber-500 rounded-2xl p-4 lg:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-amber-100 font-medium">In Progress</p>
          <div className="p-2 bg-amber-400 rounded-xl">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        <p className="text-3xl font-bold text-white">{inProgressTickets}</p>
        <p className="text-sm text-amber-100 mt-1">active tickets</p>
      </div>
    </>
  );
}

export default function MetricCards() {
  const { data: session } = useSession();
  const { data, loading, error } = useDashboardMetrics();
  const isEmployee = session?.user?.role === "employee";

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 mb-4">
        Failed to load metrics: {error}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <AdminOnlyCards
        loading={loading}
        activeOperators={data?.activeOperators ?? 0}
        inProgressTickets={data?.inProgressTickets ?? 0}
      />

      {/* Active / Today's Tickets */}
      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="bg-white rounded-2xl p-4 lg:p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-500 font-medium">
              {isEmployee ? "Active Tickets" : "Today's Tickets"}
            </p>
            <div className="p-2 bg-red-50 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900">{data?.todayTickets ?? 0}</p>
          <p className="text-sm text-gray-400 mt-1">
            {isEmployee ? "assigned & in progress" : "scheduled for today"}
          </p>
        </div>
      )}

      {/* In Progress (employee) / Completed */}
      {loading ? (
        <SkeletonCard colored />
      ) : isEmployee ? (
        <div className="bg-amber-500 rounded-2xl p-4 lg:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-amber-100 font-medium">In Progress</p>
            <div className="p-2 bg-amber-400 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{data?.inProgressTickets ?? 0}</p>
          <p className="text-sm text-amber-100 mt-1">tickets in progress</p>
        </div>
      ) : (
        <div className="bg-green-600 rounded-2xl p-4 lg:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-green-100 font-medium">Completed</p>
            <div className="p-2 bg-green-500 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{data?.completedTickets ?? 0}</p>
          <p className="text-sm text-green-100 mt-1">tickets completed</p>
        </div>
      )}
    </div>
  );
}