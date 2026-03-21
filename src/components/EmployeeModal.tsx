import React, { useState, useEffect } from "react";

interface EmployeeModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  initialData?: {
    id?: string;
    name: string;
    lastName?: string;
    email: string;
    password?: string;
    cellphone?: string;
  };
}

export default function EmployeeModal({ open, onClose, onSave, initialData }: EmployeeModalProps) {
  const [form, setForm] = useState({
    name: initialData?.name || "",
    lastName: initialData?.lastName || "",
    email: initialData?.email || "",
    password: "",
    cellphone: initialData?.cellphone || ""
  });

  useEffect(() => {
    setForm({
      name: initialData?.name || "",
      lastName: initialData?.lastName || "",
      email: initialData?.email || "",
      password: "",
      cellphone: initialData?.cellphone || ""
    });
  }, [initialData]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (initialData?.id) {
        const payload = {
          name: form.name,
          lastName: form.lastName,
          email: form.email,
          cellphone: form.cellphone,
          ...(form.password.trim() ? { password: form.password } : {}),
        };
        const res = await fetch(`/api/users/${initialData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || "Error updating employee");
        } else {
          onSave();
          onClose();
        }
      } else {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || "Error creating employee");
        } else {
          onSave();
          onClose();
        }
      }
    } catch {
      setError("Error saving employee");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}

      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} onClick={onClose} />

      {/* Modal con todos los colores inline para evitar que dark mode lo afecte */}
      <div
        className="relative z-10 w-full max-w-md rounded-2xl shadow-2xl p-8"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        <h2 className="text-xl font-bold mb-6" style={{ color: "#111111" }}>
          {initialData?.id ? "Edit Employee" : "Add Employee"}
        </h2>

        {error && (
          <div className="mb-4 text-sm" style={{ color: "#dc2626" }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="First Name"
            required
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
          />
          <input
            name="lastName"
            value={form.lastName}
            onChange={handleChange}
            placeholder="Last Name"
            required
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
          />
          <input
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email"
            type="email"
            required
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
          />
          {!initialData?.id && (
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password"
              type="password"
              required
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
            />
          )}
          {initialData?.id && (
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="New Password (optional)"
              type="password"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
            />
          )}
          <input
            name="cellphone"
            value={form.cellphone}
            onChange={handleChange}
            placeholder="Cellphone (optional)"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg font-medium text-sm"
              style={{ border: "1px solid #d1d5db", color: "#374151", backgroundColor: "#ffffff" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg font-medium text-sm"
              style={{ backgroundColor: "#2563eb", color: "#ffffff", opacity: loading ? 0.7 : 1 }}
            >
              {loading ? (initialData?.id ? "Saving..." : "Creating...") : (initialData?.id ? "Save" : "Create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
