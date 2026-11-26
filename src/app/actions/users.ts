"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSession, requireSession } from "@/lib/auth";

const SALT_ROUNDS = 12;

const UserCreateSchema = z.object({
    name: z.string().min(1, "Le nom est requis"),
    email: z.string().email("Email invalide"),
    role: z.string().min(1, "Le rôle est requis"),
    password: z
        .string()
        .min(8, "Le mot de passe doit contenir au moins 8 caractères")
        .regex(/[A-Z]/, "Le mot de passe doit contenir au moins une majuscule")
        .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre")
        .regex(/[^A-Za-z0-9]/, "Le mot de passe doit contenir au moins un caractère spécial"),
});

const UserUpdateSchema = z.object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    role: z.string().optional(),
    active: z.boolean().optional(),
});

// Vérifier que l'appelant est ADMIN
async function requireAdmin() {
    const session = await getSession();
    if (!session || session.user.role !== "ADMIN") {
        throw new Error("Accès non autorisé");
    }
    return session;
}

export async function getUsers() {
    try {
        await requireAdmin();

        const users = await prisma.user.findMany({
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                active: true,
                createdAt: true,
                // ⛔ Ne JAMAIS retourner le password
            },
        });

        const serializedUsers = users.map(user => ({
            ...user,
            createdAt: user.createdAt.toISOString()
        }));

        return { success: true, data: serializedUsers };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Erreur lors de la récupération des utilisateurs";
        return { success: false, error: message };
    }
}

export async function createUser(data: { name: string; email: string; role: string; password: string }) {
    try {
        await requireAdmin();

        const validatedData = UserCreateSchema.parse(data);

        // Vérifier si l'email existe déjà
        const existing = await prisma.user.findUnique({
            where: { email: validatedData.email.toLowerCase().trim() },
        });
        if (existing) {
            return { success: false, error: "Un utilisateur avec cet email existe déjà." };
        }

        // Hasher le mot de passe
        const hashedPassword = await bcrypt.hash(validatedData.password, SALT_ROUNDS);

        const user = await prisma.user.create({
            data: {
                name: validatedData.name,
                email: validatedData.email.toLowerCase().trim(),
                role: validatedData.role,
                password: hashedPassword,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                active: true,
                createdAt: true,
            },
        });

        revalidatePath("/admin/utilisateurs");
        return { success: true, data: user };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        const message = error instanceof Error ? error.message : "Erreur lors de la création de l'utilisateur";
        return { success: false, error: message };
    }
}

export async function deleteUser(id: string) {
    try {
        const session = await requireAdmin();

        // Empêcher la suppression de son propre compte
        if (session.user.id === id) {
            return { success: false, error: "Vous ne pouvez pas supprimer votre propre compte." };
        }

        await prisma.user.delete({
            where: { id },
        });
        revalidatePath("/admin/utilisateurs");
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Erreur lors de la suppression de l'utilisateur";
        return { success: false, error: message };
    }
}

export async function toggleUserActive(id: string, active: boolean) {
    try {
        const session = await requireAdmin();

        // Empêcher la désactivation de son propre compte
        if (session.user.id === id) {
            return { success: false, error: "Vous ne pouvez pas désactiver votre propre compte." };
        }

        await prisma.user.update({
            where: { id },
            data: { active },
        });
        revalidatePath("/admin/utilisateurs");
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Erreur lors de la mise à jour";
        return { success: false, error: message };
    }
}

export async function getMyProfile() {
    try {
        const session = await requireSession();
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                active: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        if (!user) return { success: false, error: "Utilisateur introuvable" };
        return {
            success: true,
            data: {
                ...user,
                createdAt: user.createdAt.toISOString(),
                updatedAt: user.updatedAt.toISOString(),
            },
        };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Erreur de chargement du profil";
        return { success: false, error: message };
    }
}

const ProfileUpdateSchema = z.object({
    name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
    email: z.string().email("Adresse email invalide"),
});

export async function updateMyProfile(data: { name: string; email: string }) {
    try {
        const session = await requireSession();
        const validated = ProfileUpdateSchema.parse(data);
        const normalizedEmail = validated.email.toLowerCase().trim();

        const existing = await prisma.user.findFirst({
            where: {
                email: normalizedEmail,
                NOT: { id: session.user.id },
            },
        });
        if (existing) {
            return { success: false, error: "Cet email est déjà utilisé par un autre compte." };
        }

        const updated = await prisma.user.update({
            where: { id: session.user.id },
            data: {
                name: validated.name.trim(),
                email: normalizedEmail,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                active: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        revalidatePath("/admin/profile");
        return {
            success: true,
            data: {
                ...updated,
                createdAt: updated.createdAt.toISOString(),
                updatedAt: updated.updatedAt.toISOString(),
            },
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        return { success: false, error: "Erreur lors de la mise à jour du profil" };
    }
}

const PasswordChangeSchema = z.object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis"),
    newPassword: z
        .string()
        .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères")
        .regex(/[A-Z]/, "Au moins une lettre majuscule requise")
        .regex(/[0-9]/, "Au moins un chiffre requis")
        .regex(/[^A-Za-z0-9]/, "Au moins un caractère spécial requis"),
});

export async function changeMyPassword(data: { currentPassword: string; newPassword: string }) {
    try {
        const session = await requireSession();
        const validated = PasswordChangeSchema.parse(data);

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { id: true, password: true },
        });
        if (!user) {
            return { success: false, error: "Compte introuvable" };
        }

        const valid = await bcrypt.compare(validated.currentPassword, user.password);
        if (!valid) {
            return { success: false, error: "Le mot de passe actuel est incorrect." };
        }

        const hashedPassword = await bcrypt.hash(validated.newPassword, SALT_ROUNDS);
        await prisma.user.update({
            where: { id: session.user.id },
            data: { password: hashedPassword },
        });

        revalidatePath("/admin/profile");
        return { success: true };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        return { success: false, error: "Erreur lors du changement de mot de passe" };
    }
}
