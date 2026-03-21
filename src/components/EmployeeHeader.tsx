"use client";

import type { EmployeeSummaryDTO } from "@/service/EmployeeShiftsService";

interface Props {
  employee: EmployeeSummaryDTO;
}

export default function EmployeeHeader({ employee }: Props) {
  // Solo la primera letra del primer nombre, igual que EmployeeCard
  const initial = employee.name.charAt(0).toUpperCase();

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderRadius: "12px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
        padding: "16px",
        marginBottom: "24px",
        gap: "16px",
      }}
    >
      {/* Avatar — igual que EmployeeCard */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          backgroundColor: "#e0e0e0",
          color: "#333333",
          fontSize: "18px",
          fontWeight: "bold",
          flexShrink: 0,
        }}
      >
        {initial}
      </div>

      {/* Info */}
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, color: "#111111", fontSize: "16px" }}>
          {employee.name}
        </div>
        <div style={{ color: "#6b7280", fontSize: "14px" }}>{employee.email}</div>
        {employee.phone && (
          <div style={{ color: "#6b7280", fontSize: "14px" }}>{employee.phone}</div>
        )}
      </div>
    </div>
  );
}