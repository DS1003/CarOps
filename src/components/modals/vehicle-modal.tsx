"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { Car, Plus, CloseCircle, User } from "reicon-react";
import { getClients } from "@/app/actions/clients";

interface VehicleModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (formData: FormData) => void;
    vehicle?: any | null;
    defaultOwnerId?: string;
}

export function VehicleModal({ isOpen, onClose, onSave, vehicle, defaultOwnerId }: VehicleModalProps) {
    const [formData, setFormData] = useState<any>({
        brand: "",
        model: "",
        plate: "",
        year: new Date().getFullYear(),
        type: "Berline",
        color: "",
        mileage: 0,
        ownerId: defaultOwnerId || "",
    });
    const [clients, setClients] = useState<Array<{ id: string; name: string; phone?: string }>>([]);
    const [image, setImage] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [errors, setErrors] = useState<FieldErrors<"ownerId" | "brand" | "model" | "plate" | "color" | "year" | "mileage">>({});

    useEffect(() => {
        if (isOpen && !vehicle) {
            getClients().then((res) => {
                if (res.success && res.data) {
                    setClients(res.data);
                }
            });
        }
    }, [isOpen, vehicle]);

    useEffect(() => {
        if (vehicle) {
            setFormData(vehicle);
            setPreview(vehicle.imageUrl || null);
        } else {
            setFormData({
                brand: "",
                model: "",
                plate: "",
                year: new Date().getFullYear(),
                type: "Berline",
                color: "",
                mileage: 0,
                ownerId: defaultOwnerId || "",
            });
            setPreview(null);
            setImage(null);
        }
        setErrors({});
    }, [vehicle, isOpen, defaultOwnerId]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImage(file);
            setPreview(URL.createObjectURL(file));
        }
    };

    const validate = (): boolean => {
        const next: FieldErrors<"ownerId" | "brand" | "model" | "plate" | "color" | "year" | "mileage"> = {};
        if (!vehicle && !formData.ownerId) {
            next.ownerId = "Veuillez sélectionner un propriétaire.";
        }
        if (!formData.brand?.trim()) {
            next.brand = "La marque est requise.";
        }
        if (!formData.model?.trim()) {
            next.model = "Le modèle est requis.";
        }
        if (!formData.plate?.trim()) {
            next.plate = "L'immatriculation est requise.";
        } else if (formData.plate.trim().length < 4) {
            next.plate = "Immatriculation trop courte.";
        }
        if (!formData.color?.trim()) {
            next.color = "La couleur est requise.";
        }
        const maxYear = new Date().getFullYear() + 1;
        if (!formData.year || formData.year < 1900 || formData.year > maxYear) {
            next.year = `Année entre 1900 et ${maxYear}.`;
        }
        if (formData.mileage < 0 || Number.isNaN(Number(formData.mileage))) {
            next.mileage = "Le kilométrage ne peut pas être négatif.";
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        const data = new FormData();
        Object.keys(formData).forEach((key) => {
            data.append(key, String(formData[key]));
        });
        if (image) {
            data.append("image", image);
        }
        onSave(data);
        onClose();
    };

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={vehicle ? "Modifier le véhicule" : "Nouveau véhicule"}
            description={vehicle ? "Mise à jour des données techniques." : "Référencez un nouveau véhicule dans l'atelier."}
            className="max-w-xl"
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Photo du véhicule</label>
                    {preview ? (
                        <div className="relative h-40 w-full rounded-xl overflow-hidden border border-gray-200">
                            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                            <button
                                type="button"
                                onClick={() => { setPreview(null); setImage(null); }}
                                className="absolute top-2 right-2 h-8 w-8 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black transition-colors"
                            >
                                <CloseCircle className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <label className="flex flex-col items-center justify-center h-32 w-full border-2 border-dashed border-gray-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group">
                            <Plus className="h-6 w-6 text-gray-400 group-hover:text-primary transition-colors" />
                            <span className="text-xs font-medium text-gray-500 mt-1.5 group-hover:text-primary">
                                Cliquez pour ajouter une photo
                            </span>
                            <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                        </label>
                    )}
                </div>

                {!vehicle && (
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Propriétaire *</label>
                        <div className="relative">
                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <select
                                value={formData.ownerId}
                                onChange={(e) => {
                                    setFormData({ ...formData, ownerId: e.target.value });
                                    if (errors.ownerId) setErrors({ ...errors, ownerId: undefined });
                                }}
                                className={`w-full pl-10 pr-3 h-11 bg-gray-50/70 border border-gray-200 rounded-xl focus:bg-white text-sm font-medium text-gray-900 ${errorInputClass(errors.ownerId)}`}
                            >
                                <option value="">Sélectionner un client...</option>
                                {clients.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} {c.phone ? `(${c.phone})` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <FieldError message={errors.ownerId} />
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Marque *</label>
                        <Input
                            placeholder="Ex: Peugeot"
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.brand)}`}
                            value={formData.brand}
                            onChange={(e) => {
                                setFormData({ ...formData, brand: e.target.value });
                                if (errors.brand) setErrors({ ...errors, brand: undefined });
                            }}
                        />
                        <FieldError message={errors.brand} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Modèle *</label>
                        <div className="relative">
                            <Car className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Ex: 308 GT"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.model)}`}
                                value={formData.model}
                                onChange={(e) => {
                                    setFormData({ ...formData, model: e.target.value });
                                    if (errors.model) setErrors({ ...errors, model: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.model} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Immatriculation *</label>
                        <Input
                            placeholder="AA-123-BB"
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm font-mono uppercase ${errorInputClass(errors.plate)}`}
                            value={formData.plate || ""}
                            onChange={(e) => {
                                setFormData({ ...formData, plate: e.target.value });
                                if (errors.plate) setErrors({ ...errors, plate: undefined });
                            }}
                        />
                        <FieldError message={errors.plate} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Couleur *</label>
                        <Input
                            placeholder="Gris, Noir..."
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.color)}`}
                            value={formData.color || ""}
                            onChange={(e) => {
                                setFormData({ ...formData, color: e.target.value });
                                if (errors.color) setErrors({ ...errors, color: undefined });
                            }}
                        />
                        <FieldError message={errors.color} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Type</label>
                        <select
                            className="w-full h-11 bg-gray-50/70 border border-gray-200 rounded-xl focus:bg-white text-sm font-medium px-3"
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        >
                            <option value="Berline">Berline</option>
                            <option value="SUV">SUV</option>
                            <option value="Utilitaire">Utilitaire</option>
                            <option value="Citadine">Citadine</option>
                            <option value="Coupe">Coupé</option>
                            <option value="Moto">Moto</option>
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Année *</label>
                        <Input
                            type="number"
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.year)}`}
                            value={formData.year}
                            onChange={(e) => {
                                setFormData({ ...formData, year: parseInt(e.target.value) || 0 });
                                if (errors.year) setErrors({ ...errors, year: undefined });
                            }}
                        />
                        <FieldError message={errors.year} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Kilométrage</label>
                        <Input
                            type="number"
                            className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.mileage)}`}
                            value={formData.mileage}
                            onChange={(e) => {
                                setFormData({ ...formData, mileage: parseInt(e.target.value) || 0 });
                                if (errors.mileage) setErrors({ ...errors, mileage: undefined });
                            }}
                        />
                        <FieldError message={errors.mileage} />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {vehicle ? "Enregistrer" : "Confirmer"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
