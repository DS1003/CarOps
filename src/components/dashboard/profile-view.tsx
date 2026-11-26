"use client";

import { useState } from "react";
import {
    User,
    Envelope,
    ShieldCheck,
    Key,
    CheckCircle,
    CloseCircle,
    Eye,
    EyeOff,
    Loader,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, validatePasswordStrength, errorInputClass } from "@/lib/form-validation";
import { updateMyProfile, changeMyPassword } from "@/app/actions/users";
import { useRouter } from "next/navigation";

const ROLE_LABELS: Record<string, string> = {
    ADMIN: "Administrateur",
    RECEPTION: "Réceptionniste",
    SECRETAIRE: "Secrétaire",
    ATELIER: "Atelier / Mécanicien",
};

interface ProfileData {
    id: string;
    name: string;
    email: string;
    role: string;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}

export function ProfileView({ initialProfile }: { initialProfile: ProfileData }) {
    const router = useRouter();
    const [profile, setProfile] = useState(initialProfile);
    const [name, setName] = useState(initialProfile.name);
    const [email, setEmail] = useState(initialProfile.email);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [profileErrors, setProfileErrors] = useState<FieldErrors<"name" | "email">>({});
    const [passwordErrors, setPasswordErrors] = useState<FieldErrors<"currentPassword" | "newPassword" | "confirmPassword">>({});

    const initials = profile.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setProfileFeedback(null);
        const next: FieldErrors<"name" | "email"> = {};
        if (!name.trim() || name.trim().length < 2) next.name = "Le nom doit contenir au moins 2 caractères.";
        if (!email.trim()) next.email = "L'email est requis.";
        else if (!isValidEmail(email)) next.email = "Adresse email invalide.";
        setProfileErrors(next);
        if (Object.keys(next).length > 0) return;

        setSavingProfile(true);
        const res = await updateMyProfile({ name, email });
        if (res.success && res.data) {
            setProfile(res.data);
            setProfileFeedback({ type: "success", text: "Profil mis à jour avec succès." });
            router.refresh();
        } else {
            setProfileFeedback({ type: "error", text: res.error || "Erreur lors de la mise à jour." });
        }
        setSavingProfile(false);
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordFeedback(null);
        const next: FieldErrors<"currentPassword" | "newPassword" | "confirmPassword"> = {};
        if (!currentPassword) next.currentPassword = "Le mot de passe actuel est requis.";
        const pwErr = validatePasswordStrength(newPassword);
        if (pwErr) next.newPassword = pwErr;
        if (!confirmPassword) next.confirmPassword = "Veuillez confirmer le nouveau mot de passe.";
        else if (newPassword !== confirmPassword) next.confirmPassword = "Les mots de passe ne correspondent pas.";
        setPasswordErrors(next);
        if (Object.keys(next).length > 0) return;

        setSavingPassword(true);
        const res = await changeMyPassword({ currentPassword, newPassword });
        if (res.success) {
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordFeedback({ type: "success", text: "Mot de passe modifié avec succès." });
        } else {
            setPasswordFeedback({ type: "error", text: res.error || "Erreur lors du changement." });
        }
        setSavingPassword(false);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1100px] mx-auto space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Mon Profil</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Gérez vos informations personnelles et la sécurité de votre compte.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] text-center">
                        <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                            {initials}
                        </div>
                        <h2 className="text-lg font-bold text-gray-900">{profile.name}</h2>
                        <p className="text-xs text-gray-500 mt-0.5">{profile.email}</p>
                        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {ROLE_LABELS[profile.role] || profile.role}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-4">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                            Informations du compte
                        </h3>
                        <div className="space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-gray-500 font-medium">Statut</span>
                                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    {profile.active ? "Actif" : "Inactif"}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-gray-500 font-medium">Membre depuis</span>
                                <span className="font-semibold text-gray-900">
                                    {new Date(profile.createdAt).toLocaleDateString("fr-FR")}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-gray-500 font-medium">Dernière mise à jour</span>
                                <span className="font-semibold text-gray-900">
                                    {new Date(profile.updatedAt).toLocaleDateString("fr-FR")}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* General Info Form */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="h-10 w-10 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center">
                                <User className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-gray-900">Informations générales</h3>
                                <p className="text-xs text-gray-500">Mettez à jour votre nom et votre email de connexion.</p>
                            </div>
                        </div>

                        {profileFeedback && (
                            <div
                                className={`mb-4 flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold ${
                                    profileFeedback.type === "success"
                                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                        : "bg-red-50 border-red-200 text-red-700"
                                }`}
                            >
                                {profileFeedback.type === "success" ? (
                                    <CheckCircle className="h-4 w-4 shrink-0" />
                                ) : (
                                    <CloseCircle className="h-4 w-4 shrink-0" />
                                )}
                                {profileFeedback.text}
                            </div>
                        )}

                        <form noValidate onSubmit={handleSaveProfile} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                                <Input
                                    value={name}
                                    onChange={(e) => {
                                        setName(e.target.value);
                                        if (profileErrors.name) setProfileErrors({ ...profileErrors, name: undefined });
                                    }}
                                    className={`h-11 rounded-xl border-gray-200 ${errorInputClass(profileErrors.name)}`}
                                />
                                <FieldError message={profileErrors.name} />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Email professionnel *</label>
                                <div className="relative">
                                    <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                    <Input
                                        type="email"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (profileErrors.email) setProfileErrors({ ...profileErrors, email: undefined });
                                        }}
                                        className={`pl-10 h-11 rounded-xl border-gray-200 ${errorInputClass(profileErrors.email)}`}
                                    />
                                </div>
                                <FieldError message={profileErrors.email} />
                            </div>

                            <div className="pt-2 flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={savingProfile}
                                    className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold"
                                >
                                    {savingProfile ? <Loader className="h-4 w-4 animate-spin" /> : "Enregistrer"}
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Password Form */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between mb-5">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                    <Key className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-gray-900">Changer le mot de passe</h3>
                                    <p className="text-xs text-gray-500">
                                        Min. 8 caractères, 1 majuscule, 1 chiffre et 1 caractère spécial.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPasswords(!showPasswords)}
                                className="text-gray-400 hover:text-gray-700 p-2 rounded-lg"
                                title={showPasswords ? "Masquer" : "Afficher"}
                            >
                                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>

                        {passwordFeedback && (
                            <div
                                className={`mb-4 flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold ${
                                    passwordFeedback.type === "success"
                                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                        : "bg-red-50 border-red-200 text-red-700"
                                }`}
                            >
                                {passwordFeedback.type === "success" ? (
                                    <CheckCircle className="h-4 w-4 shrink-0" />
                                ) : (
                                    <CloseCircle className="h-4 w-4 shrink-0" />
                                )}
                                {passwordFeedback.text}
                            </div>
                        )}

                        <form noValidate onSubmit={handleChangePassword} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Mot de passe actuel *</label>
                                <Input
                                    type={showPasswords ? "text" : "password"}
                                    value={currentPassword}
                                    onChange={(e) => {
                                        setCurrentPassword(e.target.value);
                                        if (passwordErrors.currentPassword) setPasswordErrors({ ...passwordErrors, currentPassword: undefined });
                                    }}
                                    className={`h-11 rounded-xl border-gray-200 ${errorInputClass(passwordErrors.currentPassword)}`}
                                />
                                <FieldError message={passwordErrors.currentPassword} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Nouveau mot de passe *</label>
                                    <Input
                                        type={showPasswords ? "text" : "password"}
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            if (passwordErrors.newPassword) setPasswordErrors({ ...passwordErrors, newPassword: undefined });
                                        }}
                                        className={`h-11 rounded-xl border-gray-200 ${errorInputClass(passwordErrors.newPassword)}`}
                                    />
                                    <FieldError message={passwordErrors.newPassword} />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Confirmer *</label>
                                    <Input
                                        type={showPasswords ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            if (passwordErrors.confirmPassword) setPasswordErrors({ ...passwordErrors, confirmPassword: undefined });
                                        }}
                                        className={`h-11 rounded-xl border-gray-200 ${errorInputClass(passwordErrors.confirmPassword)}`}
                                    />
                                    <FieldError message={passwordErrors.confirmPassword} />
                                </div>
                            </div>
                            <div className="pt-2 flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={savingPassword}
                                    className="h-10 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
                                >
                                    {savingPassword ? <Loader className="h-4 w-4 animate-spin" /> : "Mettre à jour le mot de passe"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
