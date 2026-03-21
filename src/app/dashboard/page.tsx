import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { UserRole } from "@/entity/User";
import MetricCards from "@/components/MetricCards";
import TrabajosDelDia from "@/components/TrabajosDelDia";
import ShiftTracker from "@/components/ShiftTracker";
import EmployeeAssignedTickets from "@/components/EmployeeAssignedTickets";

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const userName = session.user?.name || "Admin";
  const isEmployee = session.user?.role === UserRole.EMPLOYEE;

    return (
    <div>
      {/* Welcome message */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          Welcome, <span className="text-red-600">{userName}</span>
        </h1>
        <p className="text-gray-500 mt-1">
          Here is today's operations summary
        </p>
      </div>

        {isEmployee && <ShiftTracker />}
        {isEmployee && <EmployeeAssignedTickets />}

      {/* Metric cards */}
      <MetricCards />

      {/* Today's Jobs */}
      <TrabajosDelDia />
    </div>
  );
}
