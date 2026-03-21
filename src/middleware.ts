import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PROTECTED_PATHS = [
    "/dashboard",
    "/employees",
    "/jobs",
    "/tickets",
    "/my-tickets",
    "/my-inventory",
    "/inventory",
    "/profile",
];

const PROTECTED_API_PATHS = ["/api/users", "/api/work-shifts", "/api/tickets", "/api/employee"];

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const isProtectedPage = PROTECTED_PATHS.some((path) =>
        pathname.startsWith(path)
    );
    const isProtectedApi = PROTECTED_API_PATHS.some((path) =>
        pathname.startsWith(path)
    );

    if (!isProtectedPage && !isProtectedApi) {
        return NextResponse.next();
    }

    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token) {
        if (isProtectedApi) {
            return NextResponse.json(
                { error: "Sesión no válida. Por favor inicia sesión nuevamente." },
                { status: 401 }
            );
        }
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/employees/:path*",
        "/jobs/:path*",
        "/tickets/:path*",
        "/my-tickets/:path*",
        "/my-inventory/:path*",
        "/inventory/:path*",
        "/api/users/:path*",
        "/api/work-shifts/:path*",
        "/api/tickets/:path*",
        "/api/employee/:path*",
        "/profile/:path*",
    ],
};
