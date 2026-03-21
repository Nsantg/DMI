import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

export default function EmployeesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar - solo desktop */}
      <Sidebar />

      {/* Contenido principal */}
      <div className="lg:ml-64">
        {/* Navbar superior */}
        <Navbar />

        {/* Contenido de la página */}
        <main className="p-4 lg:p-6 pb-24 lg:pb-6">
          {children}
        </main>
      </div>

      {/* Bottom Nav - solo móvil */}
      <BottomNav />
    </div>
  );
}