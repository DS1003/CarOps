"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, isValidPhone, errorInputClass } from "@/lib/form-validation";
import { Client } from "@/types";
import { User, Envelope, Phone } from "reicon-react";

interface ClientModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (client: Partial<Client>) => void;
    client?: Client | null;
}

export function ClientModal({ isOpen, onClose, onSave, client }: ClientModalProps) {
    const [formData, setFormData] = useState<Partial<Client>>({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
    });
    const [errors, setErrors] = useState<FieldErrors<"name" | "email" | "phone">>({});

    useEffect(() => {
        if (client) {
            setFormData(client);
        } else {
            setFormData({ name: "", email: "", phone: "", address: "", city: "" });
        }
        setErrors({});
    }, [client, isOpen]);

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "email" | "phone"> = {};
        if (!formData.name?.trim()) {
            next.name = "Le nom complet est requis.";
        } else if (formData.name.trim().length < 2) {
            next.name = "Le nom doit contenir au moins 2 caractères.";
        }
        if (formData.email?.trim() && !isValidEmail(formData.email)) {
            next.email = "Veuillez saisir une adresse email valide.";
        }
        if (!formData.phone?.trim()) {
            next.phone = "Le numéro de téléphone est requis.";
        } else if (!isValidPhone(formData.phone)) {
            next.phone = "Numéro de téléphone invalide (8 à 15 chiffres).";
        }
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
            title={client ? "Modifier le client" : "Nouveau client"}
            description={client ? "Mise à jour du dossier client." : "Enregistrement d'un nouveau client dans RV 69."}
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                    <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Ex: Jean Dupont"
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
                        <label className="text-xs font-semibold text-gray-600">Email</label>
                        <div className="relative">
                            <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="email"
                                placeholder="client@exemple.fr"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.email)}`}
                                value={formData.email || ""}
                                onChange={(e) => {
                                    setFormData({ ...formData, email: e.target.value });
                                    if (errors.email) setErrors({ ...errors, email: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.email} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Téléphone *</label>
                        <div className="relative">
                            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="06 12 34 56 78"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.phone)}`}
                                value={formData.phone || ""}
                                onChange={(e) => {
                                    setFormData({ ...formData, phone: e.target.value });
                                    if (errors.phone) setErrors({ ...errors, phone: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.phone} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Adresse</label>
                        <Input
                            placeholder="Rue, Appt..."
                            className="h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm"
                            value={formData.address || ""}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Ville</label>
                        <Input
                            placeholder="Lyon, Paris..."
                            className="h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm"
                            value={formData.city || ""}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {client ? "Enregistrer" : "Confirmer"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
