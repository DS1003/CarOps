"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getReceptionStats() {
    try {
        await requireSession(["ADMIN", "RECEPTION"]);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [
            interventionsCount,
            pendingArrivalsCount,
            activeVehiclesCount,
            completedCount,
            todayInterventions,
            recentVehicles,
        ] = await Promise.all([
            prisma.intervention.count({
                where: {
                    dateIn: {
                        gte: today,
                        lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
                    },
                },
            }),
            prisma.intervention.count({
                where: { status: "En attente" },
            }),
            prisma.intervention.count({
                where: { status: "En cours" },
            }),
            prisma.intervention.count({
                where: { status: "Terminé" },
            }),
            prisma.intervention.findMany({
                where: {
                    OR: [
                        {
                            dateIn: {
                                gte: today,
                                lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
                            },
                        },
                        { status: "En attente" },
                    ],
                },
                include: {
                    client: true,
                    vehicle: true,
                },
                take: 10,
                orderBy: { dateIn: "desc" },
            }),
            prisma.vehicle.findMany({
                take: 3,
                orderBy: { createdAt: "desc" },
                include: { owner: { select: { name: true } } },
            }),
        ]);

        return {
            success: true,
            data: {
                stats: [
                    { label: "Rendez-vous Jour", value: interventionsCount.toString(), color: "text-blue-500" },
                    { label: "Arrivées en attente", value: pendingArrivalsCount.toString(), color: "text-purple-500" },
                    { label: "Véhicules en atelier", value: activeVehiclesCount.toString(), color: "text-amber-500" },
                    { label: "Prêts à restituer", value: completedCount.toString(), color: "text-emerald-500" },
                ],
                todayInterventions: todayInterventions.map((int) => ({
                    id: int.id,
                    type: int.type,
                    status: int.status,
                    dateIn: int.dateIn.toISOString(),
                    client: {
                        name: int.client.name,
                        phone: int.client.phone,
                    },
                    vehicle: {
                        brand: int.vehicle.brand,
                        model: int.vehicle.model,
                        plate: int.vehicle.plate,
                    },
                })),
                fleetVehicles: recentVehicles.map((v) => ({
                    id: v.id,
                    brand: v.brand,
                    model: v.model,
                    plate: v.plate,
                    ownerName: v.owner.name,
                })),
            },
        };
    } catch (error) {
        console.error("Reception Stats Error:", error);
        return { success: false, error: "Erreur" };
    }
}

export async function validateInterventionArrival(id: string) {
    try {
        await requireSession(["ADMIN", "RECEPTION"]);
        await prisma.intervention.update({
            where: { id },
            data: { status: "En cours" },
        });
        revalidatePath("/reception");
        revalidatePath("/atelier");
        revalidatePath("/admin");
        return { success: true };
    } catch {
        return { success: false, error: "Erreur lors de la validation" };
    }
}

export async function quickReceptionSearch(clientQuery: string, plateQuery: string) {
    try {
        await requireSession(["ADMIN", "RECEPTION"]);
        const cq = clientQuery.trim();
        const pq = plateQuery.trim();

        const [clients, vehicles] = await Promise.all([
            cq
                ? prisma.client.findMany({
                      where: {
                          OR: [
                              { name: { contains: cq, mode: "insensitive" } },
                              { phone: { contains: cq, mode: "insensitive" } },
                          ],
                      },
                      take: 4,
                      select: { id: true, name: true, phone: true },
                  })
                : Promise.resolve([]),
            pq
                ? prisma.vehicle.findMany({
                      where: { plate: { contains: pq, mode: "insensitive" } },
                      take: 4,
                      include: { owner: { select: { name: true } } },
                  })
                : Promise.resolve([]),
        ]);

        return {
            success: true,
            data: {
                clients,
                vehicles: vehicles.map((v) => ({
                    id: v.id,
                    label: `${v.brand} ${v.model}`,
                    plate: v.plate,
                    ownerName: v.owner.name,
                })),
            },
        };
    } catch {
        return { success: false, data: { clients: [], vehicles: [] } };
    }
}
