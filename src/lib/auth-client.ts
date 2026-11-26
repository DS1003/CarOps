// Client-side auth utilities (safe for "use client" components)

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    role: string;
    roleLabel: string;
}

export async function fetchSession(): Promise<AuthUser | null> {
    try {
        const res = await fetch("/api/auth/session");
        if (!res.ok) return null;
        const data = await res.json();
        if (!data.authenticated) return null;
        return data.user;
    } catch {
        return null;
    }
}

export async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/auth/login";
}
