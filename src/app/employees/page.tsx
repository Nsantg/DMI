"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Toaster, toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EmployeeModal from "../../components/EmployeeModal";
import EmployeeCard from "../../components/EmployeeCard";
import RestoreEmployeeModal from "../../components/RestoreEmployeeModal";
import Pagination from "../../components/Pagination";
import { FiSearch, FiRefreshCw } from "react-icons/fi";

const LIMIT = 10;

interface Employee {
  id: string;
  name: string;
  email: string;
  cellphone?: string;
  role: string;
  deleted: boolean;
  userInfo?: {
    name?: string;
    lastName?: string;
    email?: string;
    cellphone?: string;
  };
}

type TabMode = "active" | "deactivated";

function toastSuccess(message: string) {
  toast.custom(
    (t) => (
      <div className={`flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-lg px-5 py-3 min-w-[240px] transition-all ${t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-green-400 shrink-0">
          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="font-bold text-gray-800 uppercase text-sm tracking-wide">{message}</span>
      </div>
    ),
    { duration: 2500 }
  );
}

function toastWarning(message: string) {
  toast.custom(
    (t) => (
      <div className={`flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-lg px-5 py-3 min-w-[240px] transition-all ${t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-red-500 shrink-0">
          <span className="text-red-500 font-bold text-lg leading-none">!</span>
        </div>
        <span className="font-bold text-gray-800 uppercase text-sm tracking-wide">{message}</span>
      </div>
    ),
    { duration: 3000 }
  );
}

function ConfirmDeleteModal({ open, employeeName, onConfirm, onCancel }: { open: boolean; employeeName?: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} onClick={onCancel} />
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl shadow-2xl p-6"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        {/* Ícono de advertencia */}
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: "#fef2f2" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#dc2626"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: "#111111" }}>Deactivate Employee</h2>
        <p className="text-sm mb-5" style={{ color: "#6b7280" }}>
          Are you sure you want to deactivate{" "}
          {employeeName && (
            <span className="font-semibold" style={{ color: "#111111" }}>{employeeName}</span>
          )}
          {employeeName ? "?" : "this employee?"}{" "}
          They will be hidden from the active list but can be restored at any time.
        </p>
        <div
          className="flex gap-2 pt-2"
          style={{ borderTop: "1px solid #f3f4f6" }}
        >
          <button
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{ border: "1px solid #d1d5db", color: "#374151", backgroundColor: "#ffffff" }}
            onClick={onCancel}
          >Cancel</button>
          <button
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{ backgroundColor: "#dc2626", color: "#ffffff", border: "none" }}
            onClick={onConfirm}
          >Deactivate</button>
        </div>
      </div>
    </div>
  );
}

function mapEmployee(u: Record<string, unknown>): Employee {
  const userInfo = u.userInfo as Record<string, unknown> | undefined;
  const firstName = (userInfo?.name as string) || "";
  const lastName = (userInfo?.lastName as string) || "";
  return {
    id: u.id as string,
    name: lastName ? `${firstName} ${lastName}` : firstName,
    email: u.email as string,
    cellphone: (userInfo?.cellphone as string) || "",
    role: u.role as string,
    deleted: (u.deleted as boolean) ?? false,
    userInfo: userInfo as Employee["userInfo"],
  };
}

export default function EmployeesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) router.push("/login");
  }, [session, status, router]);

  const [activeTab, setActiveTab] = useState<TabMode>("active");

  // ── Active employees ────────────────────────────────────────────────
  const [activeEmployees, setActiveEmployees] = useState<Employee[]>([]);
  const [activeLoading, setActiveLoading] = useState(true);
  const [activeSearch, setActiveSearch] = useState("");
  const [activePage, setActivePage] = useState(1);

  // ── Deactivated employees ───────────────────────────────────────────
  const [deactEmployees, setDeactEmployees] = useState<Employee[]>([]);
  const [deactLoading, setDeactLoading] = useState(false);
  const [deactSearch, setDeactSearch] = useState("");
  const [deactPage, setDeactPage] = useState(1);

  // ── Modales ─────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<{ id?: string; name: string; lastName?: string; email: string; cellphone?: string } | undefined>(undefined);
  const [deleteEmployee, setDeleteEmployee] = useState<Employee | null>(null);
  const [restoreEmployee, setRestoreEmployee] = useState<Employee | null>(null);

  const fetchActive = useCallback(async () => {
    setActiveLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      const list = Array.isArray(data)
        ? (data as Record<string, unknown>[])
            .filter((u) => u.role === "employee" && u.deleted === false)
            .map(mapEmployee)
        : [];
      setActiveEmployees(list);
    } catch {
      // silently ignore
    } finally {
      setActiveLoading(false);
    }
  }, []);

  const fetchDeactivated = useCallback(async () => {
    setDeactLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      const list = Array.isArray(data)
        ? (data as Record<string, unknown>[])
            .filter((u) => u.role === "employee" && u.deleted === true)
            .map(mapEmployee)
        : [];
      setDeactEmployees(list);
    } catch {
      // silently ignore
    } finally {
      setDeactLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActive();
  }, [fetchActive]);

  useEffect(() => {
    if (activeTab === "deactivated") {
      fetchDeactivated();
    }
  }, [activeTab, fetchDeactivated]);

  // Resetear páginas al cambiar búsqueda
  useEffect(() => { setActivePage(1); }, [activeSearch]);
  useEffect(() => { setDeactPage(1); }, [deactSearch]);

  // ── Filtros ─────────────────────────────────────────────────────────
  function filterList(list: Employee[], search: string) {
    const s = search.toLowerCase();
    const normalize = (str: string) => str.replace(/[\s\-()]/g, "");
    return list.filter((emp) =>
      emp.name.toLowerCase().includes(s) ||
      emp.email.toLowerCase().includes(s) ||
      normalize(emp.cellphone || "").includes(normalize(search))
    );
  }

  const filteredActive = filterList(activeEmployees, activeSearch);
  const filteredDeact = filterList(deactEmployees, deactSearch);

  // ── Paginación cliente ───────────────────────────────────────────────
  const activeTotalPages = Math.max(1, Math.ceil(filteredActive.length / LIMIT));
  const deactTotalPages  = Math.max(1, Math.ceil(filteredDeact.length / LIMIT));

  const pagedActive = filteredActive.slice((activePage - 1) * LIMIT, activePage * LIMIT);
  const pagedDeact  = filteredDeact.slice((deactPage - 1) * LIMIT, deactPage * LIMIT);

  // ── Handlers activos ────────────────────────────────────────────────
  function handleDelete(emp: Employee) { setDeleteEmployee(emp); }

  function confirmDelete() {
    if (!deleteEmployee) return;
    fetch(`/api/users/${deleteEmployee.id}`, { method: "DELETE" })
      .then((res) => {
        if (res.ok) {
          setActiveEmployees((prev) => prev.filter((emp) => emp.id !== deleteEmployee.id));
          // Agregar a la lista de desactivados si está cargada
          setDeactEmployees((prev) => [{ ...deleteEmployee, deleted: true }, ...prev]);
          toastSuccess("Employee deactivated");
        } else {
          toastWarning("Error deactivating employee");
        }
        setDeleteEmployee(null);
      })
      .catch(() => {
        toastWarning("Error deactivating employee");
        setDeleteEmployee(null);
      });
  }

  function handleEdit(emp: Employee) {
    setEditData({
      id: emp.id,
      name: emp.name,
      lastName: emp.userInfo?.lastName || "",
      email: emp.email,
      cellphone: emp.cellphone,
    });
    setModalOpen(true);
  }

  return (
    <>
      <Toaster position="top-right" />

      <ConfirmDeleteModal
        open={!!deleteEmployee}
        employeeName={deleteEmployee?.name}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteEmployee(null)}
      />

      <RestoreEmployeeModal
        open={restoreEmployee !== null}
        employee={restoreEmployee}
        onClose={() => setRestoreEmployee(null)}
        onSuccess={() => {
          fetchDeactivated();
          fetchActive();
          setRestoreEmployee(null);
          toastSuccess("Employee Restored");
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-2">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Employees</h1>
        {activeTab === "active" && (
          <Button
            onClick={() => { setEditData(undefined); setModalOpen(true); }}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            size="lg"
          >
            <span className="text-xl font-bold mr-1">+</span>
            New Employee
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab("active")}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
            activeTab === "active"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Active Employees
        </button>
        <button
          onClick={() => setActiveTab("deactivated")}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
            activeTab === "deactivated"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Deactivated Employees
        </button>
      </div>

      {/* ── Active tab ─────────────────────────────────────────────── */}
      {activeTab === "active" && (
        <>
          <div className="flex flex-col gap-2 mb-6">
            <p className="text-sm font-semibold text-gray-700">Filters</p>
            <div className="relative w-full">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by name, email or phone"
                value={activeSearch}
                onChange={(e) => setActiveSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {activeLoading ? (
            <div className="text-gray-500 text-center mt-8">Loading...</div>
          ) : filteredActive.length === 0 ? (
            <div className="text-gray-500 text-center mt-8">No active employees found.</div>
          ) : (
            <div>
              {pagedActive.map((emp) => (
                <EmployeeCard
                  key={emp.id}
                  id={emp.id}
                  name={emp.name || emp.userInfo?.name || "?"}
                  email={emp.email || emp.userInfo?.email}
                  phone={emp.cellphone || emp.userInfo?.cellphone}
                  onEdit={() => handleEdit(emp)}
                  onDelete={() => handleDelete(emp)}
                />
              ))}
            </div>
          )}
          <Pagination
            page={activePage}
            totalPages={activeTotalPages}
            total={filteredActive.length}
            limit={LIMIT}
            onPageChange={setActivePage}
          />
        </>
      )}

      {/* ── Deactivated tab ────────────────────────────────────────── */}
      {activeTab === "deactivated" && (
        <>
          <div className="flex flex-col gap-2 mb-6">
            <p className="text-sm font-semibold text-gray-700">Filters</p>
            <div className="relative w-full">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by name, email or phone"
                value={deactSearch}
                onChange={(e) => setDeactSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {deactLoading ? (
            <div className="text-gray-500 text-center mt-8">Loading...</div>
          ) : filteredDeact.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400 gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
              </svg>
              <p className="text-sm">No deactivated employees found.</p>
            </div>
          ) : (
            <div>
              {pagedDeact.map((emp) => (
                <div
                  key={emp.id}
                  className="flex items-center bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-3 mb-3 gap-3"
                  style={{ colorScheme: "light" }}
                >
                  {/* Avatar */}
                  <div
                    className="flex items-center justify-center w-10 h-10 rounded-full shrink-0 text-base font-bold"
                    style={{ backgroundColor: "#e5e7eb", color: "#6b7280" }}
                  >
                    {emp.name.charAt(0).toUpperCase()}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-700 truncate">{emp.name}</p>
                    <p className="text-xs text-gray-400 truncate">{emp.email}</p>
                    {emp.cellphone && (
                      <p className="text-xs text-gray-400">{emp.cellphone}</p>
                    )}
                  </div>
                  {/* Restore button */}
                  <button
                    onClick={() => setRestoreEmployee(emp)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-green-200 text-green-600 hover:bg-green-50 text-xs font-semibold transition-colors shrink-0"
                    title="Restore employee"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
          <Pagination
            page={deactPage}
            totalPages={deactTotalPages}
            total={filteredDeact.length}
            limit={LIMIT}
            onPageChange={setDeactPage}
          />
        </>
      )}

      <EmployeeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={() => {
          fetchActive();
          setModalOpen(false);
          editData?.id ? toastSuccess("Employee updated") : toastSuccess("Employee created");
        }}
        initialData={editData}
      />
    </>
  );
}