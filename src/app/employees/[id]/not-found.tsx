export default function EmployeeNotFound() {
  return (
    <main style={{ padding: "48px 24px", textAlign: "center" }}>
      <h1 style={{ fontSize: "20px", fontWeight: 700, color: "#111" }}>
        Empleado no encontrado
      </h1>
      <p style={{ color: "#6b7280", marginTop: "8px" }}>
        Este empleado no existe o fue eliminado.
      </p>
      <a
        href="/employees"
        style={{
          display: "inline-block",
          marginTop: "20px",
          backgroundColor: "#dc2626",
          color: "#fff",
          borderRadius: "8px",
          padding: "10px 24px",
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        Volver a Empleados
      </a>
    </main>
  );
}