"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { ArrowLeft, Car, User, Plus, CloseCircle, Loader } from "reicon-react";
import { createVehicle } from "@/app/actions/vehicles";

export function NewVehicleForm({ clients }: { clients: any[] }) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const [errors, setErrors] = useState<FieldErrors<"ownerId" | "brand" | "model" | "plate" | "year" | "color" | "mileage">>({});
    const [formData, setFormData] = useState({
        ownerId: "",
        brand: "",
        model: "",
        plate: "",
        year: String(new Date().getFullYear()),
        type: "Berline",
        color: "",
        mileage: "",
    });
    const [image, setImage] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const key = e.target.name as keyof typeof formData;
        setFormData({ ...formData, [key]: e.target.value });
        if (errors[key as keyof typeof errors]) {
            setErrors({ ...errors, [key]: undefined });
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImage(file);
            setPreview(URL.createObjectURL(file));
        }
    };

    const validate = (): boolean => {
        const next: FieldErrors<"ownerId" | "brand" | "model" | "plate" | "year" | "color" | "mileage"> = {};
        if (!formData.ownerId) next.ownerId = "Veuillez sélectionner un propriétaire.";
        if (!formData.brand.trim()) next.brand = "La marque est requise.";
        if (!formData.model.trim()) next.model = "Le modèle est requis.";
        if (!formData.plate.trim()) next.plate = "L'immatriculation est requise.";
        const y = Number(formData.year);
        const maxYear = new Date().getFullYear() + 1;
        if (!formData.year || Number.isNaN(y) || y < 1900 || y > maxYear) {
            next.year = `Année entre 1900 et ${maxYear}.`;
        }
        if (!formData.color.trim()) next.color = "La couleur est requise.";
        if (formData.mileage === "" || Number(formData.mileage) < 0 || Number.isNaN(Number(formData.mileage))) {
            next.mileage = "Le kilométrage est requis (>= 0).";
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setServerError(null);
        if (!validate()) return;
        setIsLoading(true);

        const data = new FormData();
        Object.keys(formData).forEach((key) => {
            data.append(key, String((formData as any)[key]));
        });
        if (image) {
            data.append("image", image);
        }

        const result = await createVehicle(data);

        if (result.success) {
            router.push("/reception");
        } else {
            setServerError(result.error || "Erreur lors de l'enregistrement.");
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => router.back()}
                    className="h-10 w-10 rounded-xl border-gray-200"
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Nouveau Véhicule</h1>
                    <p className="text-sm text-gray-500">Enregistrer un véhicule dans le parc.</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-8">
                {serverError && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                        {serverError}
                    </div>
                )}
                <form noValidate onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Photo du véhicule</label>
                        {preview ? (
                            <div className="relative h-48 w-full rounded-xl overflow-hidden border border-gray-200">
                                <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => { setPreview(null); setImage(null); }}
                                    className="absolute top-3 right-3 h-8 w-8 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black"
                                >
                                    <CloseCircle className="h-4 w-4" />
                                </button>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center justify-center h-36 w-full border-2 border-dashed border-gray-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group bg-gray-50/40">
                                <Plus className="h-6 w-6 text-gray-400 group-hover:text-primary" />
                                <span className="text-xs font-medium text-gray-500 mt-1.5 group-hover:text-primary">
                                    Cliquez pour ajouter une photo
                                </span>
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                            </label>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Propriétaire *</label>
                        <div className="relative">
                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
                            <select
                                name="ownerId"
                                value={formData.ownerId}
                                onChange={handleChange}
                                className={`w-full pl-10 pr-3 h-11 rounded-xl bg-gray-50/70 border border-gray-200 focus:bg-white text-sm font-semibold ${errorInputClass(errors.ownerId)}`}
                            >
                                <option value="">Sélectionner un client...</option>
                                {clients.map((client) => (
                                    <option key={client.id} value={client.id}>
                                        {client.name} {client.phone ? `(${client.phone})` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <FieldError message={errors.ownerId} />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Marque *</label>
                            <Input
                                name="brand"
                                value={formData.brand}
                                onChange={handleChange}
                                placeholder="ex. Peugeot"
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.brand)}`}
                            />
                            <FieldError message={errors.brand} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Modèle *</label>
                            <div className="relative">
                                <Car className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    name="model"
                                    value={formData.model}
                                    onChange={handleChange}
                                    placeholder="ex. 3008"
                                    className={`pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.model)}`}
                                />
                            </div>
                            <FieldError message={errors.model} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Immatriculation *</label>
                            <Input
                                name="plate"
                                value={formData.plate}
                                onChange={handleChange}
                                placeholder="AA-123-BB"
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white uppercase font-mono ${errorInputClass(errors.plate)}`}
                            />
                            <FieldError message={errors.plate} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Année *</label>
                            <Input
                                name="year"
                                type="number"
                                value={formData.year}
                                onChange={handleChange}
                                placeholder="2023"
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.year)}`}
                            />
                            <FieldError message={errors.year} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Couleur *</label>
                            <Input
                                name="color"
                                value={formData.color}
                                onChange={handleChange}
                                placeholder="ex. Blanc Nacré"
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.color)}`}
                            />
                            <FieldError message={errors.color} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Kilométrage *</label>
                            <Input
                                name="mileage"
                                type="number"
                                value={formData.mileage}
                                onChange={handleChange}
                                placeholder="15000"
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.mileage)}`}
                            />
                            <FieldError message={errors.mileage} />
                        </div>
                    </div>

                    <div className="pt-3 flex justify-end gap-3">
                        <Button type="button" variant="ghost" onClick={() => router.back()} className="h-10 px-4 rounded-xl font-semibold text-gray-600">
                            Annuler
                        </Button>
                        <Button type="submit" disabled={isLoading} className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                            {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Enregistrer Véhicule"}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
