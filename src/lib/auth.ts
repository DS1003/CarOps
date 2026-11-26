import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// ─── Types ───────────────────────────────────────────────────────
export interface SessionUser {
    id: string;
    name: string;
    email: string;
    role: string;
}

export interface Session {
    user: SessionUser;
    expires: string;
}

// ─── Constants ───────────────────────────────────────────────────
function getJwtSecret(): Uint8Array {
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
        throw new Error("NEXTAUTH_SECRET environment variable is required in production");
    }
    return new TextEncoder().encode(secret || "dev-only-fallback-secret-change-me");
}

const SESSION_COOKIE = "rv69-session";
const SESSION_DURATION = 8 * 60 * 60; // 8 heures en secondes

// ─── JWT helpers ─────────────────────────────────────────────────
export async function createToken(user: SessionUser): Promise<string> {
    return new SignJWT({ user })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${SESSION_DURATION}s`)
        .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<Session | null> {
    try {
        const { payload } = await jwtVerify(token, getJwtSecret());
        const user = payload.user as SessionUser;
        if (!user?.id || !user?.role || !user?.email) {
            return null;
        }
        return {
            user,
            expires: new Date(
                (payload.exp as number) * 1000
            ).toISOString(),
        };
    } catch {
        return null;
    }
}

// ─── Cookie-based session ────────────────────────────────────────
export async function setSessionCookie(user: SessionUser): Promise<void> {
    const token = await createToken(user);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_DURATION,
    });
}

export async function getSession(): Promise<Session | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    return verifyToken(token);
}

export async function clearSession(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
}

/**
 * Vérifie que l'utilisateur est authentifié (et optionnellement qu'il possède un des rôles autorisés).
 * À utiliser dans toutes les Server Actions et routes protégées.
 */
export async function requireSession(allowedRoles?: string[]): Promise<Session> {
    const session = await getSession();
    if (!session) {
        throw new Error("Session expirée ou non authentifiée.");
    }
    if (allowedRoles && session.user.role !== "ADMIN" && !allowedRoles.includes(session.user.role)) {
        throw new Error("Accès refusé : droits insuffisants.");
    }
    return session;
}

// ─── Role helpers ────────────────────────────────────────────────
const ROLE_PATHS: Record<string, string> = {
    ADMIN: "/admin",
    RECEPTION: "/reception",
    SECRETAIRE: "/secretaire",
    ATELIER: "/atelier",
};

export function getDashboardPath(role: string): string {
    return ROLE_PATHS[role] || "/admin";
}

export function getRoleLabel(role: string): string {
    const labels: Record<string, string> = {
        ADMIN: "Administrateur",
        RECEPTION: "Réceptionniste",
        SECRETAIRE: "Secrétaire",
        ATELIER: "Mécanicien",
    };
    return labels[role] || role;
}

export function canAccessPath(role: string, pathname: string): boolean {
    if (role === "ADMIN") return true;
    const allowedPath = ROLE_PATHS[role];
    if (!allowedPath) return false;
    return pathname.startsWith(allowedPath);
}
