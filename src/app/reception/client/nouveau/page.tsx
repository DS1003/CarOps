"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, isValidPhone, errorInputClass } from "@/lib/form-validation";
import { ArrowLeft, User, Envelope, Phone, Loader } from "reicon-react";
import { createClient } from "@/app/actions/clients";

export default function NewClientPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const [errors, setErrors] = useState<FieldErrors<"name" | "email" | "phone" | "city" | "address">>({});
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const key = e.target.name as keyof typeof formData;
        setFormData({ ...formData, [key]: e.target.value });
        if (errors[key]) setErrors({ ...errors, [key]: undefined });
    };

    const validate = (): boolean => {
        const next: FieldErrors<"name" | "email" | "phone" | "city" | "address"> = {};
        if (!formData.name.trim() || formData.name.trim().length < 2) next.name = "Le nom complet est requis.";
        if (formData.email.trim() && !isValidEmail(formData.email)) next.email = "Adresse email invalide.";
        if (!formData.phone.trim()) next.phone = "Le numéro de téléphone est requis.";
        else if (!isValidPhone(formData.phone)) next.phone = "Numéro de téléphone invalide.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setServerError(null);
        if (!validate()) return;
        setIsLoading(true);

        const result = await createClient(formData);

        if (result.success) {
            router.push("/reception");
        } else {
            setServerError(result.error || "Erreur lors de l'enregistrement.");
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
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
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Nouveau Client</h1>
                    <p className="text-sm text-gray-500">Créer un nouveau dossier client.</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-8">
                {serverError && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                        {serverError}
                    </div>
                )}
                <form noValidate onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                            <div className="relative">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="ex. Jean Dupont"
                                    className={`pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.name)}`}
                                />
                            </div>
                            <FieldError message={errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Email</label>
                            <div className="relative">
                                <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="jean.dupont@email.com"
                                    className={`pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.email)}`}
                                />
                            </div>
                            <FieldError message={errors.email} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Téléphone *</label>
                            <div className="relative">
                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="+221 77 123 45 67"
                                    className={`pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white ${errorInputClass(errors.phone)}`}
                                />
                            </div>
                            <FieldError message={errors.phone} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Ville</label>
                            <Input
                                name="city"
                                value={formData.city}
                                onChange={handleChange}
                                placeholder="Dakar"
                                className="h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white"
                            />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Adresse</label>
                            <Input
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                placeholder="123 Avenue..."
                                className="h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white"
                            />
                        </div>
                    </div>

                    <div className="pt-3 flex justify-end gap-3">
                        <Button type="button" variant="ghost" onClick={() => router.back()} className="h-10 px-4 rounded-xl font-semibold text-gray-600">
                            Annuler
                        </Button>
                        <Button type="submit" disabled={isLoading} className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold">
                            {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Enregistrer Client"}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
