import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { assertActiveUser, UserDeletedError } from "@/lib/assertActiveUser";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    try {
        await assertActiveUser(session.user.id);
    } catch (error) {
        if (error instanceof UserDeletedError) {
            redirect("/session-expired");
        }
        redirect("/session-expired");
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />
            <div className="lg:ml-64">
                <Navbar />
                <main className="p-4 lg:p-6 pb-24 lg:pb-6">
                    {children}
                </main>
            </div>
            <BottomNav />
        </div>
    );
}