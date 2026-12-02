"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { Product } from "@/types";
import {
    UNIT_DEFINITIONS,
    isDecimalUnit,
    parseDecimalInput,
    ProductConditionValue,
} from "@/lib/inventory";
import { Box, Banknote, AlertCircle } from "reicon-react";

interface ProductModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: Partial<Product> & { stockReason?: string }) => void;
    product?: Product | null;
}

const CATEGORIES = ["Fluides", "Filtres", "Freinage", "Pneumatiques", "Éclairage", "Pièces Moteur", "Carrosserie", "Autre"];

export function ProductModal({ isOpen, onClose, onSave, product }: ProductModalProps) {
    const [reference, setReference] = useState("");
    const [name, setName] = useState("");
    const [category, setCategory] = useState("Fluides");
    const [description, setDescription] = useState("");
    const [condition, setCondition] = useState<ProductConditionValue>("NEUF");
    const [unit, setUnit] = useState("Unité");
    const [containerCapacityInput, setContainerCapacityInput] = useState("");
    const [purchasePriceInput, setPurchasePriceInput] = useState("0");
    const [priceInput, setPriceInput] = useState("0");
    const [stockInput, setStockInput] = useState("0");
    const [minStockInput, setMinStockInput] = useState("5");

    const [errors, setErrors] = useState<
        FieldErrors<"name" | "category" | "price" | "purchasePrice" | "stock" | "minStock" | "unit" | "containerCapacity">
    >({});

    useEffect(() => {
        if (product) {
            setReference(product.reference || "");
            setName(product.name || "");
            setCategory(product.category || "Fluides");
            setDescription(product.description || "");
            setCondition(product.condition === "OCCASION" ? "OCCASION" : "NEUF");
            setUnit(product.unit || "Unité");
            setContainerCapacityInput(
                product.containerCapacity != null ? String(product.containerCapacity).replace(".", ",") : ""
            );
            setPurchasePriceInput(String(product.purchasePrice ?? 0).replace(".", ","));
            setPriceInput(String(product.price ?? 0).replace(".", ","));
            setStockInput(String(product.stock ?? 0).replace(".", ","));
            setMinStockInput(String(product.minStock ?? 5).replace(".", ","));
        } else {
            setReference("");
            setName("");
            setCategory("Fluides");
            setDescription("");
            setCondition("NEUF");
            setUnit("Unité");
            setContainerCapacityInput("");
            setPurchasePriceInput("0");
            setPriceInput("0");
            setStockInput("0");
            setMinStockInput("5");
        }
        setErrors({});
    }, [product, isOpen]);

    const allowDecimal = isDecimalUnit(unit);

    const validate = (): boolean => {
        const next: typeof errors = {};
        if (!name.trim()) next.name = "La désignation est requise.";
        if (!category.trim()) next.category = "La catégorie est requise.";
        if (!unit.trim()) next.unit = "L'unité est requise.";

        const pPrice = parseDecimalInput(purchasePriceInput || "0");
        if (!Number.isFinite(pPrice) || pPrice < 0) next.purchasePrice = "Prix d'achat invalide.";

        const sPrice = parseDecimalInput(priceInput);
        if (!Number.isFinite(sPrice) || sPrice < 0) next.price = "Prix de vente invalide.";

        const stockVal = parseDecimalInput(stockInput);
        if (!Number.isFinite(stockVal) || stockVal < 0) {
            next.stock = "Stock invalide.";
        } else if (!allowDecimal && Math.abs(stockVal - Math.round(stockVal)) > 1e-6) {
            next.stock = `L'unité "${unit}" exige un nombre entier.`;
        }

        const minVal = parseDecimalInput(minStockInput);
        if (!Number.isFinite(minVal) || minVal < 0) next.minStock = "Seuil invalide.";

        if (containerCapacityInput.trim()) {
            const cap = parseDecimalInput(containerCapacityInput);
            if (!Number.isFinite(cap) || cap <= 0) {
                next.containerCapacity = "La capacité du contenant doit être > 0.";
            }
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        const capVal = containerCapacityInput.trim() ? parseDecimalInput(containerCapacityInput) : null;

        onSave({
            reference: reference.trim() || null,
            name: name.trim(),
            category: category.trim(),
            description: description.trim() || null,
            condition,
            unit: unit.trim(),
            allowDecimal,
            containerCapacity: capVal,
            purchasePrice: parseDecimalInput(purchasePriceInput || "0"),
            price: parseDecimalInput(priceInput),
            stock: parseDecimalInput(stockInput),
            minStock: parseDecimalInput(minStockInput),
        });
        onClose();
    };

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={product ? "Modifier le produit" : "Nouveau produit / consommable"}
            description={
                product
                    ? "Mise à jour de la fiche catalogue, unité et condition."
                    : "Référencez une pièce (neuve/occasion) ou un consommable (ex: baril 200 L)."
            }
            className="max-w-2xl"
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Référence / SKU</label>
                        <Input
                            placeholder="Ex: HUILE-5W30-200L"
                            className="h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm font-mono"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                        />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Désignation *</label>
                        <div className="relative">
                            <Box className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Ex: Huile moteur 5W30 ou Alternateur Clio"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.name)}`}
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    if (errors.name) setErrors({ ...errors, name: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.name} />
                    </div>
                </div>

                {/* Condition + Catégorie + Unité */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">État / Condition *</label>
                        <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-xl h-11">
                            {(
                                [
                                    { value: "NEUF", label: "Neuf" },
                                    { value: "OCCASION", label: "Occasion" },
                                ] as const
                            ).map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setCondition(opt.value)}
                                    className={`rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        condition === opt.value
                                            ? opt.value === "NEUF"
                                                ? "bg-emerald-600 text-white shadow-xs"
                                                : "bg-amber-600 text-white shadow-xs"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Catégorie *</label>
                        <select
                            className={`w-full h-11 rounded-xl border border-gray-200 bg-gray-50/70 px-3 text-sm font-medium focus:bg-white ${errorInputClass(errors.category)}`}
                            value={CATEGORIES.includes(category) ? category : "Autre"}
                            onChange={(e) => {
                                setCategory(e.target.value);
                                if (errors.category) setErrors({ ...errors, category: undefined });
                            }}
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        <FieldError message={errors.category} />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Unité de mesure *</label>
                        <select
                            className={`w-full h-11 rounded-xl border border-gray-200 bg-gray-50/70 px-3 text-sm font-medium focus:bg-white ${errorInputClass(errors.unit)}`}
                            value={unit}
                            onChange={(e) => {
                                setUnit(e.target.value);
                                if (errors.unit) setErrors({ ...errors, unit: undefined });
                            }}
                        >
                            {UNIT_DEFINITIONS.map((u) => (
                                <option key={u.value} value={u.value}>
                                    {u.label}
                                </option>
                            ))}
                        </select>
                        <FieldError message={errors.unit} />
                    </div>
                </div>

                {/* Prix d'achat + Prix de vente + Capacité contenant */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Prix d&apos;achat (F CFA)</label>
                        <div className="relative">
                            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="0"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.purchasePrice)}`}
                                value={purchasePriceInput}
                                onChange={(e) => {
                                    setPurchasePriceInput(e.target.value);
                                    if (errors.purchasePrice) setErrors({ ...errors, purchasePrice: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.purchasePrice} />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Prix de vente (F CFA) *</label>
                        <div className="relative">
                            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="0"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.price)}`}
                                value={priceInput}
                                onChange={(e) => {
                                    setPriceInput(e.target.value);
                                    if (errors.price) setErrors({ ...errors, price: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.price} />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">
                            Capacité contenant (ex: 200)
                        </label>
                        <Input
                            type="text"
                            inputMode="decimal"
                            placeholder={allowDecimal ? "Ex: 200 (baril L)" : "Optionnel"}
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.containerCapacity)}`}
                            value={containerCapacityInput}
                            onChange={(e) => {
                                setContainerCapacityInput(e.target.value);
                                if (errors.containerCapacity) setErrors({ ...errors, containerCapacity: undefined });
                            }}
                        />
                        <FieldError message={errors.containerCapacity} />
                    </div>
                </div>

                {/* Stock disponible + Seuil alerte */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">
                            {product ? "Stock disponible" : "Quantité initiale en stock"} ({unit}) *
                        </label>
                        <Input
                            type="text"
                            inputMode={allowDecimal ? "decimal" : "numeric"}
                            placeholder={allowDecimal ? "Ex: 200 ou 189,5" : "Ex: 10"}
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.stock)}`}
                            value={stockInput}
                            onChange={(e) => {
                                setStockInput(e.target.value);
                                if (errors.stock) setErrors({ ...errors, stock: undefined });
                            }}
                        />
                        <FieldError message={errors.stock} />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Seuil d&apos;alerte ({unit})</label>
                        <div className="relative">
                            <AlertCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                inputMode={allowDecimal ? "decimal" : "numeric"}
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.minStock)}`}
                                value={minStockInput}
                                onChange={(e) => {
                                    setMinStockInput(e.target.value);
                                    if (errors.minStock) setErrors({ ...errors, minStock: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.minStock} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Description / Notes (facultatif)</label>
                    <Input
                        placeholder="Précisions techniques, compatibilité véhicule, emplacement..."
                        className="h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {product ? "Mettre à jour" : "Enregistrer le produit"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
