"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const InterventionSchema = z.object({
    clientId: z.string().min(1),
    vehicleId: z.string().min(1),
    selectedServices: z.array(z.string()).min(1),
    addedProducts: z.array(z.object({
        id: z.string(),
        name: z.string(),
        price: z.number(),
        quantity: z.number()
    })).optional(),
    symptoms: z.string().min(1),
    dateIn: z.string().optional(),
    status: z.string().default("En attente"),
    cost: z.coerce.number().default(0),
    condition: z.string().optional(),
    cleanliness: z.string().optional(),
    fuelLevel: z.string().optional(),
    paymentMethod: z.string().optional(),
    paymentStatus: z.string().optional(),
});

export async function getInterventions() {
    try {
        await requireSession();
        const interventions = await prisma.intervention.findMany({
            include: {
                client: true,
                vehicle: true,
                invoice: true,
            },
            orderBy: { dateIn: "desc" }
        });
        const serializedInterventions = interventions.map(intervention => ({
            ...intervention,
            dateIn: intervention.dateIn.toISOString(),
            dateOut: intervention.dateOut ? intervention.dateOut.toISOString() : null,
            vehicle: {
                ...intervention.vehicle,
                createdAt: intervention.vehicle.createdAt.toISOString()
            },
            client: {
                ...intervention.client,
                joinedAt: intervention.client.joinedAt.toISOString()
            },
            invoice: intervention.invoice ? {
                ...intervention.invoice,
                date: intervention.invoice.date.toISOString()
            } : null
        }));
        return { success: true, data: serializedInterventions };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

export async function createIntervention(data: any) {
    try {
        await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE"]);
        const validatedData = InterventionSchema.parse(data);

        const {
            clientId,
            vehicleId,
            paymentMethod,
            paymentStatus,
            selectedServices,
            addedProducts,
            dateIn,
            ...otherData
        } = validatedData;
        const year = new Date().getFullYear();

        // Generate collision-free custom ID for Intervention (INT-YYYY-NNN)
        const existingIntIds = await prisma.intervention.findMany({
            where: { customId: { startsWith: `INT-${year}-` } },
            select: { customId: true },
        });
        const maxIntSeq = existingIntIds.reduce((max, row) => {
            const num = parseInt(row.customId?.split("-")[2] || "0", 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const customId = `INT-${year}-${(maxIntSeq + 1).toString().padStart(3, "0")}`;

        // Prepare data for Prisma (exclude scalar clientId/vehicleId since connect is used)
        const intervention = await prisma.intervention.create({
            data: {
                ...otherData,
                dateIn: dateIn ? new Date(dateIn) : new Date(),
                type: selectedServices.join(", "),
                services: selectedServices as any,
                products: (addedProducts || []) as any,
                customId,
                client: { connect: { id: clientId } },
                vehicle: { connect: { id: vehicleId } },
            },
        });

        // Create Invoice if immediate payment or pending invoice requested
        if (
            (paymentStatus === "Encaisser maintenant" || paymentStatus === "Facture en attente") &&
            validatedData.cost > 0
        ) {
            const existingFacIds = await prisma.invoice.findMany({
                where: { customId: { startsWith: `FAC-${year}-` } },
                select: { customId: true },
            });
            const maxFacSeq = existingFacIds.reduce((max, row) => {
                const num = parseInt(row.customId?.split("-")[2] || "0", 10);
                return Number.isNaN(num) ? max : Math.max(max, num);
            }, 0);
            const invCustomId = `FAC-${year}-${(maxFacSeq + 1).toString().padStart(3, "0")}`;
            const isPaidNow = paymentStatus === "Encaisser maintenant";

            await prisma.invoice.create({
                data: {
                    amount: validatedData.cost,
                    method: isPaidNow ? (paymentMethod || "Espèces") : null,
                    status: isPaidNow ? "Payée" : "En attente",
                    customId: invCustomId,
                    interventionId: intervention.id,
                },
            });

            // Update Intervention Status to Facturée
            await prisma.intervention.update({
                where: { id: intervention.id },
                data: { status: "Facturée" },
            });
        }

        revalidatePath("/admin");
        revalidatePath("/admin/intervention");
        revalidatePath("/admin/facture");
        revalidatePath("/admin/paiement");
        revalidatePath("/secretaire");
        revalidatePath("/secretaire/intervention");
        revalidatePath("/secretaire/facture");
        revalidatePath("/secretaire/paiement");
        revalidatePath("/secretaire/paiement/nouveau");
        revalidatePath("/reception");
        revalidatePath("/reception/intervention");
        revalidatePath("/atelier");
        return {
            success: true,
            data: {
                ...intervention,
                dateIn: intervention.dateIn.toISOString(),
                dateOut: intervention.dateOut ? intervention.dateOut.toISOString() : null,
            },
        };
    } catch (error) {
        console.error("Create Intervention Error:", error);
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        return { success: false, error: "Erreur lors de la création de l'intervention" };
    }
}

export async function updateIntervention(id: string, data: any) {
    try {
        await requireSession();
        const intervention = await prisma.intervention.update({
            where: { id },
            data,
        });
        revalidatePath("/admin/intervention");
        revalidatePath("/atelier");
        revalidatePath("/reception");
        return { success: true, data: intervention };
    } catch (error) {
        return { success: false, error: "Erreur lors de la mise à jour" };
    }
}

export async function getInterventionById(id: string) {
    try {
        await requireSession();
        const intervention = await prisma.intervention.findUnique({
            where: { id },
            include: {
                client: true,
                vehicle: true,
                invoice: true,
            }
        });
        if (!intervention) return { success: false, error: "Intervention introuvable" };
        return {
            success: true,
            data: {
                ...intervention,
                dateIn: intervention.dateIn.toISOString(),
                dateOut: intervention.dateOut ? intervention.dateOut.toISOString() : null,
                client: {
                    ...intervention.client,
                    joinedAt: intervention.client.joinedAt.toISOString(),
                },
                vehicle: {
                    ...intervention.vehicle,
                    createdAt: intervention.vehicle.createdAt.toISOString(),
                },
                invoice: intervention.invoice
                    ? {
                          ...intervention.invoice,
                          date: intervention.invoice.date.toISOString(),
                      }
                    : null,
            },
        };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

export async function deleteIntervention(id: string) {
    try {
        await requireSession(["ADMIN", "RECEPTION"]);
        await prisma.$transaction(async (tx) => {
            await tx.invoice.deleteMany({ where: { interventionId: id } });
            await tx.intervention.delete({ where: { id } });
        });
        revalidatePath("/admin");
        revalidatePath("/admin/intervention");
        revalidatePath("/reception");
        revalidatePath("/atelier");
        return { success: true };
    } catch {
        return { success: false, error: "Erreur lors de la suppression de l'intervention" };
    }
}
