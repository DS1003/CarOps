"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import {
    startOfDay,
    startOfWeek,
    startOfMonth,
    startOfQuarter,
    startOfYear,
    subDays,
    subWeeks,
    subMonths,
    subQuarters,
    subYears,
    endOfMonth,
} from "date-fns";

export type DashboardPeriod = "today" | "week" | "month" | "quarter" | "year" | "all";

function getPeriodRange(period: DashboardPeriod, now: Date) {
    switch (period) {
        case "all":
            return {
                start: new Date(0),
                prevStart: new Date(0),
            };
        case "today":
            return {
                start: startOfDay(now),
                prevStart: startOfDay(subDays(now, 1)),
            };
        case "week":
            return {
                start: startOfWeek(now, { weekStartsOn: 1 }),
                prevStart: startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 }),
            };
        case "quarter":
            return {
                start: startOfQuarter(now),
                prevStart: startOfQuarter(subQuarters(now, 1)),
            };
        case "year":
            return {
                start: startOfYear(now),
                prevStart: startOfYear(subYears(now, 1)),
            };
        case "month":
        default:
            return {
                start: startOfMonth(now),
                prevStart: startOfMonth(subMonths(now, 1)),
            };
    }
}

export async function getDashboardStats(period: DashboardPeriod = "month") {
    try {
        await requireSession(["ADMIN"]);
        const now = new Date();
        const { start: periodStart, prevStart: prevPeriodStart } = getPeriodRange(
            period,
            now
        );

        const [
            clientsCount,
            newClientsCount,
            prevClientsCount,
            vehiclesCount,
            newVehiclesCount,
            prevVehiclesCount,
            totalInterventionsCount,
            interventions,
            periodInterventionsCount,
            prevInterventionsCount,
            invoices,
            prevInvoices,
            allIntervTypes,
            waitingCount,
            inProgressCount,
            unbilledInterventions,
            pendingInvoices,
            allPaidInvoices,
            allProducts,
        ] = await Promise.all([
            prisma.client.count(),
            prisma.client.count({ where: { joinedAt: { gte: periodStart } } }),
            prisma.client.count({
                where: { joinedAt: { gte: prevPeriodStart, lt: periodStart } },
            }),
            prisma.vehicle.count(),
            prisma.vehicle.count({ where: { createdAt: { gte: periodStart } } }),
            prisma.vehicle.count({
                where: { createdAt: { gte: prevPeriodStart, lt: periodStart } },
            }),
            prisma.intervention.count(),
            prisma.intervention.findMany({
                orderBy: { dateIn: "desc" },
                take: 12,
                include: {
                    client: true,
                    vehicle: true,
                },
            }),
            prisma.intervention.count({ where: { dateIn: { gte: periodStart } } }),
            prisma.intervention.count({
                where: { dateIn: { gte: prevPeriodStart, lt: periodStart } },
            }),
            prisma.invoice.findMany({
                where: { status: "Payée", date: { gte: periodStart } },
            }),
            prisma.invoice.findMany({
                where: { status: "Payée", date: { gte: prevPeriodStart, lt: periodStart } },
            }),
            prisma.intervention.findMany({
                where: { dateIn: { gte: periodStart } },
                select: { type: true },
            }),
            prisma.intervention.count({ where: { status: "En attente" } }),
            prisma.intervention.count({ where: { status: "En cours" } }),
            prisma.intervention.findMany({
                where: { status: "Terminé", invoice: null },
                select: { id: true, cost: true },
            }),
            prisma.invoice.findMany({
                where: { status: { in: ["En attente", "En retard"] } },
                select: { id: true, amount: true },
            }),
            prisma.invoice.findMany({
                where: { status: "Payée" },
                orderBy: { date: "desc" },
                include: {
                    intervention: {
                        include: {
                            client: true,
                            vehicle: true,
                        },
                    },
                },
            }),
            prisma.product.findMany({
                orderBy: { stock: "asc" },
            }),
        ]);

        const currentRevenue = invoices.reduce((sum, inv) => sum + Number(inv.amount), 0);
        const prevRevenue = prevInvoices.reduce((sum, inv) => sum + Number(inv.amount), 0);

        const calculateTrend = (current: number, prev: number) => {
            if (prev === 0) return current > 0 ? "+100%" : "0%";
            const diff = ((current - prev) / prev) * 100;
            return `${diff >= 0 ? "+" : ""}${diff.toFixed(0)}%`;
        };

        const revenueTrend = calculateTrend(currentRevenue, prevRevenue);
        const clientTrend = calculateTrend(newClientsCount, prevClientsCount);
        const vehicleTrend = calculateTrend(newVehiclesCount, prevVehiclesCount);
        const interventionTrend = calculateTrend(
            periodInterventionsCount,
            prevInterventionsCount
        );

        // Donut distribution (fallback to all if period has 0)
        const sourceTypes =
            allIntervTypes.length > 0
                ? allIntervTypes
                : await prisma.intervention.findMany({ select: { type: true } });

        const serviceDistribution: Record<string, number> = {};
        sourceTypes.forEach((int) => {
            serviceDistribution[int.type] = (serviceDistribution[int.type] || 0) + 1;
        });

        const donutData = Object.keys(serviceDistribution).map((key, index) => ({
            name: key,
            value: serviceDistribution[key],
            color: ["#E31B23", "#111827", "#4B5563", "#9CA3AF", "#D1D5DB"][
                index % 5
            ],
        }));

        // Revenue over the last 6 months
        const sixMonthsAgo = startOfMonth(subMonths(now, 5));
        const historicalInvoices = await prisma.invoice.findMany({
            where: {
                status: "Payée",
                date: { gte: sixMonthsAgo },
            },
            select: { amount: true, date: true },
        });

        const barChartData = [];
        for (let i = 5; i >= 0; i--) {
            const mStart = startOfMonth(subMonths(now, i));
            const mEnd = endOfMonth(subMonths(now, i));
            const monthName = mStart.toLocaleString("fr-FR", { month: "short" });

            const monthlyTotal = historicalInvoices
                .filter((inv) => inv.date >= mStart && inv.date <= mEnd)
                .reduce((sum, inv) => sum + Number(inv.amount), 0);

            barChartData.push({
                name: monthName,
                value: monthlyTotal,
            });
        }

        // Payment methods breakdown from real DB paid invoices
        const totalAllPaid = allPaidInvoices.reduce((s, inv) => s + Number(inv.amount), 0);
        const methodTotals: Record<string, { amount: number; count: number }> = {};
        for (const inv of allPaidInvoices) {
            const m = inv.method || "Non spécifié";
            if (!methodTotals[m]) methodTotals[m] = { amount: 0, count: 0 };
            methodTotals[m].amount += Number(inv.amount);
            methodTotals[m].count += 1;
        }
        const paymentMethodsBreakdown = Object.entries(methodTotals)
            .map(([method, info]) => ({
                method,
                amount: info.amount,
                count: info.count,
                percentage: totalAllPaid > 0 ? Math.round((info.amount / totalAllPaid) * 100) : 0,
            }))
            .sort((a, b) => b.amount - a.amount);

        const lowStockProducts = allProducts
            .filter((p) => Number(p.stock) <= Number(p.minStock))
            .slice(0, 5);

        return {
            success: true,
            data: {
                period,
                stats: [
                    {
                        label: "Clients Actifs",
                        value: clientsCount.toString(),
                        trend: clientTrend,
                        trendType: clientTrend.startsWith("+") ? "up" : "down",
                    },
                    {
                        label: "Véhicules",
                        value: vehiclesCount.toString(),
                        trend: vehicleTrend,
                        trendType: vehicleTrend.startsWith("+") ? "up" : "down",
                    },
                    {
                        label: "Opérations Globales",
                        value: totalInterventionsCount.toString(),
                        trend: interventionTrend,
                        trendType: interventionTrend.startsWith("+") ? "up" : "down",
                    },
                    {
                        label: "Chiffre d'Affaires",
                        value: `${currentRevenue.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} F CFA`,
                        trend: revenueTrend,
                        trendType: revenueTrend.startsWith("+") ? "up" : "down",
                    },
                ],
                operationalStats: {
                    waitingCount,
                    inProgressCount,
                    unbilledCount: unbilledInterventions.length,
                    unbilledAmount: unbilledInterventions.reduce((s, i) => s + Number(i.cost), 0),
                    pendingInvoicesCount: pendingInvoices.length,
                    pendingInvoicesAmount: pendingInvoices.reduce((s, i) => s + Number(i.amount), 0),
                    lowStockCount: allProducts.filter((p) => Number(p.stock) <= Number(p.minStock)).length,
                },
                paymentMethodsBreakdown,
                recentPayments: allPaidInvoices.slice(0, 5).map((inv) => ({
                    id: inv.id,
                    customId: inv.customId || inv.id.slice(0, 8),
                    clientName: inv.intervention.client.name,
                    vehicleLabel: `${inv.intervention.vehicle.brand} ${inv.intervention.vehicle.model}`,
                    method: inv.method || "Non spécifié",
                    amount: Number(inv.amount),
                    date: inv.date.toISOString(),
                })),
                lowStockProducts: lowStockProducts.map((p) => ({
                    id: p.id,
                    name: p.name,
                    category: p.category,
                    unit: p.unit,
                    condition: p.condition,
                    stock: Number(p.stock),
                    minStock: Number(p.minStock),
                    price: Number(p.price),
                })),
                recentInterventions: interventions.map((int) => ({
                    id: int.id,
                    customId: int.customId || "INT-" + int.id.slice(-4).toUpperCase(),
                    client: int.client.name,
                    vehicle: `${int.vehicle.brand} ${int.vehicle.model}`,
                    status: int.status,
                    date: int.dateIn.toISOString(),
                    cost: Number(int.cost),
                })),
                donutData,
                barChartData,
            },
        };
    } catch (error) {
        console.error("Dashboard Stats Error:", error);
        return {
            success: false,
            error: "Erreur lors du chargement des statistiques.",
        };
    }
}

export async function globalSearch(query: string) {
    try {
        const session = await requireSession();
        const q = query.trim();
        if (q.length < 2) {
            return { success: true, data: { clients: [], vehicles: [], interventions: [] } };
        }

        const role = session.user.role;
        const prefix =
            role === "RECEPTION"
                ? "/reception"
                : role === "SECRETAIRE"
                ? "/secretaire"
                : role === "ATELIER"
                ? "/atelier"
                : "/admin";

        const [clients, vehicles, interventions] = await Promise.all([
            prisma.client.findMany({
                where: {
                    OR: [
                        { name: { contains: q, mode: "insensitive" } },
                        { phone: { contains: q, mode: "insensitive" } },
                        { email: { contains: q, mode: "insensitive" } },
                    ],
                },
                take: 4,
                select: { id: true, name: true, phone: true },
            }),
            prisma.vehicle.findMany({
                where: {
                    OR: [
                        { plate: { contains: q, mode: "insensitive" } },
                        { brand: { contains: q, mode: "insensitive" } },
                        { model: { contains: q, mode: "insensitive" } },
                    ],
                },
                take: 4,
                select: { id: true, brand: true, model: true, plate: true },
            }),
            prisma.intervention.findMany({
                where: {
                    OR: [
                        { customId: { contains: q, mode: "insensitive" } },
                        { type: { contains: q, mode: "insensitive" } },
                        { client: { name: { contains: q, mode: "insensitive" } } },
                    ],
                },
                take: 4,
                select: {
                    id: true,
                    customId: true,
                    type: true,
                    status: true,
                    client: { select: { name: true } },
                },
            }),
        ]);

        return {
            success: true,
            data: {
                clients: clients.map((c) => ({
                    id: c.id,
                    title: c.name,
                    subtitle: c.phone,
                    href:
                        role === "ADMIN"
                            ? `/admin/client/${c.id}`
                            : role === "ATELIER"
                            ? "/atelier"
                            : `${prefix}/client`,
                })),
                vehicles: vehicles.map((v) => ({
                    id: v.id,
                    title: `${v.brand} ${v.model}`,
                    subtitle: v.plate,
                    href: role === "ATELIER" ? "/atelier" : `${prefix}/vehicule`,
                })),
                interventions: interventions.map((i) => ({
                    id: i.id,
                    title: `${i.customId || i.id.slice(0, 6)} • ${i.client.name}`,
                    subtitle: `${i.type} (${i.status})`,
                    href: `${prefix}/intervention/${i.id}`,
                })),
            },
        };
    } catch {
        return { success: false, data: { clients: [], vehicles: [], interventions: [] } };
    }
}

export async function getNotifications() {
    try {
        const session = await requireSession();
        const role = session.user.role;
        const prefix =
            role === "RECEPTION"
                ? "/reception"
                : role === "SECRETAIRE"
                ? "/secretaire"
                : role === "ATELIER"
                ? "/atelier"
                : "/admin";

        const [products, pendingInterventions, pendingInvoices, unbilledFinished] = await Promise.all([
            prisma.product.findMany({ select: { id: true, name: true, stock: true, minStock: true } }),
            prisma.intervention.count({ where: { status: "En attente" } }),
            prisma.invoice.count({ where: { status: "En attente" } }),
            prisma.intervention.findMany({
                where: { status: "Terminé", invoice: null },
                include: { client: true, vehicle: true },
                orderBy: { dateIn: "desc" },
                take: 3,
            }),
        ]);

        const lowStock = products.filter((p) => Number(p.stock) <= Number(p.minStock));

        const items: Array<{ id: string; title: string; detail: string; type: "alert" | "info"; href: string }> = [];

        if (unbilledFinished.length > 0 && (role === "ADMIN" || role === "SECRETAIRE")) {
            const first = unbilledFinished[0];
            items.push({
                id: `unbilled-${first.id}`,
                title: `${unbilledFinished.length} intervention(s) terminée(s) à facturer`,
                detail: `${first.customId || first.id.slice(0, 6)} • ${first.client.name}`,
                type: "alert",
                href: `/secretaire/paiement/nouveau?intervention=${first.id}`,
            });
        }

        if (lowStock.length > 0) {
            items.push({
                id: "low-stock",
                title: `${lowStock.length} produit(s) en stock critique`,
                detail: lowStock.slice(0, 2).map((p) => p.name).join(", "),
                type: "alert",
                href: `${prefix}/produit`,
            });
        }
        if (pendingInterventions > 0) {
            items.push({
                id: "pending-int",
                title: `${pendingInterventions} intervention(s) en attente`,
                detail: "À prendre en charge à l'atelier",
                type: "info",
                href: role === "ATELIER" ? "/atelier" : `${prefix}/intervention`,
            });
        }
        if (pendingInvoices > 0 && (role === "ADMIN" || role === "SECRETAIRE")) {
            items.push({
                id: "pending-inv",
                title: `${pendingInvoices} facture(s) en attente`,
                detail: "Encaissement à valider",
                type: "info",
                href: `${prefix}/facture`,
            });
        }

        return { success: true, data: items };
    } catch {
        return { success: false, data: [] };
    }
}
