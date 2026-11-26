"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, validatePasswordStrength, errorInputClass } from "@/lib/form-validation";
import { AppUser } from "@/types";
import { User, Envelope, ShieldCheck, Eye, EyeOff, Key } from "reicon-react";

interface UserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (user: Partial<AppUser> & { password?: string }) => void;
    user?: AppUser | null;
}

export function UserModal({ isOpen, onClose, onSave, user }: UserModalProps) {
    const [formData, setFormData] = useState<Partial<AppUser> & { password?: string }>({
        name: "",
        email: "",
        role: "ATELIER",
        active: true,
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<FieldErrors<"name" | "email" | "password">>({});

    useEffect(() => {
        if (user) {
            setFormData({ ...user, password: "" });
        } else {
            setFormData({
                name: "",
                email: "",
                role: "ATELIER",
                active: true,
                password: "",
            });
        }
        setErrors({});
        setShowPassword(false);
    }, [user, isOpen]);

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "email" | "password"> = {};
        if (!formData.name?.trim()) next.name = "Le nom complet est requis.";
        if (!formData.email?.trim()) {
            next.email = "L'email professionnel est requis.";
        } else if (!isValidEmail(formData.email)) {
            next.email = "Adresse email invalide.";
        }
        if (!user) {
            const pwErr = validatePasswordStrength(formData.password || "");
            if (pwErr) next.password = pwErr;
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
            title={user ? "Modifier le membre" : "Ajouter un membre"}
            description={user ? "Mise à jour des accès et profil." : "Invitez un nouveau membre dans votre équipe."}
        >
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                    <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Ex: David Garcia"
                            className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white ${errorInputClass(errors.name)}`}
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
                    <label className="text-xs font-semibold text-gray-600">Email professionnel *</label>
                    <div className="relative">
                        <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            type="email"
                            placeholder="user@rv69.fr"
                            className={`pl-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white ${errorInputClass(errors.email)}`}
                            value={formData.email}
                            onChange={(e) => {
                                setFormData({ ...formData, email: e.target.value });
                                if (errors.email) setErrors({ ...errors, email: undefined });
                            }}
                        />
                    </div>
                    <FieldError message={errors.email} />
                </div>

                {!user && (
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600">Mot de passe *</label>
                        <div className="relative">
                            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="Min. 8 car., 1 maj., 1 chiffre, 1 spécial"
                                className={`pl-10 pr-10 h-11 bg-gray-50/70 border-gray-200 rounded-xl focus:bg-white ${errorInputClass(errors.password)}`}
                                value={formData.password}
                                onChange={(e) => {
                                    setFormData({ ...formData, password: e.target.value });
                                    if (errors.password) setErrors({ ...errors, password: undefined });
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        <FieldError message={errors.password} />
                    </div>
                )}

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600">Rôle / Poste</label>
                    <div className="relative">
                        <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <select
                            className="w-full pl-10 pr-3 h-11 bg-gray-50/70 border border-gray-200 rounded-xl focus:bg-white outline-none text-sm font-medium"
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        >
                            <option value="ADMIN">Administrateur</option>
                            <option value="RECEPTION">Réception</option>
                            <option value="SECRETAIRE">Secrétaire</option>
                            <option value="ATELIER">Mécanicien / Atelier</option>
                        </select>
                    </div>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-gray-200/80">
                    <div>
                        <p className="text-xs font-bold text-gray-900">Compte actif</p>
                        <p className="text-[11px] text-gray-500">Permettre l&apos;accès à la plateforme</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, active: !formData.active })}
                        className={`w-11 h-6 rounded-full transition-colors p-0.5 ${formData.active ? "bg-primary" : "bg-gray-200"}`}
                    >
                        <span
                            className={`block h-5 w-5 bg-white rounded-full shadow transition-transform ${
                                formData.active ? "translate-x-5" : "translate-x-0"
                            }`}
                        />
                    </button>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} className="h-10 px-4 rounded-xl text-gray-600 font-semibold">
                        Annuler
                    </Button>
                    <Button type="submit" className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                        {user ? "Sauvegarder" : "Créer le profil"}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
