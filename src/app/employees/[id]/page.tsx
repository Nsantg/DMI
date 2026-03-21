import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { initializeDatabase } from "@/lib/database";
import { EmployeeShiftsRepository } from "@/repository/EmployeeShiftsRepository";
import { UserRole } from "@/entity/User";
import EmployeeHeader from "@/components/EmployeeHeader";
import EmployeeShiftHistory from "@/components/EmployeeShiftHistory";
import type { Metadata } from "next";
import ShiftSummaryPanel from "@/components/ShiftSummaryPanel";

// Next.js 15+: params es Promise
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Historial de turnos — ${id}` };
}

export default async function EmployeeDetailPage({ params }: Props) {
  // Next.js 15: await obligatorio
  const { id } = await params;

  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.ADMIN) redirect("/dashboard");

  await initializeDatabase();
  const repo = new EmployeeShiftsRepository();
  const employee = await repo.findEmployeeById(id);

  if (!employee || employee.deleted || employee.role !== UserRole.EMPLOYEE) {
    notFound();
  }

  return (
    <main style={{ padding: "24px", maxWidth: "800px", margin: "0 auto" }}>
      {/* Breadcrumb */}
      <nav style={{ marginBottom: "20px" }}>
        <a
          href="/employees"
          style={{
            color: "#dc2626",
            fontWeight: 500,
            textDecoration: "none",
            fontSize: "14px",
          }}
        >
          ← Employees
        </a>
      </nav>

      <EmployeeHeader
        employee={{
          id: employee.id,
          name: `${employee.name} ${employee.lastName}`.trim(),
          email: employee.email,
          phone: employee.cellphone,
        }}
      />

      <div>
        <h2
          style={{
            fontSize: "16px",
            fontWeight: 700,
            color: "#111",
            marginBottom: "16px",
          }}
        >
          Shift History
        </h2>
        <EmployeeShiftHistory employeeId={id} />
        <ShiftSummaryPanel employeeId={id} />
      </div>
    </main>
  );
}