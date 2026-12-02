"use client";

import { useState, useMemo } from "react";
import {
    Plus,
    Minus,
    Box,
    AlertTriangle,
    Search,
    Edit,
    Trash,
    Loader,
    Clock,
    Sliders,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { ProductModal } from "@/components/modals/product-modal";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";
import {
    SerializedProduct,
    SerializedStockMovement,
    formatQuantityWithUnit,
    getConditionBadgeClass,
    getConditionLabel,
    getMovementTypeLabel,
    getUnitSymbol,
    isDecimalUnit,
    parseDecimalInput,
    roundQty,
} from "@/lib/inventory";
import {
    createProduct,
    updateProduct,
    deleteProduct,
    adjustProductStock,
    getProductMovements,
} from "@/app/actions/products";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Fluides", "Filtres", "Freinage", "Pneumatiques", "Éclairage", "Pièces Moteur", "Carrosserie", "Autre"];

export function ProductList({ initialProducts }: { initialProducts: SerializedProduct[] }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [conditionFilter, setConditionFilter] = useState<"ALL" | "NEUF" | "OCCASION">("ALL");
    const [lowStockOnly, setLowStockOnly] = useState(false);

    // Modals state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<SerializedProduct | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Stock adjustment dialog
    const [adjustTarget, setAdjustTarget] = useState<SerializedProduct | null>(null);
    const [adjustType, setAdjustType] = useState<"RESTOCK" | "CONSUMPTION" | "ADJUSTMENT" | "RETURN">("RESTOCK");
    const [adjustQtyInput, setAdjustQtyInput] = useState("10");
    const [adjustReason, setAdjustReason] = useState("");
    const [adjustBusy, setAdjustBusy] = useState(false);
    const [adjustError, setAdjustError] = useState<string | null>(null);

    // Stock history dialog
    const [historyOpen, setHistoryOpen] = useState(false);
    const [historyTitle, setHistoryTitle] = useState("");
    const [historyLoading, setHistoryLoading] = useState(false);
    const [movements, setMovements] = useState<(SerializedStockMovement & { productName?: string; productCondition?: string })[]>([]);

    const lowStockCount = initialProducts.filter((p) => p.stock <= p.minStock).length;

    const filteredProducts = useMemo(() => {
        const q = searchTerm.toLowerCase().trim();
        return initialProducts.filter((p) => {
            const condLabel = getConditionLabel(p.condition).toLowerCase();
            const matchesSearch =
                !q ||
                p.name.toLowerCase().includes(q) ||
                (p.reference || "").toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                condLabel.includes(q);
            const matchesCat = categoryFilter === "ALL" || p.category === categoryFilter;
            const matchesCond = conditionFilter === "ALL" || p.condition === conditionFilter;
            const matchesLow = !lowStockOnly || p.stock <= p.minStock;
            return matchesSearch && matchesCat && matchesCond && matchesLow;
        });
    }, [initialProducts, searchTerm, categoryFilter, conditionFilter, lowStockOnly]);

    const handleSaveProduct = async (payload: any) => {
        const res = editingProduct
            ? await updateProduct(editingProduct.id, payload)
            : await createProduct(payload);

        if (!res.success) {
            setErrorMessage(res.error || "Erreur lors de l'enregistrement.");
        } else {
            router.refresh();
        }
    };

    const handleQuickStep = async (product: SerializedProduct, direction: 1 | -1) => {
        const decimalAllowed = isDecimalUnit(product.unit, product.allowDecimal);
        const step = decimalAllowed ? 0.5 : 1;
        const type = direction > 0 ? "RESTOCK" : "CONSUMPTION";
        const res = await adjustProductStock({
            productId: product.id,
            type,
            quantity: step,
            reason:
                direction > 0
                    ? `Ajout rapide (+${step} ${getUnitSymbol(product.unit)})`
                    : `Consommation rapide (-${step} ${getUnitSymbol(product.unit)})`,
        });
        if (!res.success) {
            setErrorMessage(res.error || "Erreur lors de l'ajustement du stock.");
        } else {
            router.refresh();
        }
    };

    const openAdjustDialog = (product: SerializedProduct, defaultType: "RESTOCK" | "ADJUSTMENT" = "RESTOCK") => {
        setAdjustTarget(product);
        setAdjustType(defaultType);
        const isDec = isDecimalUnit(product.unit, product.allowDecimal);
        setAdjustQtyInput(
            defaultType === "ADJUSTMENT"
                ? String(product.stock).replace(".", ",")
                : isDec
                    ? "5"
                    : "1"
        );
        setAdjustReason("");
        setAdjustError(null);
    };

    const handleConfirmAdjustment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!adjustTarget) return;
        const val = parseDecimalInput(adjustQtyInput);
        if (!Number.isFinite(val) || (adjustType !== "ADJUSTMENT" && val <= 0) || val < 0) {
            setAdjustError("Quantité invalide.");
            return;
        }
        setAdjustBusy(true);
        setAdjustError(null);
        const res = await adjustProductStock({
            productId: adjustTarget.id,
            type: adjustType,
            quantity: roundQty(val),
            reason: adjustReason.trim() || undefined,
        });
        setAdjustBusy(false);
        if (!res.success) {
            setAdjustError(res.error || "Erreur lors du mouvement de stock.");
            return;
        }
        setAdjustTarget(null);
        router.refresh();
    };

    const openHistory = async (product?: SerializedProduct) => {
        setHistoryTitle(
            product
                ? `Historique : ${product.name} (${getConditionLabel(product.condition)})`
                : "Historique global des mouvements de stock"
        );
        setHistoryOpen(true);
        setHistoryLoading(true);
        const res = await getProductMovements(product?.id, 100);
        setHistoryLoading(false);
        if (res.success && res.data) {
            setMovements(res.data);
        } else {
            setMovements([]);
        }
    };

    const handleDelete = (id: string, name: string) => {
        setDeleteTarget({ id, name });
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        const target = deleteTarget;
        setDeleteTarget(null);
        const res = await deleteProduct(target.id);
        if (!res.success) {
            setErrorMessage(res.error || "Erreur lors de la suppression du produit.");
        } else {
            router.refresh();
        }
    };

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Gestion du Stock &amp; Catalogue
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {initialProducts.length} référence(s) •{" "}
                        <span className={lowStockCount > 0 ? "text-amber-600 font-semibold" : ""}>
                            {lowStockCount} en alerte de stock bas
                        </span>
                    </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => openHistory()}
                        className="h-11 rounded-xl gap-2 font-semibold px-4 border-gray-200 bg-white"
                    >
                        <Clock className="h-4 w-4" /> Mouvements
                    </Button>
                    <Button
                        type="button"
                        onClick={() => {
                            setEditingProduct(null);
                            setModalOpen(true);
                        }}
                        className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm"
                    >
                        <Plus className="h-4 w-4" /> Nouveau Produit
                    </Button>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-3">
                <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Rechercher par nom, référence, catégorie, neuf/occasion..."
                            className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                            {(
                                [
                                    { id: "ALL", label: "Tous" },
                                    { id: "NEUF", label: "Neufs" },
                                    { id: "OCCASION", label: "Occasion" },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setConditionFilter(tab.id)}
                                    className={cn(
                                        "px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                                        conditionFilter === tab.id
                                            ? "bg-white text-gray-900 shadow-xs"
                                            : "text-gray-600 hover:text-gray-900"
                                    )}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => setLowStockOnly(!lowStockOnly)}
                            className={`inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${lowStockOnly
                                ? "bg-amber-50 border-amber-200 text-amber-700"
                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                        >
                            <AlertTriangle className="h-4 w-4" />
                            Stock bas ({lowStockCount})
                        </button>
                    </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {["ALL", ...CATEGORIES].map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryFilter(cat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${categoryFilter === cat
                                ? "bg-gray-900 text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                        >
                            {cat === "ALL" ? "Toutes catégories" : cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 px-4 text-center">
                    <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                        <Box className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-gray-900">Aucun produit trouvé</p>
                    <p className="text-xs text-gray-500 mt-1">Ajoutez une référence ou modifiez vos filtres.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                    {filteredProducts.map((product) => {
                        const isLow = product.stock <= product.minStock;
                        const hasCapacity = product.containerCapacity != null && product.containerCapacity > 0;
                        const fillPercent = hasCapacity
                            ? Math.min(100, Math.max(0, Math.round((product.stock / product.containerCapacity!) * 100)))
                            : null;
                        const unitSym = getUnitSymbol(product.unit);

                        return (
                            <div
                                key={product.id}
                                className="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 hover:border-gray-300 transition-all flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex justify-between items-start gap-2 mb-3.5">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span
                                                className={cn(
                                                    "px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border",
                                                    getConditionBadgeClass(product.condition)
                                                )}
                                            >
                                                {getConditionLabel(product.condition)}
                                            </span>
                                            {isLow && (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 border border-red-100 text-[10px] font-bold uppercase">
                                                    <AlertTriangle className="h-3 w-3" /> Bas
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-0.5 shrink-0">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Historique du produit"
                                                title="Historique des mouvements"
                                                onClick={() => openHistory(product)}
                                                className="h-9 w-9 lg:h-8 lg:w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                            >
                                                <Clock className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Modifier le produit"
                                                onClick={() => {
                                                    setEditingProduct(product);
                                                    setModalOpen(true);
                                                }}
                                                className="h-9 w-9 lg:h-8 lg:w-8 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                                            >
                                                <Edit className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Supprimer le produit"
                                                onClick={() => handleDelete(product.id, product.name)}
                                                className="h-9 w-9 lg:h-8 lg:w-8 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                            >
                                                <Trash className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    <h3 className="font-bold text-gray-900 text-base leading-snug">
                                        {product.name}
                                    </h3>
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-gray-500 mt-1">
                                        <span>{product.category}</span>
                                        {product.reference && (
                                            <span className="font-mono text-[11px] bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
                                                {product.reference}
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-3.5 flex items-baseline gap-1">
                                        <span className="text-xl font-bold text-gray-900 tabular-nums">
                                            {product.price.toLocaleString("fr-FR")} F CFA
                                        </span>
                                        <span className="text-xs font-medium text-gray-400">/ {unitSym}</span>
                                    </div>
                                </div>

                                <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                                    {/* Barrel / Container metrics when containerCapacity is set */}
                                    {hasCapacity ? (
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-semibold text-gray-500">
                                                    Contenant ({formatQuantityWithUnit(product.containerCapacity!, product.unit)})
                                                </span>
                                                <span className={`font-bold tabular-nums ${isLow ? "text-red-600" : "text-gray-900"}`}>
                                                    {formatQuantityWithUnit(product.stock, product.unit)} ({fillPercent}%)
                                                </span>
                                            </div>
                                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${isLow ? "bg-rose-500" : "bg-emerald-500"
                                                        }`}
                                                    style={{ width: `${fillPercent}%` }}
                                                />
                                            </div>
                                            <div className="flex items-center justify-between text-[11px] text-gray-500">
                                                <span>Consommé : {formatQuantityWithUnit(product.totalConsumed || 0, product.unit)}</span>
                                                <span>Alerte : {formatQuantityWithUnit(product.minStock, product.unit)}</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold text-gray-500">Stock disponible</span>
                                                <span className={`text-base font-bold tabular-nums ${isLow ? "text-red-600" : "text-gray-900"}`}>
                                                    {formatQuantityWithUnit(product.stock, product.unit)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-[11px] text-gray-400">
                                                <span>Unité : {product.unit}</span>
                                                <span>Seuil : {formatQuantityWithUnit(product.minStock, product.unit)}</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            aria-label="Sortie rapide"
                                            title={`Sortie rapide (-${isDecimalUnit(product.unit, product.allowDecimal) ? "0,5" : "1"} ${unitSym})`}
                                            className="rounded-xl h-10 lg:h-9 px-3 hover:bg-gray-50 font-bold"
                                            onClick={() => handleQuickStep(product, -1)}
                                        >
                                            <Minus className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => openAdjustDialog(product, "RESTOCK")}
                                            className="flex-1 rounded-xl h-10 lg:h-9 text-xs font-semibold gap-1.5 hover:bg-gray-50"
                                        >
                                            <Sliders className="h-3.5 w-3.5" /> Mouvement
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            aria-label="Entrée rapide"
                                            title={`Entrée rapide (+${isDecimalUnit(product.unit, product.allowDecimal) ? "0,5" : "1"} ${unitSym})`}
                                            className="rounded-xl h-10 lg:h-9 px-3 hover:bg-gray-50 font-bold"
                                            onClick={() => handleQuickStep(product, 1)}
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create / Edit Modal */}
            <ProductModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSaveProduct}
                product={editingProduct}
            />

            {/* Stock Movement Modal */}
            <Dialog
                isOpen={!!adjustTarget}
                onClose={() => !adjustBusy && setAdjustTarget(null)}
                title="Mouvement / Ajustement de stock"
                description={
                    adjustTarget
                        ? `${adjustTarget.name} (${getConditionLabel(adjustTarget.condition)}) — Stock actuel : ${formatQuantityWithUnit(adjustTarget.stock, adjustTarget.unit)}`
                        : ""
                }
            >
                {adjustTarget && (
                    <form onSubmit={handleConfirmAdjustment} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Type d&apos;opération</label>
                            <div className="grid grid-cols-2 gap-2">
                                {(
                                    [
                                        { id: "RESTOCK", label: "Réapprovisionnement (+)" },
                                        { id: "CONSUMPTION", label: "Consommation (-)" },
                                        { id: "ADJUSTMENT", label: "Nouveau stock exact" },
                                        { id: "RETURN", label: "Retour (+)" },
                                    ] as const
                                ).map((op) => (
                                    <button
                                        key={op.id}
                                        type="button"
                                        onClick={() => {
                                            setAdjustType(op.id);
                                            setAdjustError(null);
                                            if (op.id === "ADJUSTMENT") {
                                                setAdjustQtyInput(String(adjustTarget.stock).replace(".", ","));
                                            }
                                        }}
                                        className={cn(
                                            "p-2.5 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-all",
                                            adjustType === op.id
                                                ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
                                                : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-white"
                                        )}
                                    >
                                        {op.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">
                                {adjustType === "ADJUSTMENT"
                                    ? `Stock réel constaté (${adjustTarget.unit})`
                                    : `Quantité (${adjustTarget.unit})`}
                            </label>
                            <Input
                                type="text"
                                inputMode={isDecimalUnit(adjustTarget.unit, adjustTarget.allowDecimal) ? "decimal" : "numeric"}
                                value={adjustQtyInput}
                                onChange={(e) => {
                                    setAdjustQtyInput(e.target.value);
                                    setAdjustError(null);
                                }}
                                placeholder={
                                    isDecimalUnit(adjustTarget.unit, adjustTarget.allowDecimal)
                                        ? "Ex: 3,5 ou 20"
                                        : "Ex: 5"
                                }
                                className="h-11 rounded-xl text-sm font-bold"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Motif / Observation</label>
                            <Input
                                value={adjustReason}
                                onChange={(e) => setAdjustReason(e.target.value)}
                                placeholder="Ex: Livraison fournisseur, appoint baril, inventaire..."
                                className="h-11 rounded-xl text-sm"
                            />
                        </div>

                        {adjustError && (
                            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                                {adjustError}
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={adjustBusy}
                                onClick={() => setAdjustTarget(null)}
                                className="h-10 rounded-xl"
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={adjustBusy}
                                className="h-10 px-6 bg-gray-900 hover:bg-black text-white rounded-xl font-semibold gap-2"
                            >
                                {adjustBusy && <Loader className="h-4 w-4 animate-spin" />}
                                Enregistrer le mouvement
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </Dialog>

            {/* Stock History Modal */}
            <Dialog
                isOpen={historyOpen}
                onClose={() => setHistoryOpen(false)}
                title={historyTitle}
                description="Journal immuable et horodaté des entrées, consommations et ajustements."
                className="max-w-3xl"
            >
                {historyLoading ? (
                    <div className="py-12 flex items-center justify-center text-gray-400 gap-2 text-sm">
                        <Loader className="h-4 w-4 animate-spin" /> Chargement de l&apos;historique...
                    </div>
                ) : movements.length === 0 ? (
                    <div className="py-12 text-center text-sm text-gray-400">
                        Aucun mouvement enregistré pour le moment.
                    </div>
                ) : (
                    <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
                        {movements.map((m) => {
                            const isPositive = m.quantity > 0;
                            return (
                                <div key={m.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-800 font-bold text-[10px] uppercase">
                                                {getMovementTypeLabel(m.type)}
                                            </span>
                                            {m.productName && (
                                                <span className="font-bold text-gray-900">
                                                    {m.productName} ({getConditionLabel(m.productCondition)})
                                                </span>
                                            )}
                                            {m.interventionCustomId && (
                                                <span className="font-mono text-[11px] text-primary font-semibold">
                                                    {m.interventionCustomId}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-gray-500">
                                            {m.reason || "—"} • Par {m.userName || "Système"}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                        <div className="text-right">
                                            <div className={`font-bold tabular-nums ${isPositive ? "text-emerald-600" : "text-rose-600"}`}>
                                                {isPositive ? "+" : ""}
                                                {formatQuantityWithUnit(m.quantity, m.unit)}
                                            </div>
                                            <div className="text-[11px] text-gray-400 tabular-nums">
                                                {formatQuantityWithUnit(m.stockBefore, m.unit)} → {formatQuantityWithUnit(m.stockAfter, m.unit)}
                                            </div>
                                        </div>
                                        <div className="text-[11px] text-gray-400 whitespace-nowrap tabular-nums">
                                            {new Date(m.createdAt).toLocaleString("fr-FR", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Dialog>

            <DeleteConfirmDialog
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Supprimer le produit"
                description={
                    deleteTarget
                        ? `Supprimer le produit "${deleteTarget.name}" du stock ?`
                        : ""
                }
            />

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Action impossible"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
