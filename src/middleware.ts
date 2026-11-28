import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

function getJwtSecret(): Uint8Array {
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
        throw new Error("NEXTAUTH_SECRET environment variable is required in production");
    }
    return new TextEncoder().encode(secret || "dev-only-fallback-secret-change-me");
}

const SESSION_COOKIE = "rv69-session";

// Routes publiques (ne nécessitant pas d'authentification)
const PUBLIC_PATHS = [
    "/vitrine",
    "/auth/login",
    "/api/auth/login",
    "/api/auth/logout",
    "/api/auth/session",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
];

// Mapping rôle → préfixes autorisés
const ROLE_ACCESS: Record<string, string[]> = {
    ADMIN: ["/admin", "/api"],
    RECEPTION: ["/reception", "/api"],
    SECRETAIRE: ["/secretaire", "/api"],
    ATELIER: ["/atelier", "/api"],
};

const DASHBOARD_MAP: Record<string, string> = {
    ADMIN: "/admin",
    RECEPTION: "/reception",
    SECRETAIRE: "/secretaire",
    ATELIER: "/atelier",
};

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Laisser passer les assets statiques et internals Next.js
    if (
        pathname.startsWith("/_next") ||
        pathname.startsWith("/favicon") ||
        pathname.includes(".")
    ) {
        return NextResponse.next();
    }

    // Ancienne route /login -> rediriger vers /auth/login
    if (pathname === "/login") {
        return NextResponse.redirect(new URL("/auth/login", request.url));
    }

    const token = request.cookies.get(SESSION_COOKIE)?.value;

    // Routes publiques
    if (pathname === "/" || PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
        // Si déjà connecté et visite /auth/login -> rediriger vers son dashboard
        if (pathname === "/auth/login" && token) {
            try {
                const { payload } = await jwtVerify(token, getJwtSecret());
                const user = payload.user as { role?: string };
                if (user?.role && DASHBOARD_MAP[user.role]) {
                    return NextResponse.redirect(new URL(DASHBOARD_MAP[user.role], request.url));
                }
            } catch {
                // Token invalide, laisser accéder à /auth/login
            }
        }
        return NextResponse.next();
    }

    // Vérifier la session pour toutes les routes protégées
    if (!token) {
        if (pathname.startsWith("/api/")) {
            return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
        }
        const loginUrl = new URL("/auth/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl, 303);
    }

    try {
        const { payload } = await jwtVerify(token, getJwtSecret());
        const user = payload.user as { id: string; role: string; name: string; email: string };

        // Vérifier que le compte a un rôle valide
        if (!user?.role || !ROLE_ACCESS[user.role]) {
            const loginUrl = new URL("/auth/login", request.url);
            const response = NextResponse.redirect(loginUrl, 303);
            response.cookies.delete(SESSION_COOKIE);
            return response;
        }

        // Redirection racine → dashboard selon rôle
        if (pathname === "/") {
            return NextResponse.redirect(
                new URL(DASHBOARD_MAP[user.role] || "/admin", request.url)
            );
        }

        // Vérifier l'accès par rôle (admin a accès à tout)
        if (user.role !== "ADMIN") {
            const allowedPrefixes = ROLE_ACCESS[user.role];
            const hasAccess = allowedPrefixes.some((prefix) =>
                pathname.startsWith(prefix)
            );

            if (!hasAccess) {
                return NextResponse.redirect(
                    new URL(DASHBOARD_MAP[user.role] || "/auth/login", request.url)
                );
            }
        }

        // Transmettre les infos utilisateur dans les headers pour les Server Components
        const response = NextResponse.next();
        response.headers.set("x-user-id", user.id);
        response.headers.set("x-user-role", user.role);
        response.headers.set("x-user-name", encodeURIComponent(user.name));
        response.headers.set("x-user-email", user.email);

        return response;
    } catch {
        // Token invalide ou expiré → rediriger vers login
        if (pathname.startsWith("/api/")) {
            return NextResponse.json({ error: "Session expirée" }, { status: 401 });
        }
        const loginUrl = new URL("/auth/login", request.url);
        const response = NextResponse.redirect(loginUrl, 303);
        response.cookies.delete(SESSION_COOKIE);
        return response;
    }
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico).*)",
    ],
};
