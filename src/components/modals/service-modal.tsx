"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { Service } from "@/types";
import { Settings2, Clock, Banknote } from "reicon-react";

interface ServiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (service: Partial<Service>) => void;
    service?: Service | null;
}

export function ServiceModal({ isOpen, onClose, onSave, service }: ServiceModalProps) {
    const [formData, setFormData] = useState<Partial<Service>>({
        name: "",
        category: "",
        price: 0,
        duration: "1h00",
    });
    const [errors, setErrors] = useState<FieldErrors<"name" | "category" | "price" | "duration">>({});

    useEffect(() => {
        if (service) {
            setFormData(service);
        } else {
            setFormData({ name: "", category: "", price: 0, duration: "1h00" });
        }
        setErrors({});
    }, [service, isOpen]);

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "category" | "price" | "duration"> = {};
        if (!formData.name?.trim()) next.name = "Le libellé du service est requis.";
        if (!formData.category?.trim()) next.category = "La catégorie est requise.";
        if ((formData.price ?? 0) < 0) next.price = "Le tarif ne peut pas être négatif.";
        if (!formData.duration?.trim()) next.duration = "La durée est requise.";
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
            title={service ? "Modifier la prestation" : "Nouvelle prestation"}
            description={service ? "Mise à jour du catalogue de services." : "Configurez une nouvelle offre forfaitaire."}
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Libellé du service *</label>
                    <div className="relative">
                        <Settings2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Ex: Vidange Complète"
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

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Catégorie *</label>
                    <Input
                        placeholder="Entretien, Freinage..."
                        className={`h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.category)}`}
                        value={formData.category}
                        onChange={(e) => {
                            setFormData({ ...formData, category: e.target.value });
                            if (errors.category) setErrors({ ...errors, category: undefined });
                        }}
                    />
                    <FieldError message={errors.category} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Forfait (F CFA)</label>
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
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Temps de MO *</label>
                        <div className="relative">
                            <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="ex: 1h30"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.duration)}`}
                                value={formData.duration}
                                onChange={(e) => {
                                    setFormData({ ...formData, duration: e.target.value });
                                    if (errors.duration) setErrors({ ...errors, duration: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.duration} />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {service ? "Enregistrer" : "Confirmer"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
