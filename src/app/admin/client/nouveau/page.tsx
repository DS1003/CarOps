"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, isValidPhone, errorInputClass } from "@/lib/form-validation";
import { ArrowLeft, User, Phone, Envelope, Loader } from "reicon-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/app/actions/clients";

export default function NouveauClientPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors<"name" | "email" | "phone">>({});
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
    });

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "email" | "phone"> = {};
        if (!formData.name.trim() || formData.name.trim().length < 2) {
            next.name = "Le nom complet doit contenir au moins 2 caractères.";
        }
        if (formData.email.trim() && !isValidEmail(formData.email)) {
            next.email = "Adresse email invalide.";
        }
        if (!formData.phone.trim()) {
            next.phone = "Le numéro de téléphone est requis.";
        } else if (!isValidPhone(formData.phone)) {
            next.phone = "Numéro de téléphone invalide.";
        }
        setFieldErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!validate()) return;
        setLoading(true);
        const res = await createClient(formData);
        if (res.success) {
            router.push("/admin/client");
            router.refresh();
        } else {
            setError(res.error || "Erreur lors de l'enregistrement");
            setLoading(false);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center gap-3">
                <Link href="/admin/client">
                    <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Nouveau Client</h1>
                    <p className="text-sm text-gray-500">Enregistrer un nouveau propriétaire dans la base de données.</p>
                </div>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
                    <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <User className="h-5 w-5" />
                        </div>
                        <h2 className="text-base font-bold text-gray-900">Identité du Client</h2>
                    </div>

                    {error && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2 space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                            <Input
                                placeholder="Ex: Jean Dupont"
                                value={formData.name}
                                onChange={(e) => {
                                    setFormData({ ...formData, name: e.target.value });
                                    if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: undefined });
                                }}
                                className={`h-11 rounded-xl border-gray-200 bg-gray-50/70 focus:bg-white ${errorInputClass(fieldErrors.name)}`}
                            />
                            <FieldError message={fieldErrors.name} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Email</label>
                            <div className="relative">
                                <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    type="email"
                                    placeholder="client@email.com"
                                    value={formData.email}
                                    onChange={(e) => {
                                        setFormData({ ...formData, email: e.target.value });
                                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                                    }}
                                    className={`h-11 pl-10 rounded-xl border-gray-200 bg-gray-50/70 focus:bg-white ${errorInputClass(fieldErrors.email)}`}
                                />
                            </div>
                            <FieldError message={fieldErrors.email} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Téléphone *</label>
                            <div className="relative">
                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="+221 77 123 45 67"
                                    value={formData.phone}
                                    onChange={(e) => {
                                        setFormData({ ...formData, phone: e.target.value });
                                        if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: undefined });
                                    }}
                                    className={`h-11 pl-10 rounded-xl border-gray-200 bg-gray-50/70 focus:bg-white ${errorInputClass(fieldErrors.phone)}`}
                                />
                            </div>
                            <FieldError message={fieldErrors.phone} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Adresse</label>
                            <Input
                                placeholder="N°, Rue..."
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                className="h-11 rounded-xl border-gray-200 bg-gray-50/70 focus:bg-white"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Ville</label>
                            <Input
                                placeholder="Dakar"
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                className="h-11 rounded-xl border-gray-200 bg-gray-50/70 focus:bg-white"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <Link href="/admin/client">
                        <Button variant="ghost" type="button" className="h-11 px-5 rounded-xl font-semibold text-gray-600">
                            Annuler
                        </Button>
                    </Link>
                    <Button
                        type="submit"
                        disabled={loading}
                        className="h-11 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                    >
                        {loading ? <Loader className="h-4 w-4 animate-spin" /> : "Enregistrer le Client"}
                    </Button>
                </div>
            </form>
        </div>
    );
}
