"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getConditionLabel, roundMoney, roundQty } from "@/lib/inventory";

function serializeInvoiceRecord(inv: any) {
    const amount = roundMoney(Number(inv.amount ?? 0));
    const paidAmount = roundMoney(Number(inv.paidAmount ?? (inv.status === "Payée" ? amount : 0)));
    const remainingAmount = Math.max(0, roundMoney(amount - paidAmount));

    return {
        ...inv,
        amount,
        paidAmount,
        remainingAmount,
        isFinalized: Boolean(inv.isFinalized || inv.status === "Payée"),
        finalizedAt: inv.finalizedAt ? inv.finalizedAt.toISOString() : null,
        date: inv.date instanceof Date ? inv.date.toISOString() : String(inv.date),
        itemsSnapshot: Array.isArray(inv.itemsSnapshot) ? inv.itemsSnapshot : null,
        ...(inv.intervention
            ? {
                intervention: {
                    ...inv.intervention,
                    cost: roundMoney(Number(inv.intervention.cost ?? 0)),
                    dateIn:
                        inv.intervention.dateIn instanceof Date
                            ? inv.intervention.dateIn.toISOString()
                            : String(inv.intervention.dateIn),
                    dateOut: inv.intervention.dateOut
                        ? inv.intervention.dateOut instanceof Date
                            ? inv.intervention.dateOut.toISOString()
                            : String(inv.intervention.dateOut)
                        : null,
                    items: Array.isArray(inv.intervention.items)
                        ? inv.intervention.items.map((it: any) => ({
                            ...it,
                            quantity: roundQty(Number(it.quantity ?? 0)),
                            unitPrice: roundMoney(Number(it.unitPrice ?? 0)),
                            totalPrice: roundMoney(Number(it.totalPrice ?? 0)),
                            createdAt: it.createdAt instanceof Date ? it.createdAt.toISOString() : String(it.createdAt || ""),
                            updatedAt: it.updatedAt instanceof Date ? it.updatedAt.toISOString() : String(it.updatedAt || ""),
                        }))
                        : [],
                    client: inv.intervention.client
                        ? {
                            ...inv.intervention.client,
                            joinedAt:
                                inv.intervention.client.joinedAt instanceof Date
                                    ? inv.intervention.client.joinedAt.toISOString()
                                    : String(inv.intervention.client.joinedAt),
                        }
                        : undefined,
                    vehicle: inv.intervention.vehicle
                        ? {
                            ...inv.intervention.vehicle,
                            firstRegistrationDate: inv.intervention.vehicle.firstRegistrationDate
                                ? inv.intervention.vehicle.firstRegistrationDate.toISOString()
                                : null,
                            technicalControlValidUntil: inv.intervention.vehicle.technicalControlValidUntil
                                ? inv.intervention.vehicle.technicalControlValidUntil.toISOString()
                                : null,
                            insuranceValidUntil: inv.intervention.vehicle.insuranceValidUntil
                                ? inv.intervention.vehicle.insuranceValidUntil.toISOString()
                                : null,
                            createdAt:
                                inv.intervention.vehicle.createdAt instanceof Date
                                    ? inv.intervention.vehicle.createdAt.toISOString()
                                    : String(inv.intervention.vehicle.createdAt),
                        }
                        : undefined,
                },
            }
            : {}),
    };
}

function revalidateInvoicePaths(interventionId?: string) {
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
    if (interventionId) {
        revalidatePath(`/admin/intervention/${interventionId}`);
        revalidatePath(`/reception/intervention/${interventionId}`);
        revalidatePath(`/secretaire/intervention/${interventionId}`);
    }
}

export async function getInvoices() {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const invoices = await prisma.invoice.findMany({
            include: {
                intervention: {
                    include: {
                        client: true,
                        vehicle: true,
                        items: { orderBy: { createdAt: "asc" } },
                    },
                },
            },
            orderBy: { date: "desc" },
        });

        return { success: true, data: invoices.map(serializeInvoiceRecord) };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

export async function createInvoice(data: any) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);
        const {
            interventionId,
            amount,
            status = "En attente",
            method,
            date,
            customLines,
            finalize,
        } = data;

        const year = new Date().getFullYear();

        const invoice = await prisma.$transaction(async (tx) => {
            const existing = await tx.invoice.findUnique({
                where: { interventionId },
                include: {
                    intervention: {
                        include: { items: true },
                    },
                },
            });
            if (existing) {
                return existing;
            }

            const intervention = await tx.intervention.findUnique({
                where: { id: interventionId },
                include: { items: { orderBy: { createdAt: "asc" } } },
            });
            if (!intervention) {
                throw new Error("Intervention introuvable.");
            }

            const existingFacIds = await tx.invoice.findMany({
                where: { customId: { startsWith: `FAC-${year}-` } },
                select: { customId: true },
            });
            const maxFacSeq = existingFacIds.reduce((max, row) => {
                const num = parseInt(row.customId?.split("-")[2] || "0", 10);
                return Number.isNaN(num) ? max : Math.max(max, num);
            }, 0);
            const customId = `FAC-${year}-${(maxFacSeq + 1).toString().padStart(3, "0")}`;

            // Reconstruire les lignes et valider côté serveur
            const serviceNames: string[] = Array.isArray(intervention.services)
                ? intervention.services.map(String)
                : intervention.type
                    ? intervention.type.split(",").map((s: string) => s.trim()).filter(Boolean)
                    : [];

            const catalogServices =
                serviceNames.length > 0
                    ? await tx.service.findMany({ where: { name: { in: serviceNames } } })
                    : [];

            const snapshotLines: any[] = [
                ...serviceNames.map((name) => {
                    const found = catalogServices.find((s) => s.name === name);
                    const svcPrice = found ? roundMoney(Number(found.price)) : 0;
                    return {
                        type: "service",
                        description: name,
                        category: "Prestation",
                        condition: null,
                        unit: "Prestation",
                        quantity: 1,
                        unitPriceHT: roundMoney(svcPrice / 1.2),
                        unitPrice: svcPrice,
                        totalPrice: svcPrice,
                    };
                }),
                ...intervention.items.map((it) => ({
                    type: "product",
                    productId: it.productId,
                    description: it.productName,
                    reference: it.productReference,
                    category: "Pièce / Produit",
                    condition: getConditionLabel(it.condition),
                    unit: it.unit,
                    quantity: roundQty(Number(it.quantity)),
                    unitPriceHT: roundMoney(Number(it.unitPrice) / 1.2),
                    unitPrice: roundMoney(Number(it.unitPrice)),
                    totalPrice: roundMoney(Number(it.totalPrice)),
                })),
            ];

            if (Array.isArray(customLines)) {
                for (const cl of customLines) {
                    const qty = roundQty(Number(cl.quantity) || 1);
                    const unitPrice = roundMoney(Math.max(0, Number(cl.unitPrice ?? cl.price) || 0));
                    if (cl.description && qty > 0) {
                        snapshotLines.push({
                            type: "custom",
                            description: String(cl.description),
                            category: "Divers",
                            condition: null,
                            unit: cl.unit || "Unité",
                            quantity: qty,
                            unitPriceHT: roundMoney(unitPrice / 1.2),
                            unitPrice,
                            totalPrice: roundMoney(qty * unitPrice),
                        });
                    }
                }
            }

            const serverCalculatedTotal = roundMoney(
                snapshotLines.reduce((sum, l) => sum + Number(l.totalPrice || 0), 0)
            );
            const requestedAmount = roundMoney(Math.max(0, parseFloat(String(amount ?? 0)) || 0));

            // Si des lignes structurées existent avec un total > 0, le total serveur prévaut (sauf ajustement explicite si aucune ligne chiffrée)
            const authoritativeAmount =
                serverCalculatedTotal > 0
                    ? serverCalculatedTotal
                    : requestedAmount > 0
                        ? requestedAmount
                        : roundMoney(Number(intervention.cost || 0));

            const isPaid = status === "Payée";
            const isFinalized = isPaid || Boolean(finalize);

            const newInvoice = await tx.invoice.create({
                data: {
                    customId,
                    interventionId,
                    amount: authoritativeAmount,
                    paidAmount: isPaid ? authoritativeAmount : 0,
                    status,
                    isFinalized,
                    finalizedAt: isFinalized ? new Date() : null,
                    method: isPaid ? method || "CB" : method || null,
                    date: date ? new Date(date) : new Date(),
                    itemsSnapshot: snapshotLines as any,
                },
            });

            await tx.intervention.update({
                where: { id: interventionId },
                data: {
                    status: "Facturée",
                    cost: authoritativeAmount,
                },
            });

            return newInvoice;
        }, { maxWait: 10000, timeout: 25000 });

        revalidateInvoicePaths(interventionId);
        return {
            success: true,
            data: serializeInvoiceRecord(invoice),
        };
    } catch (error: any) {
        console.error("Create Invoice Error:", error);
        return { success: false, error: error?.message || "Erreur lors de la création de la facture" };
    }
}

export async function finalizeInvoice(id: string) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const inv = await prisma.invoice.findUnique({ where: { id } });
        if (!inv) return { success: false, error: "Facture introuvable." };
        if (inv.status === "Annulée") return { success: false, error: "Facture annulée." };

        const updated = await prisma.invoice.update({
            where: { id },
            data: {
                isFinalized: true,
                finalizedAt: inv.finalizedAt || new Date(),
            },
        });
        revalidateInvoicePaths(updated.interventionId);
        return { success: true, data: serializeInvoiceRecord(updated) };
    } catch {
        return { success: false, error: "Erreur lors de la finalisation de la facture." };
    }
}

export async function updateInvoiceStatus(
    id: string,
    status: string,
    options?: { method?: string; date?: string; partialPaymentAmount?: number }
) {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const existing = await prisma.invoice.findUnique({ where: { id } });
        if (!existing) return { success: false, error: "Facture introuvable." };

        if (existing.status === "Payée" && status !== "Payée") {
            return {
                success: false,
                error: "Une facture déjà encaissée est verrouillée et ne peut plus être modifiée.",
            };
        }

        const totalAmount = roundMoney(Number(existing.amount));
        const currentPaid = roundMoney(Number(existing.paidAmount ?? 0));

        const updateData: any = { status };
        if (options?.method) {
            updateData.method = options.method;
        }
        if (options?.date) {
            updateData.date = new Date(options.date);
        }

        if (status === "Payée") {
            updateData.paidAmount = totalAmount;
            updateData.isFinalized = true;
            updateData.finalizedAt = existing.finalizedAt || new Date();
        } else if (options?.partialPaymentAmount && options.partialPaymentAmount > 0) {
            const added = roundMoney(options.partialPaymentAmount);
            const nextPaid = Math.min(totalAmount, roundMoney(currentPaid + added));
            updateData.paidAmount = nextPaid;
            if (nextPaid >= totalAmount) {
                updateData.status = "Payée";
                updateData.isFinalized = true;
                updateData.finalizedAt = existing.finalizedAt || new Date();
            }
        }

        const updated = await prisma.invoice.update({
            where: { id },
            data: updateData,
        });

        if (updated.status === "Payée") {
            await prisma.intervention.update({
                where: { id: updated.interventionId },
                data: { status: "Facturée" },
            });
        }

        revalidateInvoicePaths(updated.interventionId);
        return { success: true, data: serializeInvoiceRecord(updated) };
    } catch (error) {
        return { success: false, error: "Erreur lors de la mise à jour du statut" };
    }
}
