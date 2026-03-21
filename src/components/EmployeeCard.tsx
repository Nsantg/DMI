"use client";

import { useRouter } from "next/navigation";
import { FaTrashCan, FaPen } from "react-icons/fa6";

interface EmployeeCardProps {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  onDelete?: () => void;
  onEdit?: () => void;
}

export default function EmployeeCard({
  id,
  name,
  email,
  phone,
  onDelete,
  onEdit,
}: EmployeeCardProps) {
  const router = useRouter();
  const initial = name.charAt(0).toUpperCase();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/employees/${id}`)}
      onKeyDown={(e) => e.key === "Enter" && router.push(`/employees/${id}`)}
      aria-label={`Ver historial de ${name}`}
      style={{
        display: "flex",
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderRadius: "12px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
        padding: "16px",
        marginBottom: "16px",
        colorScheme: "light",
        cursor: "pointer",
        transition: "box-shadow 0.15s ease",
      }}
      onMouseEnter={(e) =>
        ((e.currentTarget as HTMLDivElement).style.boxShadow =
          "0 4px 12px rgba(0,0,0,0.15)")
      }
      onMouseLeave={(e) =>
        ((e.currentTarget as HTMLDivElement).style.boxShadow =
          "0 1px 4px rgba(0,0,0,0.1)")
      }
    >
      {/* Avatar */}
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
          marginRight: "16px",
          flexShrink: 0,
        }}
      >
        {initial}
      </div>

      {/* Info */}
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, color: "#111111", fontSize: "16px" }}>
          {name}
        </div>
        {email && (
          <div style={{ color: "#6b7280", fontSize: "14px" }}>{email}</div>
        )}
        {phone && (
          <div style={{ color: "#6b7280", fontSize: "14px" }}>{phone}</div>
        )}
      </div>

      {/* Botones — stopPropagation para no navegar */}
      <div
        style={{ display: "flex", gap: "8px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          aria-label="Edit Employee"
          onClick={onEdit}
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            border: "1px solid #d1d5db",
            backgroundColor: "#ffffff",
            color: "#4b5563",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <FaPen style={{ width: "16px", height: "16px" }} />
        </button>
        <button
          aria-label="Delete Employee"
          onClick={onDelete}
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            border: "none",
            backgroundColor: "#dc2626",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <FaTrashCan style={{ width: "16px", height: "16px" }} />
        </button>
      </div>
    </div>
  );
}