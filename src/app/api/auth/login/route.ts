import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, getDashboardPath } from "@/lib/auth";
import { z } from "zod";

const LoginSchema = z.object({
    email: z.string().email("Email invalide"),
    password: z.string().min(1, "Le mot de passe est requis"),
});

// Rate limiting simple en mémoire (en production : Redis)
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(ip: string): { allowed: boolean; remainingMs?: number } {
    const now = Date.now();
    const record = loginAttempts.get(ip);

    if (!record) return { allowed: true };

    // Reset if lockout expired
    if (now - record.lastAttempt > LOCKOUT_DURATION) {
        loginAttempts.delete(ip);
        return { allowed: true };
    }

    if (record.count >= MAX_ATTEMPTS) {
        const remainingMs = LOCKOUT_DURATION - (now - record.lastAttempt);
        return { allowed: false, remainingMs };
    }

    return { allowed: true };
}

function recordAttempt(ip: string): void {
    const record = loginAttempts.get(ip) || { count: 0, lastAttempt: 0 };
    record.count += 1;
    record.lastAttempt = Date.now();
    loginAttempts.set(ip, record);
}

function clearAttempts(ip: string): void {
    loginAttempts.delete(ip);
}

export async function POST(request: NextRequest) {
    try {
        // Rate limiting
        const ip =
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            request.headers.get("x-real-ip") ||
            "unknown";

        const rateLimitResult = checkRateLimit(ip);
        if (!rateLimitResult.allowed) {
            const minutes = Math.ceil((rateLimitResult.remainingMs || 0) / 60000);
            return NextResponse.json(
                {
                    error: `Trop de tentatives. Réessayez dans ${minutes} minute(s).`,
                },
                { status: 429 }
            );
        }

        // Parse and validate body
        const body = await request.json();
        const validation = LoginSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: validation.error.issues[0].message },
                { status: 400 }
            );
        }

        const { email, password } = validation.data;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email: email.toLowerCase().trim() },
        });

        // Generic error message (security: no user enumeration)
        const INVALID_MSG = "Email ou mot de passe incorrect.";

        if (!user) {
            recordAttempt(ip);
            // Timing attack prevention: still run bcrypt compare
            await bcrypt.compare(password, "$2a$12$invalidhashfortimingatk");
            return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
        }

        // Check if account is active
        if (!user.active) {
            return NextResponse.json(
                { error: "Ce compte est désactivé. Contactez l'administrateur." },
                { status: 403 }
            );
        }

        // Verify password
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            recordAttempt(ip);
            return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
        }

        // Success: clear rate limit and set session
        clearAttempts(ip);

        await setSessionCookie({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        });

        return NextResponse.json({
            success: true,
            redirectTo: getDashboardPath(user.role),
            user: {
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { error: "Erreur interne du serveur." },
            { status: 500 }
        );
    }
}
