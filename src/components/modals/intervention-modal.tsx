"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import { Intervention } from "@/types";
import {
    Settings2,
    Calendar,
    Banknote,
    FileText,
    CheckCircle,
    Clock,
    AlertCircle,
} from "reicon-react";

interface InterventionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (intervention: Partial<Intervention>) => void;
    intervention?: Intervention | null;
}

export function InterventionModal({ isOpen, onClose, onSave, intervention }: InterventionModalProps) {
    const [formData, setFormData] = useState<Partial<Intervention>>({
        type: "",
        status: "En attente",
        dateIn: new Date().toISOString().split("T")[0],
        symptoms: "",
        cost: 0,
    });
    const [errors, setErrors] = useState<FieldErrors<"type" | "dateIn" | "symptoms" | "cost">>({});

    useEffect(() => {
        if (intervention) {
            setFormData({
                ...intervention,
                dateIn: new Date(intervention.dateIn).toISOString().split("T")[0],
            });
        } else {
            setFormData({
                type: "",
                status: "En attente",
                dateIn: new Date().toISOString().split("T")[0],
                symptoms: "",
                cost: 0,
            });
        }
        setErrors({});
    }, [intervention, isOpen]);

    const validate = (): boolean => {
        const next: FieldErrors<"type" | "dateIn" | "symptoms" | "cost"> = {};
        if (!formData.type?.trim()) next.type = "La prestation principale est requise.";
        if (!formData.dateIn) next.dateIn = "La date d'entrée est requise.";
        if (!formData.symptoms?.trim()) next.symptoms = "Veuillez décrire les symptômes ou la demande.";
        if ((formData.cost ?? 0) < 0) next.cost = "Le montant ne peut pas être négatif.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        onSave(formData);
        onClose();
    };

    const statuses = [
        { label: "En attente", icon: AlertCircle, active: "bg-amber-500 text-white border-amber-500" },
        { label: "En cours", icon: Clock, active: "bg-blue-600 text-white border-blue-600" },
        { label: "Terminé", icon: CheckCircle, active: "bg-emerald-600 text-white border-emerald-600" },
        { label: "Facturée", icon: FileText, active: "bg-purple-600 text-white border-purple-600" },
    ];

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={intervention ? "Dossier Intervention" : "Ouverture de Dossier"}
            description={intervention ? "Suivi technique de l'intervention." : "Création d'un nouvel ordre de réparation."}
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Prestation principale *</label>
                        <div className="relative">
                            <Settings2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Révision, Freins..."
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.type)}`}
                                value={formData.type}
                                onChange={(e) => {
                                    setFormData({ ...formData, type: e.target.value });
                                    if (errors.type) setErrors({ ...errors, type: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.type} />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Date d&apos;entrée *</label>
                        <div className="relative">
                            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="date"
                                className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.dateIn)}`}
                                value={formData.dateIn}
                                onChange={(e) => {
                                    setFormData({ ...formData, dateIn: e.target.value });
                                    if (errors.dateIn) setErrors({ ...errors, dateIn: undefined });
                                }}
                            />
                        </div>
                        <FieldError message={errors.dateIn} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Observations / Symptômes *</label>
                    <textarea
                        placeholder="Détaillez la demande du client..."
                        className={`w-full p-3.5 min-h-[90px] bg-gray-50/70 border border-gray-200 rounded-xl focus:bg-white outline-none transition-all text-sm resize-none ${errorInputClass(errors.symptoms)}`}
                        value={formData.symptoms}
                        onChange={(e) => {
                            setFormData({ ...formData, symptoms: e.target.value });
                            if (errors.symptoms) setErrors({ ...errors, symptoms: undefined });
                        }}
                    />
                    <FieldError message={errors.symptoms} />
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-600">Statut du dossier</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {statuses.map((s) => (
                            <button
                                key={s.label}
                                type="button"
                                onClick={() => setFormData({ ...formData, status: s.label as any })}
                                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all gap-1.5 ${
                                    formData.status === s.label
                                        ? s.active
                                        : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                                }`}
                            >
                                <s.icon className="h-4 w-4" />
                                <span className="text-[11px] font-semibold">{s.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Montant estimé (F CFA)</label>
                    <div className="relative">
                        <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white text-sm ${errorInputClass(errors.cost)}`}
                            value={formData.cost}
                            onChange={(e) => {
                                setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 });
                                if (errors.cost) setErrors({ ...errors, cost: undefined });
                            }}
                        />
                    </div>
                    <FieldError message={errors.cost} />
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {intervention ? "Sauvegarder" : "Ouvrir le dossier"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
