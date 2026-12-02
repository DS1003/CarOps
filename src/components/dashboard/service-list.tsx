"use client";

import { useState } from "react";
import {
    Search,
    Plus,
    Trash,
    Edit,
    Clock,
    Settings2,
    Banknote,
    Loader,
    CloseCircle,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { createService, updateService, deleteService } from "@/app/actions/services";
import { useRouter } from "next/navigation";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";

const CATEGORIES = ["Entretien", "Mécanique", "Carrosserie", "Pneumatiques", "Diagnostic", "Lavage"];

export function ServiceList({ initialServices }: { initialServices: any[] }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [formState, setFormState] = useState({
        name: "",
        category: "Entretien",
        price: 0,
        duration: "1h00",
    });
    const [errors, setErrors] = useState<FieldErrors<"name" | "price" | "duration">>({});

    const filteredServices = initialServices.filter((s) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
        const matchesCat = categoryFilter === "ALL" || s.category === categoryFilter;
        return matchesSearch && matchesCat;
    });

    const openCreate = () => {
        setEditingId(null);
        setFormState({ name: "", category: "Entretien", price: 0, duration: "1h00" });
        setErrors({});
        setIsFormOpen(true);
    };

    const openEdit = (service: any) => {
        setEditingId(service.id);
        setFormState({
            name: service.name,
            category: service.category,
            price: service.price,
            duration: service.duration,
        });
        setErrors({});
        setIsFormOpen(true);
    };

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "price" | "duration"> = {};
        if (!formState.name.trim()) next.name = "Le nom du service est requis.";
        if (formState.price < 0 || Number.isNaN(formState.price)) next.price = "Prix invalide.";
        if (!formState.duration.trim()) next.duration = "La durée est requise.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setIsLoading(true);
        const result = editingId
            ? await updateService(editingId, formState)
            : await createService(formState);

        if (result.success) {
            setIsFormOpen(false);
            setEditingId(null);
            router.refresh();
        } else {
            setErrorMessage(result.error || "Erreur lors de l'enregistrement du service.");
        }
        setIsLoading(false);
    };

        const handleDelete = (id: string, name: string) => {
            setDeleteTarget({ id, name });
        };

        const confirmDelete = async () => {
            if (!deleteTarget) return;
            const target = deleteTarget;
            setDeleteTarget(null);
            const res = await deleteService(target.id);
            if (!res.success) {
                setErrorMessage(res.error || "Erreur lors de la suppression du service.");
            } else {
                router.refresh();
            }
        };

        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                            Catalogue des Services
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Gérez les prestations proposées par votre garage ({filteredServices.length}).
                        </p>
                    </div>
                    <Button
                        onClick={openCreate}
                        className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" /> Nouveau Service
                    </Button>
                </div>

                {/* Form (Create or Edit) */}
                {isFormOpen && (
                    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-gray-900">
                                {editingId ? "Modifier le service" : "Ajouter un service"}
                            </h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="text-gray-400 hover:text-gray-700"
                            >
                                <CloseCircle className="h-5 w-5" />
                            </button>
                        </div>
                        <form noValidate onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
                            <div className="lg:col-span-2 space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Nom du service *</label>
                                <Input
                                    placeholder="ex. Vidange Huile Synthétique"
                                    className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.name)}`}
                                    value={formState.name}
                                    onChange={(e) => {
                                        setFormState({ ...formState, name: e.target.value });
                                        if (errors.name) setErrors({ ...errors, name: undefined });
                                    }}
                                />
                                <FieldError message={errors.name} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Catégorie</label>
                                <select
                                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900"
                                    value={formState.category}
                                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                                >
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Prix (F CFA)</label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.price)}`}
                                    value={formState.price}
                                    onChange={(e) => {
                                        setFormState({ ...formState, price: Number(e.target.value) });
                                        if (errors.price) setErrors({ ...errors, price: undefined });
                                    }}
                                />
                                <FieldError message={errors.price} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Durée estimée *</label>
                                <Input
                                    placeholder="ex. 1h30"
                                    className={`h-11 rounded-xl border-gray-200 ${errorInputClass(errors.duration)}`}
                                    value={formState.duration}
                                    onChange={(e) => {
                                        setFormState({ ...formState, duration: e.target.value });
                                        if (errors.duration) setErrors({ ...errors, duration: undefined });
                                    }}
                                />
                                <FieldError message={errors.duration} />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-2 pt-2">
                                <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)} className="h-10 rounded-xl">
                                    Annuler
                                </Button>
                                <Button type="submit" disabled={isLoading} className="h-10 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold">
                                    {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : editingId ? "Mettre à jour" : "Ajouter"}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Search & Category Pills */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Rechercher un service..."
                            className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                        {["ALL", ...CATEGORIES].map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setCategoryFilter(cat)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${categoryFilter === cat
                                    ? "bg-gray-900 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    }`}
                            >
                                {cat === "ALL" ? "Tous" : cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Grid */}
                {filteredServices.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <Settings2 className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-900">Aucun service trouvé</p>
                        <p className="text-xs text-gray-500 mt-1">Ajoutez une prestation ou modifiez vos filtres.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        {filteredServices.map((service) => (
                            <div
                                key={service.id}
                                className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] hover:border-gray-300 transition-all flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                            <Settings2 className="h-5 w-5" />
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Modifier le service"
                                                onClick={() => openEdit(service)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Supprimer le service"
                                                onClick={() => handleDelete(service.id, service.name)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                            >
                                                <Trash className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <h3 className="text-base font-bold text-gray-900">{service.name}</h3>
                                    <span className="inline-block text-[11px] font-semibold text-primary bg-primary/5 px-2.5 py-0.5 rounded-md mt-1.5">
                                        {service.category}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-gray-100">
                                    <div className="p-3 rounded-xl bg-gray-50 flex flex-col gap-0.5">
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                                            <Banknote className="h-3.5 w-3.5 text-gray-400" /> Tarif
                                        </span>
                                        <span className="text-base font-bold text-gray-900">{service.price.toLocaleString("fr-FR")} F CFA</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-gray-50 flex flex-col gap-0.5">
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                                            <Clock className="h-3.5 w-3.5 text-gray-400" /> Durée
                                        </span>
                                        <span className="text-base font-bold text-gray-900">{service.duration}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <DeleteConfirmDialog
                    isOpen={!!deleteTarget}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={confirmDelete}
                    title="Supprimer le service"
                    description={
                        deleteTarget ? `Supprimer le service "${deleteTarget.name}" ?` : ""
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
