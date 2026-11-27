"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendReminderEmail } from "@/lib/mailer";

const ReminderSchema = z.object({
    vehicleId: z.string().min(1, "Le véhicule est requis"),
    type: z.string().min(1, "Le type d'entretien est requis"),
    description: z.string().optional(),
    dueDate: z.string().min(1, "La date est requise"),
    dueMileage: z.coerce.number().min(0).optional().nullable(),
    notes: z.string().optional(),
});

export async function getReminders(filters?: {
    status?: string;
    month?: number;
    year?: number;
}) {
    try {
        await requireSession();

        const where: any = {};
        if (filters?.status && filters.status !== "all") {
            where.status = filters.status;
        }
        if (filters?.month !== undefined && filters?.year !== undefined) {
            const start = new Date(filters.year, filters.month, 1);
            const end = new Date(filters.year, filters.month + 1, 0, 23, 59, 59);
            where.dueDate = { gte: start, lte: end };
        }

        const reminders = await prisma.maintenanceReminder.findMany({
            where,
            include: {
                vehicle: {
                    include: { owner: true },
                },
            },
            orderBy: { dueDate: "asc" },
        });

        return { success: true, data: reminders };
    } catch (error) {
        console.error("Error fetching reminders:", error);
        return { success: false, error: "Erreur lors de la récupération des rappels" };
    }
}

export async function getTodayReminders() {
    try {
        await requireSession();

        const today = new Date();
        const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
        const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

        const reminders = await prisma.maintenanceReminder.findMany({
            where: {
                dueDate: { gte: start, lte: end },
                status: { in: ["À venir", "Envoyé"] },
            },
            include: {
                vehicle: {
                    include: { owner: true },
                },
            },
            orderBy: { dueDate: "asc" },
        });

        return { success: true, data: reminders };
    } catch (error) {
        console.error("Error fetching today reminders:", error);
        return { success: false, error: "Erreur lors de la récupération des rappels du jour" };
    }
}

export async function getUpcomingReminders(days: number = 7) {
    try {
        await requireSession();

        const today = new Date();
        const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + days);

        const reminders = await prisma.maintenanceReminder.findMany({
            where: {
                dueDate: { gte: start, lte: end },
                status: { in: ["À venir", "Envoyé"] },
            },
            include: {
                vehicle: {
                    include: { owner: true },
                },
            },
            orderBy: { dueDate: "asc" },
        });

        return { success: true, data: reminders };
    } catch (error) {
        console.error("Error fetching upcoming reminders:", error);
        return { success: false, error: "Erreur lors de la récupération des rappels à venir" };
    }
}

export async function createReminder(data: z.infer<typeof ReminderSchema>) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);
        const validated = ReminderSchema.parse(data);

        const reminder = await prisma.maintenanceReminder.create({
            data: {
                vehicleId: validated.vehicleId,
                type: validated.type,
                description: validated.description || null,
                dueDate: new Date(validated.dueDate),
                dueMileage: validated.dueMileage || null,
                notes: validated.notes || null,
            },
        });

        revalidatePath("/admin/agenda");
        revalidatePath("/secretaire/agenda");
        revalidatePath("/reception/agenda");
        return { success: true, data: reminder };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        console.error("Error creating reminder:", error);
        return { success: false, error: "Erreur lors de la création du rappel" };
    }
}

export async function updateReminderStatus(id: string, status: string) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);

        const reminder = await prisma.maintenanceReminder.update({
            where: { id },
            data: { status },
        });

        revalidatePath("/admin/agenda");
        revalidatePath("/secretaire/agenda");
        revalidatePath("/reception/agenda");
        return { success: true, data: reminder };
    } catch (error) {
        console.error("Error updating reminder:", error);
        return { success: false, error: "Erreur lors de la mise à jour du rappel" };
    }
}

export async function deleteReminder(id: string) {
    try {
        await requireSession(["ADMIN"]);

        await prisma.maintenanceReminder.delete({ where: { id } });

        revalidatePath("/admin/agenda");
        revalidatePath("/secretaire/agenda");
        revalidatePath("/reception/agenda");
        return { success: true };
    } catch (error) {
        console.error("Error deleting reminder:", error);
        return { success: false, error: "Erreur lors de la suppression du rappel" };
    }
}

export async function sendReminderEmailAction(reminderId: string) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);

        const reminder = await prisma.maintenanceReminder.findUnique({
            where: { id: reminderId },
            include: {
                vehicle: {
                    include: { owner: true },
                },
            },
        });

        if (!reminder) {
            return { success: false, error: "Rappel introuvable" };
        }

        const client = reminder.vehicle.owner;
        if (!client.email) {
            return { success: false, error: "Le client n'a pas d'adresse email enregistrée" };
        }

        // Load garage info from preferences defaults
        const garageName = "RV 69 Premium Garage";
        const garagePhone = "+221 33 824 69 69";
        const garageEmail = "contact@rv69garage.sn";

        const result = await sendReminderEmail({
            to: client.email,
            clientName: client.name,
            vehicleBrand: reminder.vehicle.brand,
            vehicleModel: reminder.vehicle.model,
            vehiclePlate: reminder.vehicle.plate,
            reminderType: reminder.type,
            dueDate: new Date(reminder.dueDate).toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
            }),
            garageName,
            garagePhone,
            garageEmail,
        });

        if (result.success) {
            await prisma.maintenanceReminder.update({
                where: { id: reminderId },
                data: {
                    status: "Envoyé",
                    emailSentAt: new Date(),
                },
            });

            revalidatePath("/admin/agenda");
            revalidatePath("/secretaire/agenda");
            return { success: true, message: `Email de rappel envoyé à ${client.email}` };
        }

        return { success: false, error: result.error };
    } catch (error: any) {
        console.error("Error sending reminder email:", error);
        return { success: false, error: error?.message || "Erreur lors de l'envoi de l'email" };
    }
}

export async function getVehiclesForReminder() {
    try {
        await requireSession();

        const vehicles = await prisma.vehicle.findMany({
            include: { owner: true },
            orderBy: { brand: "asc" },
        });

        return { success: true, data: vehicles };
    } catch (error) {
        console.error("Error fetching vehicles for reminder:", error);
        return { success: false, error: "Erreur lors de la récupération des véhicules" };
    }
}
