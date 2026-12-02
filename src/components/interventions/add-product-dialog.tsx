"use client";

import { useState, useMemo, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Box, Plus, Minus, Loader, AlertTriangle, CheckCircle } from "reicon-react";
import {
    SerializedProduct,
    formatQuantityWithUnit,
    getConditionBadgeClass,
    getConditionLabel,
    getUnitSymbol,
    isDecimalUnit,
    parseDecimalInput,
    roundMoney,
    roundQty,
} from "@/lib/inventory";
import { addProductToIntervention } from "@/app/actions/interventions";
import { cn } from "@/lib/utils";

interface AddProductDialogProps {
    isOpen: boolean;
    onClose: () => void;
    interventionId: string;
    products: SerializedProduct[];
    onProductAdded?: (updatedIntervention: any) => void;
}

export function AddProductDialog({
    isOpen,
    onClose,
    interventionId,
    products,
    onProductAdded,
}: AddProductDialogProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [conditionFilter, setConditionFilter] = useState<"ALL" | "NEUF" | "OCCASION">("ALL");
    const [selectedProductId, setSelectedProductId] = useState<string>("");
    const [qtyInput, setQtyInput] = useState<string>("1");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setErrorMsg(null);
            setSelectedProductId("");
            setQtyInput("1");
            setSearchTerm("");
            setConditionFilter("ALL");
        }
    }, [isOpen]);

    const filteredProducts = useMemo(() => {
        const q = searchTerm.toLowerCase().trim();
        return products.filter((p) => {
            const matchesCond = conditionFilter === "ALL" || p.condition === conditionFilter;
            if (!matchesCond) return false;
            if (!q) return true;
            const condLabel = getConditionLabel(p.condition).toLowerCase();
            return (
                p.name.toLowerCase().includes(q) ||
                (p.reference || "").toLowerCase().includes(q) ||
                (p.category || "").toLowerCase().includes(q) ||
                condLabel.includes(q)
            );
        });
    }, [products, searchTerm, conditionFilter]);

    const selectedProduct = useMemo(
        () => products.find((p) => p.id === selectedProductId) || null,
        [products, selectedProductId]
    );

    const parsedQty = parseDecimalInput(qtyInput);
    const isDecimal = selectedProduct
        ? isDecimalUnit(selectedProduct.unit, selectedProduct.allowDecimal)
        : false;
    const lineTotal =
        selectedProduct && Number.isFinite(parsedQty) && parsedQty > 0
            ? roundMoney(selectedProduct.price * roundQty(parsedQty))
            : 0;

    const handleSelectProduct = (prod: SerializedProduct) => {
        setSelectedProductId(prod.id);
        setErrorMsg(null);
        const decimalAllowed = isDecimalUnit(prod.unit, prod.allowDecimal);
        const defaultQty =
            prod.stock < 1 && prod.stock > 0 && decimalAllowed ? String(prod.stock).replace(".", ",") : "1";
        setQtyInput(defaultQty);
    };

    const handleStep = (delta: number) => {
        if (!selectedProduct) return;
        const current = Number.isFinite(parsedQty) ? parsedQty : 0;
        const step = isDecimal ? 0.5 : 1;
        const next = Math.max(step, roundQty(current + delta * step));
        setQtyInput(String(Math.min(selectedProduct.stock, next)).replace(".", ","));
        setErrorMsg(null);
    };

    const handleConfirm = async () => {
        if (!selectedProduct) {
            setErrorMsg("Sélectionnez un produit dans le catalogue.");
            return;
        }
        const qty = parseDecimalInput(qtyInput);
        if (!Number.isFinite(qty) || qty <= 0) {
            setErrorMsg("Veuillez saisir une quantité strictement positive.");
            return;
        }
        const rounded = roundQty(qty);
        if (!isDecimal && Math.abs(rounded - Math.round(rounded)) > 1e-6) {
            setErrorMsg(`L'unité "${selectedProduct.unit}" n'accepte que des quantités entières.`);
            return;
        }
        if (rounded > selectedProduct.stock) {
            setErrorMsg(
                `Stock insuffisant : ${formatQuantityWithUnit(selectedProduct.stock, selectedProduct.unit)} disponible(s).`
            );
            return;
        }

        setSubmitting(true);
        setErrorMsg(null);
        const res = await addProductToIntervention({
            interventionId,
            productId: selectedProduct.id,
            quantity: rounded,
        });
        setSubmitting(false);

        if (!res.success) {
            setErrorMsg(res.error || "Erreur lors de l'ajout du produit.");
            return;
        }

        onProductAdded?.(res.data);
        onClose();
    };

    return (
        <Dialog
            isOpen={isOpen}
            onClose={() => !submitting && onClose()}
            title="Ajouter un produit à l'intervention"
            description="Sélectionnez une pièce (neuve ou occasion) ou un consommable (ex: huile en litres)."
            className="max-w-2xl"
        >
            <div className="space-y-4">
                {/* Search + Condition Filters */}
                <div className="space-y-2.5">
                    <div className="relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Rechercher par nom, référence SKU, catégorie..."
                            className="pl-10 h-11 rounded-xl bg-gray-50 border-gray-200 text-sm"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {(
                            [
                                { id: "ALL", label: "Tous les produits" },
                                { id: "NEUF", label: "Neufs" },
                                { id: "OCCASION", label: "D'occasion" },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setConditionFilter(tab.id)}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                                    conditionFilter === tab.id
                                        ? "bg-gray-900 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Product picker list */}
                <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
                    {filteredProducts.length === 0 ? (
                        <div className="py-10 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                            Aucun produit trouvé dans le catalogue.
                        </div>
                    ) : (
                        filteredProducts.map((p) => {
                            const outOfStock = p.stock <= 0;
                            const isSelected = p.id === selectedProductId;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    disabled={outOfStock}
                                    onClick={() => handleSelectProduct(p)}
                                    className={cn(
                                        "w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                                        isSelected
                                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                                            : "border-gray-200/80 bg-gray-50/50 hover:bg-white hover:border-gray-300"
                                    )}
                                >
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="h-9 w-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 text-gray-500">
                                            <Box className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-bold text-sm text-gray-900 truncate">
                                                    {p.name}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                                                        getConditionBadgeClass(p.condition)
                                                    )}
                                                >
                                                    {getConditionLabel(p.condition)}
                                                </span>
                                            </div>
                                            <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                                                {p.reference && (
                                                    <span className="font-mono text-[11px] bg-gray-100 px-1.5 py-0.5 rounded">
                                                        {p.reference}
                                                    </span>
                                                )}
                                                <span>{p.category}</span>
                                                <span>•</span>
                                                <span
                                                    className={cn(
                                                        "font-semibold",
                                                        outOfStock
                                                            ? "text-rose-600"
                                                            : p.stock <= p.minStock
                                                              ? "text-amber-600"
                                                              : "text-emerald-700"
                                                    )}
                                                >
                                                    Stock : {formatQuantityWithUnit(p.stock, p.unit)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-sm font-bold text-gray-900 tabular-nums">
                                            {p.price.toLocaleString("fr-FR")} F CFA
                                        </div>
                                        <div className="text-[11px] text-gray-400">
                                            / {getUnitSymbol(p.unit)}
                                        </div>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>

                {/* Quantity + Summary */}
                {selectedProduct && (
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                                <div className="text-xs font-bold text-gray-900 truncate">
                                    {selectedProduct.name} ({getConditionLabel(selectedProduct.condition)})
                                </div>
                                <div className="text-[11px] text-gray-500">
                                    Disponible : {formatQuantityWithUnit(selectedProduct.stock, selectedProduct.unit)} • P.U. :{" "}
                                    {selectedProduct.price.toLocaleString("fr-FR")} F CFA
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleStep(-1)}
                                    aria-label="Diminuer la quantité"
                                    className="h-10 w-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                                >
                                    <Minus className="h-4 w-4" />
                                </button>
                                <div className="relative w-28">
                                    <Input
                                        type="text"
                                        inputMode={isDecimal ? "decimal" : "numeric"}
                                        value={qtyInput}
                                        onChange={(e) => {
                                            setQtyInput(e.target.value);
                                            setErrorMsg(null);
                                        }}
                                        placeholder={isDecimal ? "Ex: 3,5" : "Ex: 1"}
                                        className="h-10 text-center font-bold text-sm rounded-xl bg-white pr-8"
                                    />
                                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-gray-400">
                                        {getUnitSymbol(selectedProduct.unit)}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleStep(1)}
                                    aria-label="Augmenter la quantité"
                                    className="h-10 w-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {isDecimal && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-medium text-gray-500 mr-1">Rapide :</span>
                                {[0.5, 1, 1.5, 2, 3.5, 5].map((preset) => (
                                    <button
                                        key={preset}
                                        type="button"
                                        disabled={preset > selectedProduct.stock}
                                        onClick={() => {
                                            setQtyInput(String(preset).replace(".", ","));
                                            setErrorMsg(null);
                                        }}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-gray-200 hover:border-primary hover:text-primary disabled:opacity-40 cursor-pointer"
                                    >
                                        {String(preset).replace(".", ",")} {getUnitSymbol(selectedProduct.unit)}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="pt-2 border-t border-gray-200 flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-600">Sous-total ligne</span>
                            <span className="text-base font-bold text-gray-900 tabular-nums">
                                {lineTotal.toLocaleString("fr-FR")} F CFA
                            </span>
                        </div>
                    </div>
                )}

                {errorMsg && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={submitting}
                        onClick={onClose}
                        className="h-10 px-4 rounded-xl font-semibold"
                    >
                        Annuler
                    </Button>
                    <Button
                        type="button"
                        disabled={submitting || !selectedProduct}
                        onClick={handleConfirm}
                        className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                    >
                        {submitting ? (
                            <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                            <CheckCircle className="h-4 w-4" />
                        )}
                        Ajouter et déduire le stock
                    </Button>
                </DialogFooter>
            </div>
        </Dialog>
    );
}
