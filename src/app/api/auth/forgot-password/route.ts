import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetCode } from "@/lib/mail";

const ForgotSchema = z.object({
    email: z.string().email("Adresse email invalide"),
});

// Rate limiting par email/IP (max 3 envois toutes les 10 minutes)
const resetRequests = new Map<string, { count: number; firstRequest: number }>();
const MAX_REQUESTS = 3;
const WINDOW_MS = 10 * 60 * 1000;

function checkForgotRateLimit(key: string): boolean {
    const now = Date.now();
    const record = resetRequests.get(key);
    if (!record || now - record.firstRequest > WINDOW_MS) {
        resetRequests.set(key, { count: 1, firstRequest: now });
        return true;
    }
    if (record.count >= MAX_REQUESTS) {
        return false;
    }
    record.count += 1;
    return true;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const parsed = ForgotSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0].message },
                { status: 400 }
            );
        }

        const email = parsed.data.email.trim().toLowerCase();
        const ip =
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            "unknown";

        if (!checkForgotRateLimit(`${ip}:${email}`)) {
            return NextResponse.json(
                { error: "Trop de demandes. Veuillez patienter quelques minutes." },
                { status: 429 }
            );
        }

        // Réponse générique pour éviter l'énumération d'utilisateurs
        const genericResponse = {
            success: true,
            message:
                "Si un compte actif est associé à cette adresse, un code à 6 chiffres vient d'être envoyé.",
        };

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active) {
            return NextResponse.json(genericResponse);
        }

        // Générer un code OTP cryptographiquement aléatoire à 6 chiffres
        const code = crypto.randomInt(100000, 1000000).toString();
        const codeHash = await bcrypt.hash(code, 10);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

        // Invalider les anciens codes non utilisés pour cet email
        await prisma.passwordResetToken.updateMany({
            where: { email, used: false },
            data: { used: true },
        });

        await prisma.passwordResetToken.create({
            data: {
                email,
                codeHash,
                expiresAt,
            },
        });

        await sendPasswordResetCode({
            to: user.email,
            name: user.name,
            code,
        });

        return NextResponse.json(genericResponse);
    } catch (error) {
        console.error("Forgot password error:", error);
        return NextResponse.json(
            { error: "Erreur lors de l'envoi du code." },
            { status: 500 }
        );
    }
}
