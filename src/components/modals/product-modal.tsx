"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { Product } from "@/types";
import { Box, Banknote, AlertCircle } from "reicon-react";

interface ProductModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: Partial<Product>) => void;
    product?: Product | null;
}

export function ProductModal({ isOpen, onClose, onSave, product }: ProductModalProps) {
    const [formData, setFormData] = useState<Partial<Product>>({
        name: "",
        category: "",
        price: 0,
        stock: 0,
        minStock: 0,
        unit: "Pièce",
    });
    const [errors, setErrors] = useState<FieldErrors<"name" | "category" | "price" | "stock" | "minStock" | "unit">>({});

    useEffect(() => {
        if (product) {
            setFormData(product);
        } else {
            setFormData({
                name: "",
                category: "",
                price: 0,
                stock: 0,
                minStock: 0,
                unit: "Pièce",
            });
        }
        setErrors({});
    }, [product, isOpen]);

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "category" | "price" | "stock" | "minStock" | "unit"> = {};
        if (!formData.name?.trim()) next.name = "La désignation est requise.";
        if (!formData.category?.trim()) next.category = "La catégorie est requise.";
        if ((formData.price ?? 0) < 0) next.price = "Le prix ne peut pas être négatif.";
        if ((formData.stock ?? 0) < 0) next.stock = "Stock invalide.";
        if ((formData.minStock ?? 0) < 0) next.minStock = "Seuil invalide.";
        if (!formData.unit?.trim()) next.unit = "L'unité est requise.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        onSave(formData);
        onClose();
    };

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={product ? "Modifier le produit" : "Ajouter un produit"}
            description={product ? "Mise à jour des informations de stock." : "Référencez une nouvelle pièce dans RV 69."}
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Désignation *</label>
                    <div className="relative">
                        <Box className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Ex: Filtre à Huile Purflux"
                            className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.name)}`}
                            value={formData.name}
                            onChange={(e) => {
                                setFormData({ ...formData, name: e.target.value });
                                if (errors.name) setErrors({ ...errors, name: undefined });
                            }}
                        />
                    </div>
                    <FieldError message={errors.name} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Catégorie *</label>
                        <Input
                            placeholder="Fluides, Moteur..."
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.category)}`}
                            value={formData.category}
                            onChange={(e) => {
                                setFormData({ ...formData, category: e.target.value });
                                if (errors.category) setErrors({ ...errors, category: undefined });
                            }}
                        />
                        <FieldError message={errors.category} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Prix de vente (F CFA) *</label>
                        <div className="relative">
                            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.price)}`}
                                value={formData.price}
                                onChange={(e) => {
                                    setFormData({ ...formData, price: parseFloat(e.target.value) || 0 });
                                    if (errors.price) setErrors({ ...errors, price: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.price} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Stock actuel</label>
                        <Input
                            type="number"
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.stock)}`}
                            value={formData.stock}
                            onChange={(e) => {
                                setFormData({ ...formData, stock: parseInt(e.target.value) || 0 });
                                if (errors.stock) setErrors({ ...errors, stock: undefined });
                            }}
                        />
                        <FieldError message={errors.stock} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Stock d&apos;alerte</label>
                        <div className="relative">
                            <AlertCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="number"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.minStock)}`}
                                value={formData.minStock}
                                onChange={(e) => {
                                    setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 });
                                    if (errors.minStock) setErrors({ ...errors, minStock: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.minStock} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Unité *</label>
                        <Input
                            placeholder="Pièce, Litre..."
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.unit)}`}
                            value={formData.unit}
                            onChange={(e) => {
                                setFormData({ ...formData, unit: e.target.value });
                                if (errors.unit) setErrors({ ...errors, unit: undefined });
                            }}
                        />
                        <FieldError message={errors.unit} />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {product ? "Mettre à jour" : "Ajouter au stock"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
