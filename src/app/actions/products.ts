"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
    isDecimalUnit,
    roundQty,
    roundMoney,
    serializeProduct,
    serializeStockMovement,
    ProductConditionValue,
    StockMovementTypeValue,
} from "@/lib/inventory";

const ProductSchema = z.object({
    reference: z.string().trim().max(80).optional().nullable(),
    name: z.string().trim().min(1, "La désignation est requise"),
    category: z.string().trim().min(1, "La catégorie est requise"),
    description: z.string().trim().max(500).optional().nullable(),
    condition: z.enum(["NEUF", "OCCASION"]).default("NEUF"),
    price: z.coerce.number().min(0, "Le prix de vente ne peut pas être négatif"),
    purchasePrice: z.coerce.number().min(0, "Le prix d'achat ne peut pas être négatif").default(0),
    stock: z.coerce.number().min(0, "Le stock ne peut pas être négatif"),
    minStock: z.coerce.number().min(0, "Le seuil d'alerte ne peut pas être négatif"),
    unit: z.string().trim().min(1, "L'unité est requise"),
    containerCapacity: z.coerce.number().positive("La capacité doit être positive").optional().nullable(),
    allowDecimal: z.boolean().optional(),
});

const StockAdjustmentSchema = z.object({
    productId: z.string().min(1, "Produit requis"),
    type: z.enum(["RESTOCK", "CONSUMPTION", "SALE", "ADJUSTMENT", "RETURN", "CORRECTION"]),
    quantity: z.coerce.number().refine((v) => Number.isFinite(v), "Quantité invalide"),
    reason: z.string().trim().max(300).optional(),
    interventionId: z.string().optional().nullable(),
});

function revalidateProductPaths() {
    revalidatePath("/admin");
    revalidatePath("/admin/stock");
    revalidatePath("/admin/produit");
    revalidatePath("/reception");
    revalidatePath("/reception/produit");
    revalidatePath("/secretaire");
    revalidatePath("/secretaire/produit");
    revalidatePath("/atelier");
}

function validateQuantityForUnit(qty: number, unit: string, allowDecimalFlag?: boolean): string | null {
    if (!Number.isFinite(qty)) return "Quantité numérique invalide.";
    const allowDecimal = isDecimalUnit(unit, allowDecimalFlag);
    const rounded = roundQty(qty);
    if (!allowDecimal && Math.abs(rounded - Math.round(rounded)) > 1e-6) {
        return `L'unité "${unit}" n'accepte que des quantités entières.`;
    }
    return null;
}

export async function getProducts() {
    try {
        await requireSession();
        const [products, movementAgg] = await Promise.all([
            prisma.product.findMany({
                orderBy: [{ name: "asc" }, { condition: "asc" }],
            }),
            prisma.stockMovement.groupBy({
                by: ["productId", "type"],
                _sum: { quantity: true },
            }),
        ]);

        const consumedMap = new Map<string, number>();
        for (const row of movementAgg) {
            if (row.type === "CONSUMPTION" || row.type === "SALE") {
                const current = consumedMap.get(row.productId) || 0;
                consumedMap.set(row.productId, roundQty(current + Math.abs(Number(row._sum.quantity || 0))));
            } else if (row.type === "RETURN") {
                const current = consumedMap.get(row.productId) || 0;
                consumedMap.set(row.productId, Math.max(0, roundQty(current - Math.abs(Number(row._sum.quantity || 0)))));
            }
        }

        const serialized = products.map((p) => serializeProduct(p, consumedMap.get(p.id) || 0));
        return { success: true, data: serialized };
    } catch (error) {
        console.error("Error fetching products:", error);
        return { success: false, error: "Erreur lors de la récupération des produits" };
    }
}

export async function getProductMovements(productId?: string, limit = 100) {
    try {
        await requireSession();
        const movements = await prisma.stockMovement.findMany({
            where: productId ? { productId } : undefined,
            include: {
                intervention: { select: { customId: true } },
                product: { select: { name: true, reference: true, condition: true } },
            },
            orderBy: { createdAt: "desc" },
            take: limit,
        });

        return {
            success: true,
            data: movements.map((m) => ({
                ...serializeStockMovement(m),
                productName: m.product?.name || "",
                productReference: m.product?.reference || null,
                productCondition: (m.product?.condition || "NEUF") as ProductConditionValue,
            })),
        };
    } catch (error) {
        console.error("Error fetching stock movements:", error);
        return { success: false, error: "Erreur lors du chargement de l'historique de stock" };
    }
}

export async function createProduct(data: z.input<typeof ProductSchema>) {
    try {
        const session = await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);
        const normalizedInput = {
            ...data,
            containerCapacity:
                data.containerCapacity === undefined ||
                data.containerCapacity === null ||
                (data.containerCapacity as unknown) === "" ||
                Number(data.containerCapacity) <= 0
                    ? null
                    : Number(data.containerCapacity),
        };
        const validated = ProductSchema.parse(normalizedInput);
        const allowDecimal = isDecimalUnit(validated.unit, validated.allowDecimal);

        const stockErr = validateQuantityForUnit(validated.stock, validated.unit, allowDecimal);
        if (stockErr) return { success: false, error: stockErr };

        const initialStock = roundQty(validated.stock);
        const minStock = roundQty(validated.minStock);

        const product = await prisma.$transaction(async (tx) => {
            const created = await tx.product.create({
                data: {
                    reference: validated.reference || null,
                    name: validated.name,
                    category: validated.category,
                    description: validated.description || null,
                    condition: validated.condition,
                    price: roundMoney(validated.price),
                    purchasePrice: roundMoney(validated.purchasePrice),
                    stock: initialStock,
                    minStock,
                    unit: validated.unit,
                    containerCapacity: validated.containerCapacity != null ? roundQty(validated.containerCapacity) : null,
                    allowDecimal,
                },
            });

            await tx.stockMovement.create({
                data: {
                    productId: created.id,
                    type: "INITIAL",
                    quantity: initialStock,
                    unit: created.unit,
                    stockBefore: 0,
                    stockAfter: initialStock,
                    reason:
                        created.containerCapacity != null
                            ? `Stock initial (contenant ${roundQty(Number(created.containerCapacity))} ${created.unit})`
                            : "Création de la fiche produit",
                    userId: session.user.id,
                    userName: session.user.name,
                },
            });

            return created;
        }, { maxWait: 10000, timeout: 25000 });

        revalidateProductPaths();
        return { success: true, data: serializeProduct(product, 0) };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        console.error("Create Product Error:", error);
        return { success: false, error: "Erreur lors de la création du produit" };
    }
}

export async function updateProduct(id: string, data: Partial<z.input<typeof ProductSchema>> & { stockReason?: string }) {
    try {
        const session = await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION"]);
        const existing = await prisma.product.findUnique({ where: { id } });
        if (!existing) {
            return { success: false, error: "Produit introuvable." };
        }

        const nextUnit = data.unit !== undefined ? data.unit.trim() : existing.unit;
        if (!nextUnit) return { success: false, error: "L'unité est requise." };

        const allowDecimal = isDecimalUnit(nextUnit, data.allowDecimal);

        if (data.stock !== undefined) {
            const stockVal = Number(data.stock);
            if (!Number.isFinite(stockVal) || stockVal < 0) {
                return { success: false, error: "Le stock ne peut pas être négatif." };
            }
            const err = validateQuantityForUnit(stockVal, nextUnit, allowDecimal);
            if (err) return { success: false, error: err };
        }

        const nextCap =
            data.containerCapacity !== undefined
                ? data.containerCapacity === null || (data.containerCapacity as unknown) === "" || Number(data.containerCapacity) <= 0
                    ? null
                    : roundQty(Number(data.containerCapacity))
                : existing.containerCapacity != null
                  ? roundQty(Number(existing.containerCapacity))
                  : null;

        const updated = await prisma.$transaction(async (tx) => {
            const currentStock = roundQty(Number(existing.stock));
            const targetStock = data.stock !== undefined ? roundQty(Number(data.stock)) : currentStock;
            const delta = roundQty(targetStock - currentStock);

            const prod = await tx.product.update({
                where: { id },
                data: {
                    reference: data.reference !== undefined ? data.reference || null : existing.reference,
                    name: data.name !== undefined ? data.name.trim() : existing.name,
                    category: data.category !== undefined ? data.category.trim() : existing.category,
                    description: data.description !== undefined ? data.description || null : existing.description,
                    condition: (data.condition || existing.condition) as ProductConditionValue,
                    price: data.price !== undefined ? roundMoney(Math.max(0, Number(data.price))) : existing.price,
                    purchasePrice:
                        data.purchasePrice !== undefined
                            ? roundMoney(Math.max(0, Number(data.purchasePrice)))
                            : existing.purchasePrice,
                    stock: targetStock,
                    minStock: data.minStock !== undefined ? roundQty(Math.max(0, Number(data.minStock))) : existing.minStock,
                    unit: nextUnit,
                    containerCapacity: nextCap,
                    allowDecimal,
                },
            });

            if (Math.abs(delta) > 1e-6) {
                const moveType: StockMovementTypeValue = delta > 0 ? "RESTOCK" : "ADJUSTMENT";
                await tx.stockMovement.create({
                    data: {
                        productId: prod.id,
                        type: moveType,
                        quantity: delta,
                        unit: prod.unit,
                        stockBefore: currentStock,
                        stockAfter: targetStock,
                        reason:
                            data.stockReason ||
                            (delta > 0
                                ? "Réapprovisionnement / mise à jour fiche produit"
                                : "Ajustement manuel d'inventaire"),
                        userId: session.user.id,
                        userName: session.user.name,
                    },
                });
            }

            return prod;
        }, { maxWait: 10000, timeout: 25000 });

        revalidateProductPaths();
        return { success: true, data: serializeProduct(updated) };
    } catch (error) {
        console.error("Update Product Error:", error);
        return { success: false, error: "Erreur lors de la mise à jour du produit" };
    }
}

export async function adjustProductStock(input: z.input<typeof StockAdjustmentSchema>) {
    try {
        const session = await requireSession(["ADMIN", "SECRETAIRE", "RECEPTION", "ATELIER"]);
        const validated = StockAdjustmentSchema.parse(input);

        const product = await prisma.product.findUnique({ where: { id: validated.productId } });
        if (!product) {
            return { success: false, error: "Produit introuvable." };
        }

        const allowDecimal = isDecimalUnit(product.unit, product.allowDecimal);
        const qtyErr = validateQuantityForUnit(validated.quantity, product.unit, allowDecimal);
        if (qtyErr) return { success: false, error: qtyErr };

        const qty = roundQty(validated.quantity);

        if (validated.type !== "ADJUSTMENT" && validated.type !== "CORRECTION" && qty <= 0) {
            return { success: false, error: "La quantité du mouvement doit être strictement positive." };
        }

        const updatedProduct = await prisma.$transaction(async (tx) => {
            const current = await tx.product.findUnique({ where: { id: validated.productId } });
            if (!current) throw new Error("Produit introuvable.");

            const stockBefore = roundQty(Number(current.stock));
            let delta = 0;

            if (validated.type === "RESTOCK" || validated.type === "RETURN") {
                delta = qty;
            } else if (validated.type === "CONSUMPTION" || validated.type === "SALE") {
                delta = -qty;
            } else if (validated.type === "ADJUSTMENT") {
                // Pour un ajustement d'inventaire, quantity représente le nouveau stock constaté
                if (qty < 0) throw new Error("Le stock ajusté ne peut pas être négatif.");
                delta = roundQty(qty - stockBefore);
            } else if (validated.type === "CORRECTION") {
                delta = qty; // delta signé positif ou négatif
            }

            if (Math.abs(delta) < 1e-6) {
                throw new Error("Aucun changement de quantité détecté.");
            }

            const stockAfter = roundQty(stockBefore + delta);
            if (stockAfter < 0) {
                throw new Error(
                    `Stock insuffisant pour "${current.name}" (disponible : ${stockBefore} ${current.unit}).`
                );
            }

            if (delta < 0) {
                const absOut = Math.abs(delta);
                const res = await tx.product.updateMany({
                    where: {
                        id: current.id,
                        stock: { gte: absOut },
                    },
                    data: {
                        stock: { decrement: absOut },
                    },
                });
                if (res.count === 0) {
                    throw new Error(
                        `Stock insuffisant pour "${current.name}" suite à une modification concurrente.`
                    );
                }
            } else {
                await tx.product.update({
                    where: { id: current.id },
                    data: { stock: { increment: delta } },
                });
            }

            const refreshed = await tx.product.findUniqueOrThrow({ where: { id: current.id } });
            const realAfter = roundQty(Number(refreshed.stock));

            await tx.stockMovement.create({
                data: {
                    productId: current.id,
                    type: validated.type,
                    quantity: delta,
                    unit: current.unit,
                    stockBefore,
                    stockAfter: realAfter,
                    reason:
                        validated.reason?.trim() ||
                        (validated.type === "RESTOCK"
                            ? "Réapprovisionnement stock"
                            : validated.type === "ADJUSTMENT"
                              ? `Ajustement d'inventaire (${stockBefore} → ${realAfter})`
                              : validated.type === "CONSUMPTION"
                                ? "Sortie consommable atelier"
                                : "Mouvement de stock"),
                    interventionId: validated.interventionId || null,
                    userId: session.user.id,
                    userName: session.user.name,
                },
            });

            return refreshed;
        }, { maxWait: 10000, timeout: 25000 });

        revalidateProductPaths();
        return { success: true, data: serializeProduct(updatedProduct) };
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.issues[0].message };
        }
        return { success: false, error: error?.message || "Erreur lors de l'ajustement de stock." };
    }
}

export async function deleteProduct(id: string) {
    try {
        await requireSession(["ADMIN"]);
        await prisma.product.delete({
            where: { id },
        });
        revalidateProductPaths();
        return { success: true };
    } catch (error) {
        return { success: false, error: "Erreur lors de la suppression du produit" };
    }
}

export async function applyGlobalLowStockThreshold(threshold: number) {
    try {
        await requireSession(["ADMIN"]);
        const val = roundQty(Math.max(0, Number(threshold) || 0));
        const res = await prisma.product.updateMany({
            data: { minStock: val },
        });
        revalidateProductPaths();
        return { success: true, count: res.count };
    } catch (error) {
        console.error("Error applying global stock threshold:", error);
        return { success: false, error: "Erreur lors de l'application du seuil de stock" };
    }
}
