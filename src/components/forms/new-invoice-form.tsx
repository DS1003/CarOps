"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { AddProductDialog } from "@/components/interventions/add-product-dialog";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";
import {
    ArrowLeft,
    ArrowRight,
    Trash,
    FileText,
    Loader,
    Search,
    Plus,
    Minus,
    CheckCircle,
    Printer,
} from "reicon-react";
import { createInvoice } from "@/app/actions/invoices";
import {
    addProductToIntervention,
    removeInterventionProduct,
    updateInterventionProduct,
} from "@/app/actions/interventions";
import { generateInvoicePdf } from "@/lib/pdf-invoice";
import {
    formatQuantityWithUnit,
    getConditionBadgeClass,
    getConditionLabel,
    getUnitSymbol,
    isDecimalUnit,
    roundMoney,
    roundQty,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";

interface InvoiceItem {
    type: "product" | "service" | "custom";
    id: string;
    itemId?: string; // ID réel InterventionProduct en DB si synchronisé
    name: string;
    condition?: string | null;
    unit?: string | null;
    price: number;
    quantity: number;
}

const PAYMENT_METHODS = ["CB", "Espèces", "Virement", "Chèque"];

function buildItemsFromIntervention(int: any, services: any[]): InvoiceItem[] {
    if (!int) return [];
    const prefilled: InvoiceItem[] = [];

    if (Array.isArray(int.services)) {
        int.services.forEach((svcName: string, idx: number) => {
            const catalogMatch = services.find(
                (s) => s.name.toLowerCase() === String(svcName).toLowerCase()
            );
            prefilled.push({
                type: "service",
                id: catalogMatch?.id || `svc-${idx}`,
                name: svcName,
                unit: "Prestation",
                price: catalogMatch?.price || 0,
                quantity: 1,
            });
        });
    }

    if (Array.isArray(int.items) && int.items.length > 0) {
        int.items.forEach((it: any) => {
            prefilled.push({
                type: "product",
                id: it.productId || it.id,
                itemId: it.id,
                name: it.productName,
                condition: it.condition || "NEUF",
                unit: it.unit || "Unité",
                price: Number(it.unitPrice) || 0,
                quantity: Number(it.quantity) || 1,
            });
        });
    } else if (Array.isArray(int.products)) {
        int.products.forEach((p: any, idx: number) => {
            prefilled.push({
                type: "product",
                id: p.id || `prod-${idx}`,
                itemId: p.itemId,
                name: p.name,
                condition: p.condition || "NEUF",
                unit: p.unit || "Unité",
                price: Number(p.price) || 0,
                quantity: Number(p.quantity) || 1,
            });
        });
    }

    if (prefilled.length === 0 && int.cost > 0) {
        prefilled.push({
            type: "service",
            id: "default-int",
            name: int.type || "Prestation atelier",
            unit: "Prestation",
            price: int.cost,
            quantity: 1,
        });
    }

    return prefilled;
}

export function NewInvoiceForm({
    interventions: initialInterventions,
    products,
    services,
    initialInterventionId = "",
}: {
    interventions: any[];
    products: any[];
    services: any[];
    initialInterventionId?: string;
}) {
    const router = useRouter();
    const [interventions, setInterventions] = useState(initialInterventions);
    const [step, setStep] = useState(initialInterventionId ? 2 : 1);
    const [selectedInterventionId, setSelectedInterventionId] = useState(initialInterventionId);
    const [items, setItems] = useState<InvoiceItem[]>(() =>
        buildItemsFromIntervention(
            initialInterventions.find((i: any) => i.id === initialInterventionId),
            services
        )
    );
    const [isLoading, setIsLoading] = useState(false);
    const [syncBusy, setSyncBusy] = useState(false);
    const [addProductModalOpen, setAddProductModalOpen] = useState(false);
    const [intSearch, setIntSearch] = useState("");
    const [catalogSearch, setCatalogSearch] = useState("");
    const [customName, setCustomName] = useState("");
    const [customPrice, setCustomPrice] = useState("");
    const [itemsError, setItemsError] = useState<string | undefined>(undefined);
    const [paymentStatus, setPaymentStatus] = useState<"En attente" | "Payée">("En attente");
    const [finalizeNow, setFinalizeNow] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("CB");
    const [createdInvoice, setCreatedInvoice] = useState<any | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const selectedIntervention = interventions.find((i: any) => i.id === selectedInterventionId);

    useEffect(() => {
        if (!selectedIntervention) return;
        const customExisting = items.filter((i) => i.type === "custom");
        const rebuilt = buildItemsFromIntervention(selectedIntervention, services);
        setItems([...rebuilt, ...customExisting]);
        setItemsError(undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedInterventionId]);

    const applyUpdatedIntervention = (updatedInt: any) => {
        if (!updatedInt) return;
        setInterventions((prev) => prev.map((it) => (it.id === updatedInt.id ? updatedInt : it)));
        const customExisting = items.filter((i) => i.type === "custom");
        const rebuilt = buildItemsFromIntervention(updatedInt, services);
        setItems([...rebuilt, ...customExisting]);
    };

    const filteredInterventions = useMemo(() => {
        const q = intSearch.toLowerCase().trim();
        if (!q) return interventions;
        return interventions.filter((int) => {
            const code = (int.customId || int.id).toLowerCase();
            return (
                code.includes(q) ||
                int.client.name.toLowerCase().includes(q) ||
                int.vehicle.plate.toLowerCase().includes(q) ||
                int.type.toLowerCase().includes(q)
            );
        });
    }, [interventions, intSearch]);

    const filteredServices = useMemo(() => {
        const q = catalogSearch.toLowerCase().trim();
        if (!q) return services;
        return services.filter((s) => s.name.toLowerCase().includes(q));
    }, [services, catalogSearch]);

    const filteredProducts = useMemo(() => {
        const q = catalogSearch.toLowerCase().trim();
        if (!q) return products;
        return products.filter(
            (p) =>
                p.name.toLowerCase().includes(q) ||
                (p.reference || "").toLowerCase().includes(q) ||
                getConditionLabel(p.condition).toLowerCase().includes(q)
        );
    }, [products, catalogSearch]);

    const handleAddItem = async (type: "product" | "service", item: any) => {
        setItemsError(undefined);
        if (type === "product" && selectedIntervention) {
            setSyncBusy(true);
            const res = await addProductToIntervention({
                interventionId: selectedIntervention.id,
                productId: item.id,
                quantity: 1,
            });
            setSyncBusy(false);
            if (!res.success) {
                setItemsError(res.error || "Impossible d'ajouter ce produit.");
                return;
            }
            applyUpdatedIntervention(res.data);
            router.refresh();
            return;
        }

        const existingIndex = items.findIndex((i) => i.type === type && i.id === item.id);
        if (existingIndex >= 0) {
            const updated = [...items];
            updated[existingIndex] = {
                ...updated[existingIndex],
                quantity: updated[existingIndex].quantity + 1,
            };
            setItems(updated);
            return;
        }
        setItems([
            ...items,
            {
                type,
                id: item.id,
                name: item.name,
                unit: "Prestation",
                price: Number(item.price) || 0,
                quantity: 1,
            },
        ]);
    };

    const handleAddCustomItem = () => {
        if (!customName.trim()) return;
        setItemsError(undefined);
        setItems([
            ...items,
            {
                type: "custom",
                id: `custom-${Date.now()}`,
                name: customName.trim(),
                unit: "Unité",
                price: Math.max(0, Number(customPrice) || 0),
                quantity: 1,
            },
        ]);
        setCustomName("");
        setCustomPrice("");
    };

    const handleUpdateQty = async (index: number, direction: 1 | -1) => {
        const item = items[index];
        const step = isDecimalUnit(item.unit) ? 0.5 : 1;
        const nextQty = roundQty(item.quantity + direction * step);

        if (item.type === "product" && item.itemId) {
            setSyncBusy(true);
            setItemsError(undefined);
            if (nextQty <= 0) {
                const res = await removeInterventionProduct(item.itemId);
                setSyncBusy(false);
                if (!res.success) {
                    setItemsError(res.error || "Erreur lors de la suppression.");
                    return;
                }
                applyUpdatedIntervention(res.data);
                router.refresh();
                return;
            }
            const res = await updateInterventionProduct({ itemId: item.itemId, quantity: nextQty });
            setSyncBusy(false);
            if (!res.success) {
                setItemsError(res.error || "Erreur lors de la mise à jour de quantité.");
                return;
            }
            applyUpdatedIntervention(res.data);
            router.refresh();
            return;
        }

        if (nextQty <= 0) {
            setItems(items.filter((_, i) => i !== index));
        } else {
            const updated = [...items];
            updated[index] = { ...updated[index], quantity: nextQty };
            setItems(updated);
        }
    };

    const handleUpdatePrice = async (index: number, value: string) => {
        const newPrice = roundMoney(Math.max(0, Number(value) || 0));
        const item = items[index];
        const updated = [...items];
        updated[index] = { ...updated[index], price: newPrice };
        setItems(updated);

        if (item.type === "product" && item.itemId) {
            const res = await updateInterventionProduct({
                itemId: item.itemId,
                quantity: item.quantity,
                unitPrice: newPrice,
            });
            if (res.success && res.data) {
                applyUpdatedIntervention(res.data);
            }
        }
    };

    const handleRemoveItem = async (index: number) => {
        const item = items[index];
        if (item.type === "product" && item.itemId) {
            setSyncBusy(true);
            const res = await removeInterventionProduct(item.itemId);
            setSyncBusy(false);
            if (!res.success) {
                setItemsError(res.error || "Erreur lors de la suppression.");
                return;
            }
            applyUpdatedIntervention(res.data);
            router.refresh();
            return;
        }
        setItems(items.filter((_, i) => i !== index));
    };

    const calculateTotal = () =>
        roundMoney(items.reduce((sum, item) => sum + item.price * item.quantity, 0));

    const handleSubmit = async () => {
        if (!selectedIntervention) return;
        if (items.length === 0) {
            setItemsError("Ajoutez au moins un service ou produit avant de facturer.");
            return;
        }
        setIsLoading(true);

        const total = calculateTotal();
        const customLines = items
            .filter((it) => it.type === "custom")
            .map((it) => ({
                description: it.name,
                quantity: it.quantity,
                unitPrice: it.price,
                unit: it.unit || "Unité",
            }));

        const result = await createInvoice({
            interventionId: selectedIntervention.id,
            amount: total,
            status: paymentStatus,
            finalize: paymentStatus === "Payée" || finalizeNow,
            method: paymentStatus === "Payée" ? paymentMethod : null,
            customLines,
        });
        setIsLoading(false);

        if (result.success) {
            setCreatedInvoice({
                customId: result.data?.customId || result.data?.id || "FAC",
                date: result.data?.date || new Date().toISOString(),
                amount: Number(result.data?.amount ?? total),
                status: paymentStatus,
                method: paymentStatus === "Payée" ? paymentMethod : null,
                intervention: selectedIntervention,
                lines: items,
            });
            router.refresh();
        } else {
            setErrorMessage(result.error || "Erreur lors de la création de la facture");
        }
    };

    const handleDownloadCreatedPdf = async () => {
        if (!createdInvoice) return;
        const int = createdInvoice.intervention;
        await generateInvoicePdf({
            documentTitle: createdInvoice.status === "Payée" ? "FACTURE ACQUITTÉE" : "FACTURE CLIENT",
            documentNumber: createdInvoice.customId,
            issueDate: createdInvoice.date,
            interventionStatus: "Facturée",
            paymentStatus: createdInvoice.status,
            paymentMethod: createdInvoice.method,
            client: {
                name: int.client.name,
                phone: int.client.phone,
                email: int.client.email,
                address: int.client.address,
                city: int.client.city,
            },
            vehicle: {
                brand: int.vehicle.brand,
                model: int.vehicle.model,
                plate: int.vehicle.plate,
                year: int.vehicle.year,
                mileage: int.vehicle.mileage,
            },
            lines: createdInvoice.lines.map((l: InvoiceItem) => ({
                description: l.name,
                category: l.type === "product" ? "Pièce / Produit" : l.type === "service" ? "Prestation" : "Divers",
                condition: l.type === "product" ? getConditionLabel(l.condition) : null,
                unit: l.unit || "Unité",
                quantity: l.quantity,
                unitPriceHT: l.price / 1.2,
            })),
            totalAmount: createdInvoice.amount,
            notes: int.symptoms,
        });
    };

    if (createdInvoice) {
        return (
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-8 text-center space-y-5 max-w-xl mx-auto">
                <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle className="h-9 w-9" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Facture {createdInvoice.customId} créée</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Client : <span className="font-semibold text-gray-900">{createdInvoice.intervention.client.name}</span> —{" "}
                        <span className="font-bold text-gray-900">{createdInvoice.amount.toLocaleString("fr-FR")} F CFA</span> ({createdInvoice.status})
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleDownloadCreatedPdf}
                        className="h-11 px-5 rounded-xl gap-2 font-semibold"
                    >
                        <Printer className="h-4 w-4" /> Télécharger PDF
                    </Button>
                    <Button
                        type="button"
                        onClick={() => router.push("/secretaire/facture")}
                        className="h-11 px-5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold"
                    >
                        Liste des factures
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => (step === 1 ? router.back() : setStep(1))}
                    className="h-10 w-10 rounded-xl border-gray-200 bg-white"
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Nouvelle Facture</h1>
                    <p className="text-sm text-gray-500">
                        {step === 1
                            ? "Étape 1/2 — Sélectionnez une intervention terminée à facturer"
                            : `Étape 2/2 — Préparation facture pour ${selectedIntervention?.client?.name || ""}`}
                    </p>
                </div>
            </div>

            {step === 1 && (
                <div className="space-y-4">
                    {interventions.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Rechercher par client, plaque, N° intervention..."
                                value={intSearch}
                                onChange={(e) => setIntSearch(e.target.value)}
                                className="pl-10 h-11 rounded-xl bg-white border-gray-200"
                            />
                        </div>
                    )}

                    <div className="grid gap-3">
                        {filteredInterventions.length === 0 ? (
                            <div className="text-center py-14 px-4 bg-white rounded-2xl border border-gray-200/80 space-y-3">
                                <FileText className="h-10 w-10 text-gray-300 mx-auto" />
                                <div>
                                    <h3 className="text-base font-bold text-gray-900">Aucune intervention à facturer</h3>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {intSearch
                                            ? "Aucun résultat pour votre recherche."
                                            : "Toutes les interventions terminées ont déjà été facturées."}
                                    </p>
                                </div>
                                <div className="flex flex-wrap justify-center gap-2 pt-2">
                                    <Link href="/secretaire/intervention">
                                        <Button variant="outline" className="h-10 rounded-xl text-xs font-semibold">
                                            Voir les interventions
                                        </Button>
                                    </Link>
                                    <Link href="/secretaire/facture">
                                        <Button className="h-10 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-semibold">
                                            Voir les factures
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            filteredInterventions.map((int) => (
                                <button
                                    key={int.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedInterventionId(int.id);
                                        setStep(2);
                                    }}
                                    className="w-full text-left bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] transition-all flex justify-between items-center gap-4 cursor-pointer"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2.5 mb-1">
                                            <span className="text-xs font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                                                {int.customId || int.id.slice(0, 8)}
                                            </span>
                                            <h3 className="text-sm font-bold text-gray-900 truncate">{int.client.name}</h3>
                                        </div>
                                        <p className="text-xs text-gray-500 truncate">
                                            {int.vehicle.brand} {int.vehicle.model} ({int.vehicle.plate}) — {int.type}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        {int.cost > 0 && (
                                            <span className="text-sm font-bold text-gray-900 tabular-nums">
                                                {int.cost.toLocaleString("fr-FR")} F CFA
                                            </span>
                                        )}
                                        <ArrowRight className="h-4 w-4 text-gray-400" />
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}

            {step === 2 && selectedIntervention && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-5">
                        {/* Summary Banner */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 p-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="text-xs text-gray-500 font-medium">
                                    {selectedIntervention.customId || selectedIntervention.id.slice(0, 8)} •{" "}
                                    {selectedIntervention.vehicle.brand} {selectedIntervention.vehicle.model} ({selectedIntervention.vehicle.plate})
                                </div>
                                <div className="text-sm font-bold text-gray-900">{selectedIntervention.client.name}</div>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setStep(1)}
                                className="h-8 rounded-lg text-xs font-semibold"
                            >
                                Changer
                            </Button>
                        </div>

                        {/* Items Card */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                <h3 className="font-bold text-gray-900 text-base">Éléments de facturation</h3>
                                <Button
                                    type="button"
                                    disabled={syncBusy}
                                    onClick={() => setAddProductModalOpen(true)}
                                    className="h-9 px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold gap-1.5 cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" /> Ajouter un produit
                                </Button>
                            </div>

                            <div className="space-y-3 min-h-[140px]">
                                {items.length === 0 && (
                                    <div className="text-center py-10 text-gray-400 text-xs border border-dashed border-gray-200 rounded-xl">
                                        Ajoutez des services ou produits avant d&apos;émettre la facture.
                                    </div>
                                )}
                                {items.map((item, idx) => (
                                    <div key={`${item.type}-${item.id}-${idx}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gray-50 rounded-xl">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-semibold text-sm text-gray-900 truncate">{item.name}</span>
                                                {item.type === "product" && (
                                                    <span
                                                        className={cn(
                                                            "px-1.5 py-0.5 rounded text-[10px] font-bold border",
                                                            getConditionBadgeClass(item.condition)
                                                        )}
                                                    >
                                                        {getConditionLabel(item.condition)}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[11px] text-gray-400 uppercase font-semibold">
                                                {item.type === "product"
                                                    ? `Produit • ${item.unit || "Unité"}`
                                                    : item.type === "service"
                                                      ? "Prestation"
                                                      : "Ligne libre"}
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                                            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl px-1 py-0.5">
                                                <button
                                                    type="button"
                                                    disabled={syncBusy}
                                                    onClick={() => handleUpdateQty(idx, -1)}
                                                    aria-label="Diminuer la quantité"
                                                    className="h-9 w-9 sm:h-7 sm:w-7 flex items-center justify-center text-gray-500 hover:text-gray-900 cursor-pointer"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="text-xs font-bold px-1.5 tabular-nums whitespace-nowrap">
                                                    {item.type === "product"
                                                        ? formatQuantityWithUnit(item.quantity, item.unit)
                                                        : item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={syncBusy}
                                                    onClick={() => handleUpdateQty(idx, 1)}
                                                    aria-label="Augmenter la quantité"
                                                    className="h-9 w-9 sm:h-7 sm:w-7 flex items-center justify-center text-gray-500 hover:text-gray-900 cursor-pointer"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={item.price}
                                                    onChange={(e) => handleUpdatePrice(idx, e.target.value)}
                                                    className="w-24 h-9 sm:h-8 text-xs font-bold text-right rounded-lg bg-white"
                                                />
                                                <span className="text-xs font-bold text-gray-500">F CFA</span>
                                                <button
                                                    type="button"
                                                    disabled={syncBusy}
                                                    onClick={() => handleRemoveItem(idx)}
                                                    aria-label="Retirer la ligne"
                                                    className="h-9 w-9 sm:h-8 sm:w-8 flex items-center justify-center text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                                                >
                                                    <Trash className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <FieldError message={itemsError} />

                            {/* Quick Custom Line */}
                            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2">
                                <Input
                                    placeholder="Ligne personnalisée (ex: Main d'œuvre)"
                                    value={customName}
                                    onChange={(e) => setCustomName(e.target.value)}
                                    className="h-9 text-xs rounded-xl bg-gray-50/70"
                                />
                                <Input
                                    type="number"
                                    placeholder="Prix TTC (F CFA)"
                                    value={customPrice}
                                    onChange={(e) => setCustomPrice(e.target.value)}
                                    className="h-9 sm:w-32 text-xs rounded-xl bg-gray-50/70"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleAddCustomItem}
                                    className="h-9 px-3 rounded-xl text-xs font-semibold gap-1 shrink-0"
                                >
                                    <Plus className="h-3.5 w-3.5" /> Ajouter
                                </Button>
                            </div>

                            {/* Payment status option */}
                            <div className="mt-5 pt-4 border-t border-gray-100 space-y-3">
                                <label className="text-xs font-semibold text-gray-600">Statut de règlement</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPaymentStatus("En attente")}
                                        className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                            paymentStatus === "En attente"
                                                ? "bg-amber-50 border-amber-400 text-amber-800"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        En attente (modifiable avant encaissement)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentStatus("Payée")}
                                        className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                            paymentStatus === "Payée"
                                                ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        Encaisser immédiatement (verrouillée)
                                    </button>
                                </div>

                                {paymentStatus === "En attente" && (
                                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer pt-1">
                                        <input
                                            type="checkbox"
                                            checked={finalizeNow}
                                            onChange={(e) => setFinalizeNow(e.target.checked)}
                                            className="h-4 w-4 accent-primary rounded"
                                        />
                                        <span>Finaliser et verrouiller immédiatement cette facture</span>
                                    </label>
                                )}

                                {paymentStatus === "Payée" && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                        {PAYMENT_METHODS.map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => setPaymentMethod(m)}
                                                className={`h-9 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                                                    paymentMethod === m
                                                        ? "bg-gray-900 text-white border-gray-900"
                                                        : "bg-white text-gray-700 border-gray-200"
                                                }`}
                                            >
                                                {m}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-end">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Total HT</p>
                                    <p className="text-sm font-bold text-gray-900 mt-1">Total TTC</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-semibold text-gray-500 tabular-nums">
                                        {Math.round(calculateTotal() / 1.2).toLocaleString("fr-FR")} F CFA
                                    </p>
                                    <p className="text-2xl font-bold text-primary mt-0.5 tabular-nums">
                                        {Math.round(calculateTotal()).toLocaleString("fr-FR")} F CFA
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isLoading || syncBusy}
                            className="w-full h-12 rounded-xl text-sm font-semibold bg-gray-900 hover:bg-black text-white cursor-pointer"
                        >
                            {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Confirmer la Facturation"}
                        </Button>
                    </div>

                    {/* Catalog Sidebar */}
                    <div className="space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                            <Input
                                placeholder="Filtrer services & produits..."
                                value={catalogSearch}
                                onChange={(e) => setCatalogSearch(e.target.value)}
                                className="pl-8 h-10 text-xs rounded-xl bg-white border-gray-200"
                            />
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5">
                            <h4 className="font-bold text-sm text-gray-900 mb-3 pb-2 border-b border-gray-100">Services</h4>
                            <div className="space-y-1 max-h-[220px] overflow-y-auto">
                                {filteredServices.map((s) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => handleAddItem("service", s)}
                                        className="w-full text-left p-2 rounded-xl hover:bg-gray-50 text-xs font-medium flex justify-between items-center cursor-pointer"
                                    >
                                        <span className="text-gray-700 truncate pr-2">{s.name}</span>
                                        <span className="font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded shrink-0">
                                            {s.price.toLocaleString("fr-FR")} F CFA
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5">
                            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                                <h4 className="font-bold text-sm text-gray-900">Produits</h4>
                                <button
                                    type="button"
                                    onClick={() => setAddProductModalOpen(true)}
                                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                                >
                                    Sélection avancée
                                </button>
                            </div>
                            <div className="space-y-1 max-h-[220px] overflow-y-auto">
                                {filteredProducts.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        disabled={p.stock <= 0 || syncBusy}
                                        onClick={() => handleAddItem("product", p)}
                                        className="w-full text-left p-2 rounded-xl hover:bg-gray-50 text-xs font-medium flex justify-between items-center cursor-pointer disabled:opacity-45"
                                    >
                                        <div className="min-w-0 pr-2">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-gray-800 font-semibold truncate">{p.name}</span>
                                                <span
                                                    className={cn(
                                                        "px-1.5 py-0.2 rounded text-[9px] font-bold border shrink-0",
                                                        getConditionBadgeClass(p.condition)
                                                    )}
                                                >
                                                    {getConditionLabel(p.condition)}
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-gray-400">
                                                Stock: {formatQuantityWithUnit(Number(p.stock), p.unit)}
                                            </div>
                                        </div>
                                        <span className="font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded shrink-0">
                                            {p.price.toLocaleString("fr-FR")} F / {getUnitSymbol(p.unit)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {selectedIntervention && (
                <AddProductDialog
                    isOpen={addProductModalOpen}
                    onClose={() => setAddProductModalOpen(false)}
                    interventionId={selectedIntervention.id}
                    products={products}
                    onProductAdded={(updatedInt) => {
                        applyUpdatedIntervention(updatedInt);
                        router.refresh();
                    }}
                />
            )}

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Création impossible"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
