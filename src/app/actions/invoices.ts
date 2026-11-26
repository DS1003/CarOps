"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getInvoices() {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const invoices = await prisma.invoice.findMany({
            include: {
                intervention: {
                    include: {
                        client: true,
                        vehicle: true,
                    }
                }
            },
            orderBy: { date: "desc" }
        });

        const serializedInvoices = invoices.map(inv => ({
            ...inv,
            date: inv.date.toISOString(),
            intervention: {
                ...inv.intervention,
                dateIn: inv.intervention.dateIn.toISOString(),
                dateOut: inv.intervention.dateOut?.toISOString() || null,
                client: {
                    ...inv.intervention.client,
                    joinedAt: inv.intervention.client.joinedAt.toISOString(),
                },
                vehicle: {
                    ...inv.intervention.vehicle,
                    createdAt: inv.intervention.vehicle.createdAt.toISOString(),
                }
            }
        }));

        return { success: true, data: serializedInvoices };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

export async function createInvoice(data: any) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);
        const { interventionId, amount, status = "En attente", method, date } = data;

        const year = new Date().getFullYear();
        const existingFacIds = await prisma.invoice.findMany({
            where: { customId: { startsWith: `FAC-${year}-` } },
            select: { customId: true },
        });
        const maxFacSeq = existingFacIds.reduce((max, row) => {
            const num = parseInt(row.customId?.split("-")[2] || "0", 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const customId = `FAC-${year}-${(maxFacSeq + 1).toString().padStart(3, "0")}`;

        const invoice = await prisma.$transaction(async (tx) => {
            const existing = await tx.invoice.findUnique({
                where: { interventionId },
            });
            if (existing) {
                return existing;
            }

            const newInvoice = await tx.invoice.create({
                data: {
                    customId,
                    interventionId,
                    amount: parseFloat(amount),
                    status,
                    method: status === "Payée" ? (method || "CB") : (method || null),
                    date: date ? new Date(date) : new Date(),
                },
            });

            // Mark intervention as invoiced
            await tx.intervention.update({
                where: { id: interventionId },
                data: { status: "Facturée" },
            });

            return newInvoice;
        });

        revalidatePath("/secretaire");
        revalidatePath("/secretaire/facture");
        revalidatePath("/secretaire/facture/nouveau");
        revalidatePath("/secretaire/paiement");
        revalidatePath("/secretaire/paiement/nouveau");
        revalidatePath("/secretaire/intervention");
        revalidatePath("/admin");
        revalidatePath("/admin/facture");
        revalidatePath("/admin/paiement");
        revalidatePath("/admin/intervention");
        revalidatePath(`/admin/intervention/${interventionId}`);
        return {
            success: true,
            data: {
                ...invoice,
                date: invoice.date.toISOString(),
            },
        };
    } catch (error) {
        console.error("Create Invoice Error:", error);
        return { success: false, error: "Erreur lors de la création de la facture" };
    }
}

export async function updateInvoiceStatus(
    id: string,
    status: string,
    options?: { method?: string; date?: string }
) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const updateData: any = { status };
        if (options?.method) {
            updateData.method = options.method;
        }
        if (options?.date) {
            updateData.date = new Date(options.date);
        }
        const updated = await prisma.invoice.update({
            where: { id },
            data: updateData,
        });
        if (status === "Payée") {
            await prisma.intervention.update({
                where: { id: updated.interventionId },
                data: { status: "Facturée" },
            });
        }
        revalidatePath("/secretaire");
        revalidatePath("/secretaire/facture");
        revalidatePath("/secretaire/paiement");
        revalidatePath("/secretaire/paiement/nouveau");
        revalidatePath("/secretaire/intervention");
        revalidatePath("/admin");
        revalidatePath("/admin/facture");
        revalidatePath("/admin/paiement");
        revalidatePath("/admin/intervention");
        revalidatePath(`/admin/intervention/${updated.interventionId}`);
        return { success: true };
    } catch (error) {
        return { success: false, error: "Erreur lors de la mise à jour du statut" };
    }
}
