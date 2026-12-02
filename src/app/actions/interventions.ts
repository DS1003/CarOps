"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
    getConditionLabel,
    isDecimalUnit,
    roundMoney,
    roundQty,
    serializeStockMovement,
} from "@/lib/inventory";
import {
    buildDefaultEquipmentInspection,
    buildDefaultRequestedWorks,
    normalizeFuelLevel,
    serializeRepairOrder,
    splitFullName,
} from "@/lib/repair-order";

const AnnotationInputSchema = z.object({
    view: z.enum(["side", "front", "rear", "top"]),
    damageType: z.string().min(1).max(80),
    posX: z.coerce.number().min(0).max(100),
    posY: z.coerce.number().min(0).max(100),
    description: z.string().max(300).optional().default(""),
    comment: z.string().max(300).optional().default(""),
});

const RepairOrderPayloadSchema = z.object({
    receivedAt: z.string().optional(),
    clientLastName: z.string().max(120).optional().nullable(),
    clientFirstName: z.string().max(120).optional().nullable(),
    clientPhone: z.string().max(40).optional().nullable(),
    clientAddress: z.string().max(250).optional().nullable(),
    vehicleBrand: z.string().max(80).optional().nullable(),
    vehicleModel: z.string().max(80).optional().nullable(),
    vehiclePlate: z.string().max(40).optional().nullable(),
    vehicleVin: z.string().max(60).optional().nullable(),
    vehicleMileage: z.coerce.number().int().min(0).optional().nullable(),
    vehicleFirstRegDate: z.string().optional().nullable(),
    fuelLevel: z.string().max(20).optional().nullable(),
    technicalControlValidUntil: z.string().optional().nullable(),
    insuranceValidUntil: z.string().optional().nullable(),
    generalCondition: z.enum(["Propre", "Sale", "Très sale"]).default("Propre"),
    equipmentInspection: z.array(
        z.object({
            key: z.string(),
            label: z.string(),
            status: z.enum(["Bon", "Moyen", "Mauvais"]),
            note: z.string().optional().default(""),
        })
    ).optional(),
    requestedWorks: z.array(
        z.object({
            key: z.string(),
            label: z.string(),
            checked: z.boolean(),
            details: z.string().optional().default(""),
        })
    ).optional(),
    observations: z.string().max(4000).optional().nullable(),
    annotations: z.array(AnnotationInputSchema).optional().default([]),
});

const InterventionSchema = z.object({
    clientId: z.string().min(1),
    vehicleId: z.string().min(1),
    selectedServices: z.array(z.string()).min(1, "Sélectionnez au moins un service."),
    addedProducts: z
        .array(
            z.object({
                id: z.string(),
                name: z.string().optional(),
                price: z.number().optional(),
                quantity: z.coerce.number().positive("Quantité invalide"),
            })
        )
        .optional(),
    symptoms: z.string().min(1, "Les observations / symptômes sont requis."),
    dateIn: z.string().optional(),
    status: z.string().default("En attente"),
    cost: z.coerce.number().default(0),
    condition: z.string().optional(),
    cleanliness: z.string().optional(),
    fuelLevel: z.string().optional(),
    paymentMethod: z.string().optional(),
    paymentStatus: z.string().optional(),
    repairOrder: RepairOrderPayloadSchema.optional(),
});

function revalidateAllInterventionPaths(interventionId?: string) {
    const paths = [
        "/admin",
        "/admin/intervention",
        "/admin/facture",
        "/admin/paiement",
        "/admin/produit",
        "/admin/vehicule",
        "/secretaire",
        "/secretaire/intervention",
        "/secretaire/facture",
        "/secretaire/facture/nouveau",
        "/secretaire/paiement",
        "/secretaire/paiement/nouveau",
        "/secretaire/produit",
        "/reception",
        "/reception/intervention",
        "/reception/produit",
        "/reception/vehicule",
        "/atelier",
    ];
    for (const p of paths) revalidatePath(p);
    if (interventionId) {
        revalidatePath(`/admin/intervention/${interventionId}`);
        revalidatePath(`/reception/intervention/${interventionId}`);
        revalidatePath(`/secretaire/intervention/${interventionId}`);
        revalidatePath(`/atelier/intervention/${interventionId}`);
    }
}

function serializeInterventionRecord(intervention: any) {
    const items = Array.isArray(intervention.items)
        ? intervention.items.map((it: any) => ({
              id: it.id,
              interventionId: it.interventionId,
              productId: it.productId ?? null,
              productName: it.productName,
              productReference: it.productReference ?? null,
              condition: it.condition === "OCCASION" ? "OCCASION" : "NEUF",
              unit: it.unit || "Unité",
              quantity: roundQty(Number(it.quantity ?? 0)),
              unitPrice: roundMoney(Number(it.unitPrice ?? 0)),
              totalPrice: roundMoney(Number(it.totalPrice ?? 0)),
              createdByName: it.createdByName ?? null,
              createdAt: it.createdAt instanceof Date ? it.createdAt.toISOString() : String(it.createdAt || ""),
          }))
        : [];

    return {
        ...intervention,
        cost: roundMoney(Number(intervention.cost ?? 0)),
        dateIn: intervention.dateIn instanceof Date ? intervention.dateIn.toISOString() : String(intervention.dateIn),
        dateOut: intervention.dateOut
            ? intervention.dateOut instanceof Date
                ? intervention.dateOut.toISOString()
                : String(intervention.dateOut)
            : null,
        items,
        repairOrder: serializeRepairOrder(intervention.repairOrder),
        stockMovements: Array.isArray(intervention.stockMovements)
            ? intervention.stockMovements.map(serializeStockMovement)
            : [],
        ...(intervention.vehicle
            ? {
                  vehicle: {
                      ...intervention.vehicle,
                      firstRegistrationDate: intervention.vehicle.firstRegistrationDate
                          ? intervention.vehicle.firstRegistrationDate.toISOString()
                          : null,
                      technicalControlValidUntil: intervention.vehicle.technicalControlValidUntil
                          ? intervention.vehicle.technicalControlValidUntil.toISOString()
                          : null,
                      insuranceValidUntil: intervention.vehicle.insuranceValidUntil
                          ? intervention.vehicle.insuranceValidUntil.toISOString()
                          : null,
                      createdAt:
                          intervention.vehicle.createdAt instanceof Date
                              ? intervention.vehicle.createdAt.toISOString()
                              : String(intervention.vehicle.createdAt),
                  },
              }
            : {}),
        ...(intervention.client
            ? {
                  client: {
                      ...intervention.client,
                      joinedAt:
                          intervention.client.joinedAt instanceof Date
                              ? intervention.client.joinedAt.toISOString()
                              : String(intervention.client.joinedAt),
                  },
              }
            : {}),
        invoice: intervention.invoice
            ? {
                  ...intervention.invoice,
                  amount: roundMoney(Number(intervention.invoice.amount ?? 0)),
                  paidAmount: roundMoney(Number(intervention.invoice.paidAmount ?? 0)),
                  isFinalized: Boolean(intervention.invoice.isFinalized),
                  finalizedAt: intervention.invoice.finalizedAt
                      ? intervention.invoice.finalizedAt.toISOString()
                      : null,
                  date:
                      intervention.invoice.date instanceof Date
                          ? intervention.invoice.date.toISOString()
                          : String(intervention.invoice.date),
              }
            : null,
    };
}

function assertInvoiceMutable(invoice: any) {
    if (!invoice) return;
    if (invoice.status === "Payée" || invoice.status === "Annulée" || invoice.isFinalized) {
        throw new Error(
            "Action non autorisée : la facture associée est déjà finalisée, encaissée ou annulée."
        );
    }
}

async function generateNextOrderNumber(tx: any, year: number): Promise<string> {
    const existingOrIds = await tx.repairOrder.findMany({
        where: { orderNumber: { startsWith: `OR-${year}-` } },
        select: { orderNumber: true },
    });
    const maxSeq = existingOrIds.reduce((max: number, row: any) => {
        const num = parseInt(row.orderNumber?.split("-")[2] || "0", 10);
        return Number.isNaN(num) ? max : Math.max(max, num);
    }, 0);
    return `OR-${year}-${(maxSeq + 1).toString().padStart(3, "0")}`;
}

async function buildAndRecalculateIntervention(
    tx: any,
    interventionId: string,
    previousProductsTotalHint?: number
) {
    const intRecord = await tx.intervention.findUniqueOrThrow({
        where: { id: interventionId },
        include: {
            items: { orderBy: { createdAt: "asc" } },
            invoice: true,
        },
    });

    const serviceNames: string[] = Array.isArray(intRecord.services)
        ? intRecord.services.map(String)
        : intRecord.type
          ? intRecord.type.split(",").map((s: string) => s.trim()).filter(Boolean)
          : [];

    const catalogServices =
        serviceNames.length > 0
            ? await tx.service.findMany({ where: { name: { in: serviceNames } } })
            : [];

    const matchedServicesTotal = roundMoney(
        serviceNames.reduce((sum, name) => {
            const found = catalogServices.find((s: any) => s.name === name);
            return sum + (found ? Number(found.price) : 0);
        }, 0)
    );

    const itemsTotal = roundMoney(
        intRecord.items.reduce((sum: number, item: any) => sum + Number(item.totalPrice || 0), 0)
    );

    // Conserve un éventuel montant de main-d'œuvre personnalisé sur d'anciens dossiers sans match catalogue
    let effectiveServicesTotal = matchedServicesTotal;
    if (matchedServicesTotal === 0 && previousProductsTotalHint !== undefined) {
        effectiveServicesTotal = Math.max(
            0,
            roundMoney(Number(intRecord.cost || 0) - previousProductsTotalHint)
        );
    }

    const totalCost = roundMoney(effectiveServicesTotal + itemsTotal);

    const jsonProducts = intRecord.items.map((it: any) => ({
        id: it.productId || it.id,
        itemId: it.id,
        name: it.productName,
        reference: it.productReference,
        condition: it.condition,
        unit: it.unit,
        price: roundMoney(Number(it.unitPrice)),
        quantity: roundQty(Number(it.quantity)),
        total: roundMoney(Number(it.totalPrice)),
    }));

    await tx.intervention.update({
        where: { id: interventionId },
        data: {
            cost: totalCost,
            products: jsonProducts as any,
        },
    });

    if (
        intRecord.invoice &&
        !intRecord.invoice.isFinalized &&
        intRecord.invoice.status !== "Payée" &&
        intRecord.invoice.status !== "Annulée"
    ) {
        const snapshotLines = [
            ...serviceNames.map((name) => {
                const found = catalogServices.find((s: any) => s.name === name);
                const svcPrice = found ? Number(found.price) : 0;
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
            ...intRecord.items.map((it: any) => ({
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

        await tx.invoice.update({
            where: { id: intRecord.invoice.id },
            data: {
                amount: totalCost,
                itemsSnapshot: snapshotLines as any,
            },
        });
    }

    return { totalCost, itemsTotal, servicesTotal: effectiveServicesTotal };
}

export async function getInterventions() {
    try {
        await requireSession();
        const interventions = await prisma.intervention.findMany({
            include: {
                client: true,
                vehicle: true,
                invoice: true,
                items: { orderBy: { createdAt: "asc" } },
                repairOrder: {
                    include: { annotations: true },
                },
            },
            orderBy: { dateIn: "desc" },
        });
        return {
            success: true,
            data: interventions.map(serializeInterventionRecord),
        };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

const TX_OPTIONS = { maxWait: 10000, timeout: 25000 };

function formatActionError(error: any, fallback: string): string {
    if (error instanceof z.ZodError) {
        return error.issues[0].message;
    }
    if (error?.code === "P2002") {
        return "Conflit de numérotation détecté, veuillez réessayer.";
    }
    if (error?.code === "P2028") {
        return "Délai de transaction dépassé avec la base de données, veuillez réessayer.";
    }
    if (typeof error?.code === "string" && error.code.startsWith("P")) {
        return fallback;
    }
    return error?.message || fallback;
}

export async function createIntervention(data: any) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE"]);
        const validatedData = InterventionSchema.parse(data);

        const {
            clientId,
            vehicleId,
            paymentMethod,
            paymentStatus,
            selectedServices,
            addedProducts = [],
            dateIn,
            repairOrder: repairOrderInput,
            ...otherData
        } = validatedData;

        const year = new Date().getFullYear();

        // Agréger les quantités par productId
        const requestedProductMap = new Map<string, number>();
        for (const p of addedProducts) {
            const qty = roundQty(Number(p.quantity));
            if (qty <= 0) throw new Error("Les quantités de produits doivent être positives.");
            requestedProductMap.set(p.id, roundQty((requestedProductMap.get(p.id) || 0) + qty));
        }

        // Lectures préalables en parallèle hors transaction pour minimiser la latence réseau Neon
        const [client, vehicle, catalogServices, existingIntIds, existingOrIds, existingFacIds] =
            await Promise.all([
                prisma.client.findUnique({ where: { id: clientId } }),
                prisma.vehicle.findUnique({ where: { id: vehicleId } }),
                prisma.service.findMany({ where: { name: { in: selectedServices } } }),
                prisma.intervention.findMany({
                    where: { customId: { startsWith: `INT-${year}-` } },
                    select: { customId: true },
                }),
                prisma.repairOrder.findMany({
                    where: { orderNumber: { startsWith: `OR-${year}-` } },
                    select: { orderNumber: true },
                }),
                paymentStatus === "Encaisser maintenant" || paymentStatus === "Facture en attente"
                    ? prisma.invoice.findMany({
                          where: { customId: { startsWith: `FAC-${year}-` } },
                          select: { customId: true },
                      })
                    : Promise.resolve([]),
            ]);

        if (!client) return { success: false, error: "Client introuvable." };
        if (!vehicle) return { success: false, error: "Véhicule introuvable." };

        const maxIntSeq = existingIntIds.reduce((max, row) => {
            const num = parseInt(row.customId?.split("-")[2] || "0", 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const customId = `INT-${year}-${(maxIntSeq + 1).toString().padStart(3, "0")}`;

        const maxOrSeq = existingOrIds.reduce((max, row) => {
            const num = parseInt(row.orderNumber?.split("-")[2] || "0", 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const orderNumber = `OR-${year}-${(maxOrSeq + 1).toString().padStart(3, "0")}`;

        const maxFacSeq = existingFacIds.reduce((max, row) => {
            const num = parseInt(row.customId?.split("-")[2] || "0", 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const invCustomId = `FAC-${year}-${(maxFacSeq + 1).toString().padStart(3, "0")}`;

        const requestedProductIds = Array.from(requestedProductMap.keys());

        const created = await prisma.$transaction(async (tx) => {
            const preparedLines: Array<{
                product: any;
                quantity: number;
                unitPrice: number;
                totalPrice: number;
                stockBefore: number;
                stockAfter: number;
            }> = [];

            if (requestedProductIds.length > 0) {
                const dbProducts = await tx.product.findMany({
                    where: { id: { in: requestedProductIds } },
                });
                const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

                for (const [productId, qty] of requestedProductMap.entries()) {
                    const prod = dbProductMap.get(productId);
                    if (!prod) throw new Error("Un produit sélectionné est introuvable dans le catalogue.");

                    const allowDec = isDecimalUnit(prod.unit, prod.allowDecimal);
                    if (!allowDec && Math.abs(qty - Math.round(qty)) > 1e-6) {
                        throw new Error(`Le produit "${prod.name}" (${prod.unit}) requiert une quantité entière.`);
                    }

                    const stockBefore = roundQty(Number(prod.stock));
                    if (stockBefore < qty) {
                        throw new Error(
                            `Stock insuffisant pour "${prod.name}" (${getConditionLabel(prod.condition)}) : ${stockBefore} ${prod.unit} disponible(s), ${qty} demandé(s).`
                        );
                    }

                    const stockAfter = roundQty(stockBefore - qty);
                    const unitPrice = roundMoney(Number(prod.price));
                    const totalPrice = roundMoney(unitPrice * qty);

                    preparedLines.push({
                        product: prod,
                        quantity: qty,
                        unitPrice,
                        totalPrice,
                        stockBefore,
                        stockAfter,
                    });
                }

                // Déduction atomique en parallèle sur tous les produits sélectionnés
                const decResults = await Promise.all(
                    preparedLines.map((line) =>
                        tx.product.updateMany({
                            where: { id: line.product.id, stock: { gte: line.quantity } },
                            data: { stock: { decrement: line.quantity } },
                        })
                    )
                );
                decResults.forEach((res, idx) => {
                    if (res.count === 0) {
                        throw new Error(
                            `Stock insuffisant pour "${preparedLines[idx].product.name}" suite à une opération simultanée.`
                        );
                    }
                });
            }

            const servicesTotal = roundMoney(
                selectedServices.reduce((sum, sName) => {
                    const found = catalogServices.find((s) => s.name === sName);
                    return sum + (found ? Number(found.price) : 0);
                }, 0)
            );
            const productsTotal = roundMoney(preparedLines.reduce((sum, l) => sum + l.totalPrice, 0));
            const authoritativeTotal = roundMoney(servicesTotal + productsTotal);

            const resolvedFuelLevel = repairOrderInput?.fuelLevel || otherData.fuelLevel || "1/2";
            const resolvedCondition =
                repairOrderInput?.generalCondition || otherData.cleanliness || otherData.condition || "Propre";

            const shouldCreateInvoice =
                (paymentStatus === "Encaisser maintenant" || paymentStatus === "Facture en attente") &&
                authoritativeTotal > 0;
            const isPaidNow = paymentStatus === "Encaisser maintenant";

            const snapshotLines = shouldCreateInvoice
                ? [
                      ...selectedServices.map((name) => {
                          const found = catalogServices.find((s) => s.name === name);
                          const price = found ? Number(found.price) : 0;
                          return {
                              type: "service",
                              description: name,
                              category: "Prestation",
                              condition: null,
                              unit: "Prestation",
                              quantity: 1,
                              unitPriceHT: roundMoney(price / 1.2),
                              unitPrice: price,
                              totalPrice: price,
                          };
                      }),
                      ...preparedLines.map((l) => ({
                          type: "product",
                          productId: l.product.id,
                          description: l.product.name,
                          reference: l.product.reference,
                          category: "Pièce / Produit",
                          condition: getConditionLabel(l.product.condition),
                          unit: l.product.unit,
                          quantity: l.quantity,
                          unitPriceHT: roundMoney(l.unitPrice / 1.2),
                          unitPrice: l.unitPrice,
                          totalPrice: l.totalPrice,
                      })),
                  ]
                : [];

            const splitClient = splitFullName(client.name);

            // Mise à jour éventuelle du véhicule (VIN / kilométrage / validités)
            if (repairOrderInput) {
                const vehiclePatch: any = {};
                if (repairOrderInput.vehicleVin && !vehicle.vin) vehiclePatch.vin = repairOrderInput.vehicleVin;
                if (typeof repairOrderInput.vehicleMileage === "number" && repairOrderInput.vehicleMileage >= 0) {
                    vehiclePatch.mileage = repairOrderInput.vehicleMileage;
                }
                if (repairOrderInput.vehicleFirstRegDate && !vehicle.firstRegistrationDate) {
                    vehiclePatch.firstRegistrationDate = new Date(repairOrderInput.vehicleFirstRegDate);
                }
                if (repairOrderInput.technicalControlValidUntil) {
                    vehiclePatch.technicalControlValidUntil = new Date(repairOrderInput.technicalControlValidUntil);
                }
                if (repairOrderInput.insuranceValidUntil) {
                    vehiclePatch.insuranceValidUntil = new Date(repairOrderInput.insuranceValidUntil);
                }
                if (Object.keys(vehiclePatch).length > 0) {
                    await tx.vehicle.update({ where: { id: vehicle.id }, data: vehiclePatch });
                }
            }

            // Écriture atomique groupée : Intervention + Lignes Produits + Mouvements Stock + OR + Annotations + Facture
            return tx.intervention.create({
                data: {
                    type: selectedServices.join(", "),
                    status: shouldCreateInvoice ? "Facturée" : otherData.status || "En attente",
                    dateIn: dateIn ? new Date(dateIn) : new Date(),
                    symptoms: otherData.symptoms,
                    cost: authoritativeTotal,
                    condition: resolvedCondition,
                    cleanliness: resolvedCondition,
                    fuelLevel: resolvedFuelLevel,
                    services: selectedServices as any,
                    products: preparedLines.map((l) => ({
                        id: l.product.id,
                        name: l.product.name,
                        reference: l.product.reference,
                        condition: l.product.condition,
                        unit: l.product.unit,
                        price: l.unitPrice,
                        quantity: l.quantity,
                        total: l.totalPrice,
                    })) as any,
                    customId,
                    client: { connect: { id: clientId } },
                    vehicle: { connect: { id: vehicleId } },
                    ...(preparedLines.length > 0
                        ? {
                              items: {
                                  create: preparedLines.map((line) => ({
                                      productId: line.product.id,
                                      productName: line.product.name,
                                      productReference: line.product.reference,
                                      condition: line.product.condition,
                                      unit: line.product.unit,
                                      quantity: line.quantity,
                                      unitPrice: line.unitPrice,
                                      totalPrice: line.totalPrice,
                                      createdById: session.user.id,
                                      createdByName: session.user.name,
                                  })),
                              },
                              stockMovements: {
                                  create: preparedLines.map((line) => ({
                                      productId: line.product.id,
                                      type: "CONSUMPTION" as const,
                                      quantity: -line.quantity,
                                      unit: line.product.unit,
                                      stockBefore: line.stockBefore,
                                      stockAfter: line.stockAfter,
                                      reason: `Intervention ${customId} (${getConditionLabel(line.product.condition)})`,
                                      userId: session.user.id,
                                      userName: session.user.name,
                                  })),
                              },
                          }
                        : {}),
                    repairOrder: {
                        create: {
                            orderNumber,
                            receivedAt: repairOrderInput?.receivedAt
                                ? new Date(repairOrderInput.receivedAt)
                                : dateIn
                                  ? new Date(dateIn)
                                  : new Date(),
                            clientLastName: repairOrderInput?.clientLastName ?? splitClient.lastName,
                            clientFirstName: repairOrderInput?.clientFirstName ?? splitClient.firstName,
                            clientPhone: repairOrderInput?.clientPhone ?? client.phone,
                            clientAddress:
                                repairOrderInput?.clientAddress ??
                                ([client.address, client.city].filter(Boolean).join(", ") || null),
                            vehicleBrand: repairOrderInput?.vehicleBrand ?? vehicle.brand,
                            vehicleModel: repairOrderInput?.vehicleModel ?? vehicle.model,
                            vehiclePlate: repairOrderInput?.vehiclePlate ?? vehicle.plate,
                            vehicleVin: repairOrderInput?.vehicleVin ?? vehicle.vin,
                            vehicleMileage: repairOrderInput?.vehicleMileage ?? vehicle.mileage,
                            vehicleFirstRegDate: repairOrderInput?.vehicleFirstRegDate
                                ? new Date(repairOrderInput.vehicleFirstRegDate)
                                : vehicle.firstRegistrationDate,
                            fuelLevel: normalizeFuelLevel(resolvedFuelLevel),
                            technicalControlValidUntil: repairOrderInput?.technicalControlValidUntil
                                ? new Date(repairOrderInput.technicalControlValidUntil)
                                : vehicle.technicalControlValidUntil,
                            insuranceValidUntil: repairOrderInput?.insuranceValidUntil
                                ? new Date(repairOrderInput.insuranceValidUntil)
                                : vehicle.insuranceValidUntil,
                            generalCondition: repairOrderInput?.generalCondition || "Propre",
                            equipmentInspection: (repairOrderInput?.equipmentInspection ||
                                buildDefaultEquipmentInspection()) as any,
                            requestedWorks: (repairOrderInput?.requestedWorks ||
                                buildDefaultRequestedWorks()) as any,
                            observations: repairOrderInput?.observations ?? otherData.symptoms,
                            createdById: session.user.id,
                            createdByName: session.user.name,
                            ...(repairOrderInput?.annotations && repairOrderInput.annotations.length > 0
                                ? {
                                      annotations: {
                                          create: repairOrderInput.annotations.map((ann) => ({
                                              view: ann.view,
                                              damageType: ann.damageType,
                                              posX: ann.posX,
                                              posY: ann.posY,
                                              description: ann.description || null,
                                              comment: ann.comment || null,
                                          })),
                                      },
                                  }
                                : {}),
                        },
                    },
                    ...(shouldCreateInvoice
                        ? {
                              invoice: {
                                  create: {
                                      amount: authoritativeTotal,
                                      paidAmount: isPaidNow ? authoritativeTotal : 0,
                                      isFinalized: isPaidNow,
                                      finalizedAt: isPaidNow ? new Date() : null,
                                      method: isPaidNow ? paymentMethod || "Espèces" : null,
                                      status: isPaidNow ? "Payée" : "En attente",
                                      customId: invCustomId,
                                      itemsSnapshot: snapshotLines as any,
                                  },
                              },
                          }
                        : {}),
                },
                include: {
                    client: true,
                    vehicle: true,
                    invoice: true,
                    items: { orderBy: { createdAt: "asc" } },
                    repairOrder: { include: { annotations: true } },
                },
            });
        }, TX_OPTIONS);

        revalidateAllInterventionPaths(created.id);
        return {
            success: true,
            data: serializeInterventionRecord(created),
        };
    } catch (error: any) {
        console.error("Create Intervention Error:", error);
        return {
            success: false,
            error: formatActionError(error, "Erreur lors de la création de l'intervention."),
        };
    }
}

export async function updateIntervention(id: string, data: any) {
    try {
        await requireSession();
        const safeData: any = {};
        if (data.status !== undefined) safeData.status = data.status;
        if (data.dateOut !== undefined) safeData.dateOut = data.dateOut ? new Date(data.dateOut) : null;
        if (data.symptoms !== undefined) safeData.symptoms = data.symptoms;
        if (data.diagnostic !== undefined) safeData.diagnostic = data.diagnostic;
        if (data.type !== undefined) safeData.type = data.type;
        if (data.cost !== undefined) safeData.cost = roundMoney(Math.max(0, Number(data.cost)));

        const intervention = await prisma.intervention.update({
            where: { id },
            data: safeData,
            include: {
                client: true,
                vehicle: true,
                invoice: true,
                items: true,
                repairOrder: { include: { annotations: true } },
            },
        });
        revalidateAllInterventionPaths(id);
        return { success: true, data: serializeInterventionRecord(intervention) };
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
                items: { orderBy: { createdAt: "asc" } },
                repairOrder: {
                    include: { annotations: { orderBy: { createdAt: "asc" } } },
                },
                stockMovements: {
                    orderBy: { createdAt: "desc" },
                    take: 30,
                },
            },
        });
        if (!intervention) return { success: false, error: "Intervention introuvable" };
        return {
            success: true,
            data: serializeInterventionRecord(intervention),
        };
    } catch (error) {
        return { success: false, error: "Erreur" };
    }
}

export async function addProductToIntervention(input: {
    interventionId: string;
    productId: string;
    quantity: number;
}) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE", "ATELIER"]);
        const parsed = z
            .object({
                interventionId: z.string().min(1),
                productId: z.string().min(1),
                quantity: z.coerce.number().positive("La quantité doit être strictement positive."),
            })
            .parse(input);

        const qty = roundQty(parsed.quantity);

        const result = await prisma.$transaction(async (tx) => {
            const intervention = await tx.intervention.findUnique({
                where: { id: parsed.interventionId },
                include: { invoice: true, items: true },
            });
            if (!intervention) throw new Error("Intervention introuvable.");

            assertInvoiceMutable(intervention.invoice);

            const product = await tx.product.findUnique({ where: { id: parsed.productId } });
            if (!product) throw new Error("Produit introuvable dans le catalogue.");

            const allowDec = isDecimalUnit(product.unit, product.allowDecimal);
            if (!allowDec && Math.abs(qty - Math.round(qty)) > 1e-6) {
                throw new Error(`Le produit "${product.name}" (${product.unit}) n'accepte pas de décimales.`);
            }

            const prevProductsTotal = roundMoney(
                intervention.items.reduce((s, it) => s + Number(it.totalPrice || 0), 0)
            );

            const stockBefore = roundQty(Number(product.stock));
            if (stockBefore < qty) {
                throw new Error(
                    `Stock insuffisant pour "${product.name}" (${getConditionLabel(product.condition)}) : ${stockBefore} ${product.unit} disponible(s).`
                );
            }

            const decRes = await tx.product.updateMany({
                where: { id: product.id, stock: { gte: qty } },
                data: { stock: { decrement: qty } },
            });
            if (decRes.count === 0) {
                throw new Error(`Stock insuffisant pour "${product.name}" suite à une opération simultanée.`);
            }

            const refreshedProd = await tx.product.findUniqueOrThrow({ where: { id: product.id } });
            const stockAfter = roundQty(Number(refreshedProd.stock));

            const unitPrice = roundMoney(Number(product.price));
            const existingLine = intervention.items.find(
                (it) => it.productId === product.id && roundMoney(Number(it.unitPrice)) === unitPrice
            );

            if (existingLine) {
                const nextQty = roundQty(Number(existingLine.quantity) + qty);
                const nextTotal = roundMoney(unitPrice * nextQty);
                await tx.interventionProduct.update({
                    where: { id: existingLine.id },
                    data: { quantity: nextQty, totalPrice: nextTotal },
                });
            } else {
                await tx.interventionProduct.create({
                    data: {
                        interventionId: intervention.id,
                        productId: product.id,
                        productName: product.name,
                        productReference: product.reference,
                        condition: product.condition,
                        unit: product.unit,
                        quantity: qty,
                        unitPrice,
                        totalPrice: roundMoney(unitPrice * qty),
                        createdById: session.user.id,
                        createdByName: session.user.name,
                    },
                });
            }

            await tx.stockMovement.create({
                data: {
                    productId: product.id,
                    type: "CONSUMPTION",
                    quantity: -qty,
                    unit: product.unit,
                    stockBefore,
                    stockAfter,
                    reason: `Ajout sur intervention ${intervention.customId || intervention.id.slice(0, 8)} (${getConditionLabel(product.condition)})`,
                    interventionId: intervention.id,
                    userId: session.user.id,
                    userName: session.user.name,
                },
            });

            await buildAndRecalculateIntervention(tx, intervention.id, prevProductsTotal);

            return tx.intervention.findUniqueOrThrow({
                where: { id: intervention.id },
                include: {
                    client: true,
                    vehicle: true,
                    invoice: true,
                    items: { orderBy: { createdAt: "asc" } },
                    repairOrder: { include: { annotations: true } },
                    stockMovements: { orderBy: { createdAt: "desc" }, take: 30 },
                },
            });
        }, TX_OPTIONS);

        revalidateAllInterventionPaths(parsed.interventionId);
        return { success: true, data: serializeInterventionRecord(result) };
    } catch (error: any) {
        return { success: false, error: formatActionError(error, "Erreur lors de l'ajout du produit.") };
    }
}

export async function updateInterventionProduct(input: {
    itemId: string;
    quantity: number;
    unitPrice?: number;
}) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE", "ATELIER"]);
        const parsed = z
            .object({
                itemId: z.string().min(1),
                quantity: z.coerce.number().positive("La quantité doit être strictement positive."),
                unitPrice: z.coerce.number().min(0, "Le prix ne peut pas être négatif.").optional(),
            })
            .parse(input);

        const nextQty = roundQty(parsed.quantity);

        const result = await prisma.$transaction(async (tx) => {
            const item = await tx.interventionProduct.findUnique({
                where: { id: parsed.itemId },
                include: {
                    intervention: {
                        include: { invoice: true, items: true },
                    },
                },
            });
            if (!item) throw new Error("Ligne de produit introuvable.");

            assertInvoiceMutable(item.intervention.invoice);

            const allowDec = isDecimalUnit(item.unit);
            if (!allowDec && Math.abs(nextQty - Math.round(nextQty)) > 1e-6) {
                throw new Error(`L'unité "${item.unit}" n'accepte que des quantités entières.`);
            }

            const currentPrice = roundMoney(Number(item.unitPrice));
            let nextPrice = currentPrice;
            if (parsed.unitPrice !== undefined && roundMoney(parsed.unitPrice) !== currentPrice) {
                if (session.user.role !== "ADMIN" && session.user.role !== "SECRETAIRE") {
                    throw new Error("Seuls l'administrateur ou le secrétariat peuvent modifier le prix unitaire.");
                }
                nextPrice = roundMoney(parsed.unitPrice);
            }

            const prevProductsTotal = roundMoney(
                item.intervention.items.reduce((s, it) => s + Number(it.totalPrice || 0), 0)
            );

            const oldQty = roundQty(Number(item.quantity));
            const delta = roundQty(nextQty - oldQty);

            if (Math.abs(delta) > 1e-6 && item.productId) {
                const product = await tx.product.findUnique({ where: { id: item.productId } });
                if (product) {
                    const stockBefore = roundQty(Number(product.stock));
                    if (delta > 0) {
                        if (stockBefore < delta) {
                            throw new Error(
                                `Stock insuffisant pour "${product.name}" : ${stockBefore} ${product.unit} disponible(s).`
                            );
                        }
                        const decRes = await tx.product.updateMany({
                            where: { id: product.id, stock: { gte: delta } },
                            data: { stock: { decrement: delta } },
                        });
                        if (decRes.count === 0) {
                            throw new Error(`Stock insuffisant pour "${product.name}" suite à une opération simultanée.`);
                        }
                        const refreshed = await tx.product.findUniqueOrThrow({ where: { id: product.id } });
                        await tx.stockMovement.create({
                            data: {
                                productId: product.id,
                                type: "CONSUMPTION",
                                quantity: -delta,
                                unit: product.unit,
                                stockBefore,
                                stockAfter: roundQty(Number(refreshed.stock)),
                                reason: `Ajustement quantité (+) sur ${item.intervention.customId || item.interventionId.slice(0, 8)}`,
                                interventionId: item.interventionId,
                                userId: session.user.id,
                                userName: session.user.name,
                            },
                        });
                    } else {
                        const returnQty = Math.abs(delta);
                        const refreshed = await tx.product.update({
                            where: { id: product.id },
                            data: { stock: { increment: returnQty } },
                        });
                        await tx.stockMovement.create({
                            data: {
                                productId: product.id,
                                type: "RETURN",
                                quantity: returnQty,
                                unit: product.unit,
                                stockBefore,
                                stockAfter: roundQty(Number(refreshed.stock)),
                                reason: `Réduction quantité sur ${item.intervention.customId || item.interventionId.slice(0, 8)}`,
                                interventionId: item.interventionId,
                                userId: session.user.id,
                                userName: session.user.name,
                            },
                        });
                    }
                }
            }

            await tx.interventionProduct.update({
                where: { id: item.id },
                data: {
                    quantity: nextQty,
                    unitPrice: nextPrice,
                    totalPrice: roundMoney(nextQty * nextPrice),
                },
            });

            await buildAndRecalculateIntervention(tx, item.interventionId, prevProductsTotal);

            return tx.intervention.findUniqueOrThrow({
                where: { id: item.interventionId },
                include: {
                    client: true,
                    vehicle: true,
                    invoice: true,
                    items: { orderBy: { createdAt: "asc" } },
                    repairOrder: { include: { annotations: true } },
                    stockMovements: { orderBy: { createdAt: "desc" }, take: 30 },
                },
            });
        }, TX_OPTIONS);

        revalidateAllInterventionPaths(result.id);
        return { success: true, data: serializeInterventionRecord(result) };
    } catch (error: any) {
        return { success: false, error: formatActionError(error, "Erreur lors de la mise à jour de la ligne.") };
    }
}

export async function removeInterventionProduct(itemId: string) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE", "ATELIER"]);

        const result = await prisma.$transaction(async (tx) => {
            const item = await tx.interventionProduct.findUnique({
                where: { id: itemId },
                include: {
                    intervention: {
                        include: { invoice: true, items: true },
                    },
                },
            });
            if (!item) throw new Error("Ligne introuvable.");

            assertInvoiceMutable(item.intervention.invoice);

            const prevProductsTotal = roundMoney(
                item.intervention.items.reduce((s, it) => s + Number(it.totalPrice || 0), 0)
            );

            const returnQty = roundQty(Number(item.quantity));
            if (item.productId && returnQty > 0) {
                const product = await tx.product.findUnique({ where: { id: item.productId } });
                if (product) {
                    const stockBefore = roundQty(Number(product.stock));
                    const refreshed = await tx.product.update({
                        where: { id: product.id },
                        data: { stock: { increment: returnQty } },
                    });
                    await tx.stockMovement.create({
                        data: {
                            productId: product.id,
                            type: "RETURN",
                            quantity: returnQty,
                            unit: product.unit,
                            stockBefore,
                            stockAfter: roundQty(Number(refreshed.stock)),
                            reason: `Retrait ligne sur ${item.intervention.customId || item.interventionId.slice(0, 8)}`,
                            interventionId: item.interventionId,
                            userId: session.user.id,
                            userName: session.user.name,
                        },
                    });
                }
            }

            await tx.interventionProduct.delete({ where: { id: item.id } });
            await buildAndRecalculateIntervention(tx, item.interventionId, prevProductsTotal);

            return tx.intervention.findUniqueOrThrow({
                where: { id: item.interventionId },
                include: {
                    client: true,
                    vehicle: true,
                    invoice: true,
                    items: { orderBy: { createdAt: "asc" } },
                    repairOrder: { include: { annotations: true } },
                    stockMovements: { orderBy: { createdAt: "desc" }, take: 30 },
                },
            });
        }, TX_OPTIONS);

        revalidateAllInterventionPaths(result.id);
        return { success: true, data: serializeInterventionRecord(result) };
    } catch (error: any) {
        return { success: false, error: formatActionError(error, "Erreur lors de la suppression de la ligne.") };
    }
}

export async function saveRepairOrder(
    interventionId: string,
    payload: z.input<typeof RepairOrderPayloadSchema>
) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE", "ATELIER"]);
        const validated = RepairOrderPayloadSchema.parse(payload);
        const year = new Date().getFullYear();

        const updated = await prisma.$transaction(async (tx) => {
            const intervention = await tx.intervention.findUnique({
                where: { id: interventionId },
                include: {
                    client: true,
                    vehicle: true,
                    repairOrder: { include: { annotations: true } },
                },
            });
            if (!intervention) throw new Error("Intervention introuvable.");

            const existingRo = intervention.repairOrder;

            // Traçabilité : si l'ordre a déjà été imprimé ou signé, archiver l'état précédent avant révision
            let nextVersion = existingRo?.version ?? 1;
            let history: any[] = Array.isArray(existingRo?.revisionHistory)
                ? (existingRo!.revisionHistory as any[])
                : [];

            if (
                existingRo &&
                (existingRo.printedAt ||
                    existingRo.signedByClient ||
                    existingRo.signedByDriver ||
                    existingRo.signedByRepairer)
            ) {
                history = [
                    ...history,
                    {
                        version: existingRo.version,
                        archivedAt: new Date().toISOString(),
                        editedBy: session.user.name,
                        snapshot: {
                            receivedAt: existingRo.receivedAt.toISOString(),
                            vehicleMileage: existingRo.vehicleMileage,
                            fuelLevel: existingRo.fuelLevel,
                            generalCondition: existingRo.generalCondition,
                            equipmentInspection: existingRo.equipmentInspection,
                            requestedWorks: existingRo.requestedWorks,
                            observations: existingRo.observations,
                            annotations: existingRo.annotations,
                        },
                    },
                ];
                nextVersion += 1;
            }

            const roData = {
                receivedAt: validated.receivedAt ? new Date(validated.receivedAt) : existingRo?.receivedAt || intervention.dateIn,
                clientLastName: validated.clientLastName ?? existingRo?.clientLastName ?? splitFullName(intervention.client.name).lastName,
                clientFirstName: validated.clientFirstName ?? existingRo?.clientFirstName ?? splitFullName(intervention.client.name).firstName,
                clientPhone: validated.clientPhone ?? existingRo?.clientPhone ?? intervention.client.phone,
                clientAddress:
                    validated.clientAddress ??
                    existingRo?.clientAddress ??
                    ([intervention.client.address, intervention.client.city].filter(Boolean).join(", ") || null),
                vehicleBrand: validated.vehicleBrand ?? existingRo?.vehicleBrand ?? intervention.vehicle.brand,
                vehicleModel: validated.vehicleModel ?? existingRo?.vehicleModel ?? intervention.vehicle.model,
                vehiclePlate: validated.vehiclePlate ?? existingRo?.vehiclePlate ?? intervention.vehicle.plate,
                vehicleVin: validated.vehicleVin ?? existingRo?.vehicleVin ?? intervention.vehicle.vin,
                vehicleMileage: validated.vehicleMileage ?? existingRo?.vehicleMileage ?? intervention.vehicle.mileage,
                vehicleFirstRegDate: validated.vehicleFirstRegDate
                    ? new Date(validated.vehicleFirstRegDate)
                    : existingRo?.vehicleFirstRegDate ?? intervention.vehicle.firstRegistrationDate,
                fuelLevel: normalizeFuelLevel(validated.fuelLevel ?? existingRo?.fuelLevel),
                technicalControlValidUntil: validated.technicalControlValidUntil
                    ? new Date(validated.technicalControlValidUntil)
                    : existingRo?.technicalControlValidUntil ?? intervention.vehicle.technicalControlValidUntil,
                insuranceValidUntil: validated.insuranceValidUntil
                    ? new Date(validated.insuranceValidUntil)
                    : existingRo?.insuranceValidUntil ?? intervention.vehicle.insuranceValidUntil,
                generalCondition: validated.generalCondition,
                equipmentInspection: (validated.equipmentInspection ||
                    existingRo?.equipmentInspection ||
                    buildDefaultEquipmentInspection()) as any,
                requestedWorks: (validated.requestedWorks ||
                    existingRo?.requestedWorks ||
                    buildDefaultRequestedWorks()) as any,
                observations: validated.observations ?? existingRo?.observations ?? intervention.symptoms,
                version: nextVersion,
                revisionHistory: history as any,
            };

            let roId: string;
            if (existingRo) {
                const saved = await tx.repairOrder.update({
                    where: { id: existingRo.id },
                    data: roData,
                });
                roId = saved.id;
            } else {
                const orderNumber = await generateNextOrderNumber(tx, year);
                const saved = await tx.repairOrder.create({
                    data: {
                        ...roData,
                        orderNumber,
                        interventionId: intervention.id,
                        createdById: session.user.id,
                        createdByName: session.user.name,
                    },
                });
                roId = saved.id;
            }

            await tx.vehicleAnnotation.deleteMany({ where: { repairOrderId: roId } });
            if (validated.annotations && validated.annotations.length > 0) {
                await tx.vehicleAnnotation.createMany({
                    data: validated.annotations.map((ann) => ({
                        repairOrderId: roId,
                        view: ann.view,
                        damageType: ann.damageType,
                        posX: ann.posX,
                        posY: ann.posY,
                        description: ann.description || null,
                        comment: ann.comment || null,
                    })),
                });
            }

            await tx.intervention.update({
                where: { id: intervention.id },
                data: {
                    fuelLevel: roData.fuelLevel,
                    cleanliness: roData.generalCondition,
                    condition: roData.generalCondition,
                },
            });

            return tx.repairOrder.findUniqueOrThrow({
                where: { id: roId },
                include: { annotations: { orderBy: { createdAt: "asc" } } },
            });
        }, TX_OPTIONS);

        revalidateAllInterventionPaths(interventionId);
        return { success: true, data: serializeRepairOrder(updated) };
    } catch (error: any) {
        return { success: false, error: formatActionError(error, "Erreur lors de l'enregistrement de l'ordre de réparation.") };
    }
}

export async function markRepairOrderPrinted(repairOrderId: string) {
    try {
        await requireSession();
        const ro = await prisma.repairOrder.update({
            where: { id: repairOrderId },
            data: {
                printedAt: new Date(),
                printCount: { increment: 1 },
            },
            include: { annotations: { orderBy: { createdAt: "asc" } } },
        });
        revalidateAllInterventionPaths(ro.interventionId);
        return { success: true, data: serializeRepairOrder(ro) };
    } catch {
        return { success: false, error: "Erreur lors de l'horodatage d'impression." };
    }
}

export async function updateRepairOrderSignatures(
    repairOrderId: string,
    signatures: {
        signedByClient?: boolean;
        signedByDriver?: boolean;
        signedByRepairer?: boolean;
    }
) {
    try {
        await requireSession(["ADMIN", "RECEPTION", "SECRETAIRE", "ATELIER"]);
        const existing = await prisma.repairOrder.findUnique({ where: { id: repairOrderId } });
        if (!existing) return { success: false, error: "Ordre de réparation introuvable." };

        const signedByClient = signatures.signedByClient ?? existing.signedByClient;
        const signedByDriver = signatures.signedByDriver ?? existing.signedByDriver;
        const signedByRepairer = signatures.signedByRepairer ?? existing.signedByRepairer;
        const anySigned = signedByClient || signedByDriver || signedByRepairer;

        const ro = await prisma.repairOrder.update({
            where: { id: repairOrderId },
            data: {
                signedByClient,
                signedByDriver,
                signedByRepairer,
                signedAt: anySigned ? existing.signedAt || new Date() : null,
            },
            include: { annotations: { orderBy: { createdAt: "asc" } } },
        });
        revalidateAllInterventionPaths(ro.interventionId);
        return { success: true, data: serializeRepairOrder(ro) };
    } catch {
        return { success: false, error: "Erreur lors de la mise à jour des signatures." };
    }
}

export async function deleteIntervention(id: string) {
    try {
        const session = await requireSession(["ADMIN", "RECEPTION"]);
        await prisma.$transaction(async (tx) => {
            const existing = await tx.intervention.findUnique({
                where: { id },
                include: { invoice: true, items: true },
            });
            if (!existing) return;

            if (existing.invoice && existing.invoice.status === "Payée") {
                throw new Error("Impossible de supprimer une intervention déjà encaissée.");
            }

            // Retourner au stock les pièces associées si l'intervention n'est pas encore encaissée
            for (const item of existing.items) {
                const qty = roundQty(Number(item.quantity));
                if (item.productId && qty > 0) {
                    const prod = await tx.product.findUnique({ where: { id: item.productId } });
                    if (prod) {
                        const stockBefore = roundQty(Number(prod.stock));
                        const refreshed = await tx.product.update({
                            where: { id: prod.id },
                            data: { stock: { increment: qty } },
                        });
                        await tx.stockMovement.create({
                            data: {
                                productId: prod.id,
                                type: "RETURN",
                                quantity: qty,
                                unit: prod.unit,
                                stockBefore,
                                stockAfter: roundQty(Number(refreshed.stock)),
                                reason: `Annulation / suppression dossier ${existing.customId || existing.id.slice(0, 8)}`,
                                userId: session.user.id,
                                userName: session.user.name,
                            },
                        });
                    }
                }
            }

            await tx.invoice.deleteMany({ where: { interventionId: id } });
            await tx.intervention.delete({ where: { id } });
        }, TX_OPTIONS);
        revalidateAllInterventionPaths(id);
        return { success: true };
    } catch (error: any) {
        return { success: false, error: formatActionError(error, "Erreur lors de la suppression de l'intervention") };
    }
}
