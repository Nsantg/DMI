import React from "react";

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface EmployeeTableProps {
  employees: Employee[];
}

export default function EmployeeTable({ employees }: EmployeeTableProps) {
  return (
    <table className="min-w-full bg-white border border-gray-200 rounded">
      <thead>
        <tr>
          <th className="px-4 py-2 border-b">Name</th>
          <th className="px-4 py-2 border-b">Email</th>
          <th className="px-4 py-2 border-b">Role</th>
        </tr>
      </thead>
      <tbody>
        {employees.length === 0 ? (
          <tr>
            <td colSpan={3} className="text-center py-4 text-gray-500">
              No employees found.
            </td>
          </tr>
        ) : (
          employees.map((emp) => (
            <tr key={emp.id}>
              <td className="px-4 py-2 border-b">{emp.name}</td>
              <td className="px-4 py-2 border-b">{emp.email}</td>
              <td className="px-4 py-2 border-b">{emp.role}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
