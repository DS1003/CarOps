"use client";

import { useState } from "react";
import {
    Plus,
    Box,
    AlertTriangle,
    Search,
    Edit,
    Trash,
    Loader,
    CloseCircle,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { createProduct, updateProduct, deleteProduct } from "@/app/actions/products";
import { useRouter } from "next/navigation";

const CATEGORIES = ["Fluides", "Filtres", "Freinage", "Pneumatiques", "Éclairage", "Pièces Moteur", "Autre"];

export function ProductList({ initialProducts }: { initialProducts: any[] }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [lowStockOnly, setLowStockOnly] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const [formState, setFormState] = useState({
        name: "",
        category: "Fluides",
        price: 0,
        stock: 0,
        minStock: 5,
        unit: "Pièce",
    });
    const [errors, setErrors] = useState<FieldErrors<"name" | "price" | "stock" | "minStock">>({});

    const lowStockCount = initialProducts.filter((p) => p.stock <= p.minStock).length;

    const filteredProducts = initialProducts.filter((p) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
        const matchesCat = categoryFilter === "ALL" || p.category === categoryFilter;
        const matchesLow = !lowStockOnly || p.stock <= p.minStock;
        return matchesSearch && matchesCat && matchesLow;
    });

    const openCreate = () => {
        setEditingId(null);
        setFormState({ name: "", category: "Fluides", price: 0, stock: 0, minStock: 5, unit: "Pièce" });
        setErrors({});
        setIsFormOpen(true);
    };

    const openEdit = (product: any) => {
        setEditingId(product.id);
        setFormState({
            name: product.name,
            category: product.category,
            price: product.price,
            stock: product.stock,
            minStock: product.minStock,
            unit: product.unit,
        });
        setErrors({});
        setIsFormOpen(true);
    };

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "price" | "stock" | "minStock"> = {};
        if (!formState.name.trim()) next.name = "La désignation est requise.";
        if (formState.price < 0 || Number.isNaN(formState.price)) next.price = "Prix invalide.";
        if (formState.stock < 0 || Number.isNaN(formState.stock)) next.stock = "Stock invalide.";
        if (formState.minStock < 0 || Number.isNaN(formState.minStock)) next.minStock = "Seuil invalide.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setIsLoading(true);
        const result = editingId
            ? await updateProduct(editingId, formState)
            : await createProduct(formState);

        if (result.success) {
            setIsFormOpen(false);
            setEditingId(null);
            router.refresh();
        } else {
            alert(result.error);
        }
        setIsLoading(false);
    };

    const handleUpdateStock = async (id: string, currentStock: number, delta: number) => {
        const newStock = Math.max(0, currentStock + delta);
        await updateProduct(id, { stock: newStock });
        router.refresh();
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Supprimer le produit "${name}" du stock ?`)) return;
        const res = await deleteProduct(id);
        if (!res.success) {
            alert(res.error);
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
                        Gestion du Stock
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {initialProducts.length} référence(s) •{" "}
                        <span className={lowStockCount > 0 ? "text-amber-600 font-semibold" : ""}>
                            {lowStockCount} en alerte de stock bas
                        </span>
                    </p>
                </div>
                <Button
                    onClick={openCreate}
                    className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4" /> Nouveau Produit
                </Button>
            </div>

            {/* Form */}
            {isFormOpen && (
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-gray-900">
                            {editingId ? "Modifier le produit" : "Ajouter un produit"}
                        </h2>
                        <button onClick={() => setIsFormOpen(false)} className="text-gray-400 hover:text-gray-700">
                            <CloseCircle className="h-5 w-5" />
                        </button>
                    </div>
                    <form noValidate onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-start">
                        <div className="lg:col-span-2 space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Désignation *</label>
                            <Input
                                value={formState.name}
                                onChange={(e) => {
                                    setFormState({ ...formState, name: e.target.value });
                                    if (errors.name) setErrors({ ...errors, name: undefined });
                                }}
                                placeholder="Ex: Huile 5W30 Castrol"
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.name)}`}
                            />
                            <FieldError message={errors.name} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Catégorie</label>
                            <select
                                className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm font-medium"
                                value={formState.category}
                                onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Prix (F CFA)</label>
                            <Input
                                type="number"
                                step="0.01"
                                value={formState.price}
                                onChange={(e) => {
                                    setFormState({ ...formState, price: parseFloat(e.target.value) || 0 });
                                    if (errors.price) setErrors({ ...errors, price: undefined });
                                }}
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.price)}`}
                            />
                            <FieldError message={errors.price} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Stock</label>
                            <Input
                                type="number"
                                value={formState.stock}
                                onChange={(e) => {
                                    setFormState({ ...formState, stock: parseInt(e.target.value) || 0 });
                                    if (errors.stock) setErrors({ ...errors, stock: undefined });
                                }}
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.stock)}`}
                            />
                            <FieldError message={errors.stock} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Seuil alerte</label>
                            <Input
                                type="number"
                                value={formState.minStock}
                                onChange={(e) => {
                                    setFormState({ ...formState, minStock: parseInt(e.target.value) || 0 });
                                    if (errors.minStock) setErrors({ ...errors, minStock: undefined });
                                }}
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.minStock)}`}
                            />
                            <FieldError message={errors.minStock} />
                        </div>
                        <div className="sm:col-span-2 lg:col-span-6 flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)} className="h-10 rounded-xl">
                                Annuler
                            </Button>
                            <Button type="submit" disabled={isLoading} className="h-10 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold">
                                {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : editingId ? "Mettre à jour" : "Enregistrer"}
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Search & Filters */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Rechercher par nom ou catégorie..."
                            className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={() => setLowStockOnly(!lowStockOnly)}
                        className={`inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl text-xs font-semibold border transition-colors ${
                            lowStockOnly
                                ? "bg-amber-50 border-amber-200 text-amber-700"
                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                    >
                        <AlertTriangle className="h-4 w-4" />
                        Stock bas ({lowStockCount})
                    </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {["ALL", ...CATEGORIES].map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setCategoryFilter(cat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                                categoryFilter === cat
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
                        return (
                            <div
                                key={product.id}
                                className="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 hover:border-gray-300 transition-all flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="h-10 w-10 bg-gray-100 text-gray-700 rounded-xl flex items-center justify-center">
                                            <Box className="h-5 w-5" />
                                        </div>
                                        <div className="flex items-center gap-1">
                                            {isLow && (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 border border-red-100 text-[10px] font-bold uppercase mr-1">
                                                    <AlertTriangle className="h-3 w-3" /> Bas
                                                </span>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Modifier le produit"
                                                onClick={() => openEdit(product)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                                            >
                                                <Edit className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Supprimer le produit"
                                                onClick={() => handleDelete(product.id, product.name)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                            >
                                                <Trash className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    <h3 className="font-bold text-gray-900 text-base leading-snug">{product.name}</h3>
                                    <p className="text-xs font-medium text-gray-500 mt-0.5">{product.category}</p>

                                    <div className="mt-4 flex items-baseline gap-1">
                                        <span className="text-xl font-bold text-gray-900">
                                            {product.price.toLocaleString("fr-FR")} F CFA
                                        </span>
                                        <span className="text-xs font-medium text-gray-400">/ {product.unit}</span>
                                    </div>
                                </div>

                                <div className="mt-5 pt-4 border-t border-gray-100">
                                    <div className="flex items-center justify-between mb-2.5">
                                        <span className="text-xs font-semibold text-gray-500">En stock</span>
                                        <span className={`text-base font-bold ${isLow ? "text-red-600" : "text-gray-900"}`}>
                                            {product.stock}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            aria-label="Diminuer le stock"
                                            className="flex-1 rounded-xl h-11 lg:h-9 hover:bg-gray-50 font-bold"
                                            onClick={() => handleUpdateStock(product.id, product.stock, -1)}
                                        >
                                            -
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            aria-label="Augmenter le stock"
                                            className="flex-1 rounded-xl h-11 lg:h-9 hover:bg-gray-50 font-bold"
                                            onClick={() => handleUpdateStock(product.id, product.stock, 1)}
                                        >
                                            +
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
