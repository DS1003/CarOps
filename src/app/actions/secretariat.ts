"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function getSecretariatStats() {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const [invoices, clientsCount, products, readyInterventions] = await Promise.all([
            prisma.invoice.findMany({
                include: {
                    intervention: {
                        include: {
                            client: true,
                            vehicle: true,
                        },
                    },
                },
                orderBy: { date: "desc" },
            }),
            prisma.client.count(),
            prisma.product.findMany(),
            prisma.intervention.findMany({
                where: {
                    status: "Terminé",
                    invoice: null,
                },
                include: {
                    client: true,
                    vehicle: true,
                },
                orderBy: { dateIn: "desc" },
            }),
        ]);

        const productsCount = products.filter((p) => Number(p.stock) <= Number(p.minStock)).length;

        const paidInvoices = invoices.filter((i) => i.status === "Payée");
        const totalEncaisse = paidInvoices.reduce((sum, i) => sum + Number(i.amount), 0);

        const pendingInvoices = invoices.filter(
            (i) => i.status === "En attente" || i.status === "En retard"
        );
        const totalPendingAmount = pendingInvoices.reduce((sum, i) => sum + Number(i.amount), 0);
        const recentPaid = paidInvoices.slice(0, 5);

        const methodMap: Record<string, number> = {};
        for (const inv of paidInvoices) {
            const m = inv.method || "Non spécifié";
            methodMap[m] = (methodMap[m] || 0) + Number(inv.amount);
        }
        const methodBreakdown = Object.entries(methodMap).map(([method, amount]) => ({
            method,
            amount,
        }));

        return {
            success: true,
            data: {
                stats: [
                    { label: "Clients Actifs", value: clientsCount.toString(), color: "text-blue-500" },
                    { label: "Factures Émises", value: invoices.length.toString(), color: "text-purple-500" },
                    { label: "Montant Encaissé", value: `${totalEncaisse.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} F CFA`, color: "text-emerald-500" },
                    { label: "Alertes Stock", value: productsCount.toString(), color: "text-red-500" },
                ],
                totalEncaisse,
                totalPendingAmount,
                methodBreakdown,
                pendingInvoices: pendingInvoices.map((inv) => ({
                    id: inv.id,
                    customId: inv.customId || inv.id.slice(0, 8),
                    status: inv.status,
                    isFinalized: Boolean(inv.isFinalized),
                    paidAmount: Number(inv.paidAmount ?? 0),
                    itemsSnapshot: Array.isArray(inv.itemsSnapshot) ? inv.itemsSnapshot : null,
                    method: inv.method,
                    interventionId: inv.interventionId,
                    interventionStatus: inv.intervention.status,
                    clientName: inv.intervention.client.name,
                    clientPhone: inv.intervention.client.phone,
                    clientEmail: inv.intervention.client.email,
                    clientAddress: inv.intervention.client.address,
                    clientCity: inv.intervention.client.city,
                    vehicleLabel: `${inv.intervention.vehicle.brand} ${inv.intervention.vehicle.model} (${inv.intervention.vehicle.plate})`,
                    vehicleBrand: inv.intervention.vehicle.brand,
                    vehicleModel: inv.intervention.vehicle.model,
                    vehiclePlate: inv.intervention.vehicle.plate,
                    vehicleYear: inv.intervention.vehicle.year,
                    vehicleMileage: inv.intervention.vehicle.mileage,
                    interventionType: inv.intervention.type,
                    symptoms: inv.intervention.symptoms,
                    date: inv.date.toISOString(),
                    amount: Number(inv.amount),
                })),
                readyInterventions: readyInterventions.map((int) => ({
                    id: int.id,
                    customId: int.customId || int.id.slice(0, 8),
                    type: int.type,
                    cost: Number(int.cost),
                    dateIn: int.dateIn.toISOString(),
                    clientName: int.client.name,
                    vehicleLabel: `${int.vehicle.brand} ${int.vehicle.model} (${int.vehicle.plate})`,
                })),
                recentActivity: recentPaid.map((inv) => ({
                    id: inv.id,
                    customId: inv.customId || inv.id.slice(0, 8),
                    clientName: inv.intervention.client.name,
                    vehicleLabel: `${inv.intervention.vehicle.brand} ${inv.intervention.vehicle.model}`,
                    amount: Number(inv.amount),
                    method: inv.method || "Non spécifié",
                    date: inv.date.toISOString(),
                })),
            },
        };
    } catch (error) {
        console.error("Secretariat Stats Error:", error);
        return { success: false, error: "Erreur" };
    }
}

export async function getSecretaireLiveAlerts() {
    try {
        await requireSession(["ADMIN", "SECRETAIRE"]);
        const [unbilledInterventions, pendingInvoices] = await Promise.all([
            prisma.intervention.findMany({
                where: { status: "Terminé", invoice: null },
                include: { client: true, vehicle: true },
                orderBy: { dateIn: "desc" },
                take: 5,
            }),
            prisma.invoice.findMany({
                where: { status: { in: ["En attente", "En retard"] } },
                include: {
                    intervention: {
                        include: { client: true, vehicle: true },
                    },
                },
                orderBy: { date: "desc" },
                take: 5,
            }),
        ]);

        return {
            success: true,
            data: {
                unbilledInterventions: unbilledInterventions.map((int) => ({
                    id: int.id,
                    customId: int.customId || int.id.slice(0, 8),
                    clientName: int.client.name,
                    vehicleLabel: `${int.vehicle.brand} ${int.vehicle.model} (${int.vehicle.plate})`,
                    cost: Number(int.cost),
                })),
                pendingInvoices: pendingInvoices.map((inv) => ({
                    id: inv.id,
                    customId: inv.customId || inv.id.slice(0, 8),
                    clientName: inv.intervention.client.name,
                    vehicleLabel: `${inv.intervention.vehicle.brand} ${inv.intervention.vehicle.model}`,
                    amount: Number(inv.amount),
                    status: inv.status,
                })),
            },
        };
    } catch {
        return {
            success: false,
            data: { unbilledInterventions: [], pendingInvoices: [] },
        };
    }
}
