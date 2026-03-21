import React, { useState } from "react";

interface AddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function AddEmployeeModal({ open, onClose, onCreated }: AddEmployeeModalProps) {
  const [form, setForm] = useState({
    name: "",
    lastName: "",
    email: "",
    password: "",
    cellphone: ""
  });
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
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Error creating employee");
      } else {
        setForm({ name: "", lastName: "", email: "", password: "", cellphone: "" });
        onCreated();
        onClose();
      }
    } catch {
      setError("Error creating employee");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-20">
      <div className="bg-white rounded shadow-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Add Employee</h2>
        {error && <div className="mb-2 text-red-600">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input name="name" value={form.name} onChange={handleChange} placeholder="First Name" className="w-full border px-3 py-2 rounded" required />
          <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Last Name" className="w-full border px-3 py-2 rounded" required />
          <input name="email" value={form.email} onChange={handleChange} placeholder="Email" type="email" className="w-full border px-3 py-2 rounded" required />
          <input name="password" value={form.password} onChange={handleChange} placeholder="Password" type="password" className="w-full border px-3 py-2 rounded" required />
          <input name="cellphone" value={form.cellphone} onChange={handleChange} placeholder="Cellphone (optional)" className="w-full border px-3 py-2 rounded" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded">{loading ? "Creating..." : "Create"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
