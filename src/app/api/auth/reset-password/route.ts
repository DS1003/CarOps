import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const SALT_ROUNDS = 12;
const MAX_ATTEMPTS = 5;

const ResetSchema = z.object({
    email: z.string().email("Adresse email invalide"),
    code: z
        .string()
        .regex(/^\d{6}$/, "Le code doit contenir exactement 6 chiffres"),
    newPassword: z
        .string()
        .min(8, "Le mot de passe doit contenir au moins 8 caractères")
        .regex(/[A-Z]/, "Le mot de passe doit contenir au moins une majuscule")
        .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre")
        .regex(
            /[^A-Za-z0-9]/,
            "Le mot de passe doit contenir au moins un caractère spécial"
        ),
});

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const parsed = ResetSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0].message },
                { status: 400 }
            );
        }

        const email = parsed.data.email.trim().toLowerCase();
        const { code, newPassword } = parsed.data;

        const token = await prisma.passwordResetToken.findFirst({
            where: {
                email,
                used: false,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: "desc" },
        });

        if (!token) {
            return NextResponse.json(
                { error: "Code invalide ou expiré. Demandez un nouveau code." },
                { status: 400 }
            );
        }

        if (token.attempts >= MAX_ATTEMPTS) {
            await prisma.passwordResetToken.update({
                where: { id: token.id },
                data: { used: true },
            });
            return NextResponse.json(
                {
                    error:
                        "Nombre maximal de tentatives dépassé. Veuillez demander un nouveau code.",
                },
                { status: 429 }
            );
        }

        const isCodeValid = await bcrypt.compare(code, token.codeHash);
        if (!isCodeValid) {
            await prisma.passwordResetToken.update({
                where: { id: token.id },
                data: { attempts: { increment: 1 } },
            });
            const remaining = MAX_ATTEMPTS - (token.attempts + 1);
            return NextResponse.json(
                {
                    error:
                        remaining > 0
                            ? `Code incorrect. Il vous reste ${remaining} tentative(s).`
                            : "Code incorrect. Veuillez demander un nouveau code.",
                },
                { status: 400 }
            );
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active) {
            return NextResponse.json(
                { error: "Ce compte est introuvable ou désactivé." },
                { status: 403 }
            );
        }

        const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

        await prisma.$transaction([
            prisma.user.update({
                where: { id: user.id },
                data: { password: hashedPassword },
            }),
            prisma.passwordResetToken.update({
                where: { id: token.id },
                data: { used: true },
            }),
        ]);

        return NextResponse.json({
            success: true,
            message: "Votre mot de passe a été réinitialisé avec succès.",
        });
    } catch (error) {
        console.error("Reset password error:", error);
        return NextResponse.json(
            { error: "Erreur lors de la réinitialisation du mot de passe." },
            { status: 500 }
        );
    }
}
