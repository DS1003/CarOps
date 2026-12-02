"use client";

import { useState } from "react";
import {
    Plus,
    ShieldCheck,
    Trash,
    Eye,
    EyeOff,
    Search,
    Users,
    CheckCircle,
    CloseCircle,
    Loader,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { FieldErrors, isValidEmail, validatePasswordStrength, errorInputClass } from "@/lib/form-validation";
import { createUser, deleteUser, toggleUserActive } from "@/app/actions/users";
import { useRouter } from "next/navigation";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";

const ROLES = [
    { value: "ADMIN", label: "Administrateur" },
    { value: "RECEPTION", label: "Réceptionniste" },
    { value: "SECRETAIRE", label: "Secrétaire" },
    { value: "ATELIER", label: "Mécanicien / Atelier" },
];

const ROLE_META: Record<string, { label: string; badge: string; avatar: string }> = {
    ADMIN: {
        label: "Administrateur",
        badge: "bg-purple-50 text-purple-700 border-purple-100",
        avatar: "bg-purple-100 text-purple-700",
    },
    RECEPTION: {
        label: "Réceptionniste",
        badge: "bg-blue-50 text-blue-700 border-blue-100",
        avatar: "bg-blue-100 text-blue-700",
    },
    SECRETAIRE: {
        label: "Secrétaire",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
        avatar: "bg-emerald-100 text-emerald-700",
    },
    ATELIER: {
        label: "Atelier",
        badge: "bg-amber-50 text-amber-700 border-amber-100",
        avatar: "bg-amber-100 text-amber-700",
    },
};

export function UserList({ initialUsers }: { initialUsers: any[] }) {
    const router = useRouter();
    const [isAddMode, setIsAddMode] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors<"name" | "email" | "password">>({});
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        role: "ATELIER",
        password: "",
    });

    const filteredUsers = initialUsers.filter((user) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            user.name.toLowerCase().includes(q) ||
            user.email.toLowerCase().includes(q);
        const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    const activeCount = initialUsers.filter((u) => u.active).length;

    const validateForm = (): boolean => {
        const next: FieldErrors<"name" | "email" | "password"> = {};
        if (!formData.name.trim()) next.name = "Le nom complet est requis.";
        if (!formData.email.trim()) {
            next.email = "L'email professionnel est requis.";
        } else if (!isValidEmail(formData.email)) {
            next.email = "Adresse email invalide.";
        }
        const pwErr = validatePasswordStrength(formData.password);
        if (pwErr) next.password = pwErr;
        setFieldErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setFeedback(null);
        if (!validateForm()) return;
        setIsLoading(true);
        const result = await createUser(formData);
        if (result.success) {
            setIsAddMode(false);
            setFormData({ name: "", email: "", role: "ATELIER", password: "" });
            setFeedback({ type: "success", text: "Utilisateur créé avec succès." });
            router.refresh();
        } else {
            setError(result.error || "Erreur lors de la création");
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
        setBusyId(target.id);
        setFeedback(null);
        const result = await deleteUser(target.id);
        if (!result.success) {
            setFeedback({ type: "error", text: result.error || "Suppression impossible." });
        } else {
            setFeedback({ type: "success", text: `Compte de ${target.name} supprimé.` });
            router.refresh();
        }
        setBusyId(null);
    };

    const handleToggleActive = async (id: string, currentActive: boolean) => {
        setBusyId(id);
        setFeedback(null);
        const result = await toggleUserActive(id, !currentActive);
        if (!result.success) {
            setFeedback({ type: "error", text: result.error || "Mise à jour impossible." });
        } else {
            router.refresh();
        }
        setBusyId(null);
    };

    return (
        <div className="max-w-[1400px] mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Gestion de l&apos;Équipe
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {initialUsers.length} compte(s) • {activeCount} actif(s)
                    </p>
                </div>
                <Button
                    onClick={() => {
                        setIsAddMode(!isAddMode);
                        setError(null);
                    }}
                    className="h-11 px-5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2 shadow-sm w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4" />
                    {isAddMode ? "Fermer le formulaire" : "Nouvel Utilisateur"}
                </Button>
            </div>

            {feedback && (
                <div
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-semibold ${
                        feedback.type === "success"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-red-50 border-red-200 text-red-700"
                    }`}
                >
                    <span className="flex items-center gap-2">
                        {feedback.type === "success" ? (
                            <CheckCircle className="h-4 w-4" />
                        ) : (
                            <CloseCircle className="h-4 w-4" />
                        )}
                        {feedback.text}
                    </span>
                    <button onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
                        <CloseCircle className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* Add User Panel */}
            {isAddMode && (
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                    <h2 className="text-base font-bold text-gray-900 mb-4">Créer un compte collaborateur</h2>
                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                            {error}
                        </div>
                    )}
                    <form noValidate onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                            <Input
                                value={formData.name}
                                onChange={(e) => {
                                    setFormData({ ...formData, name: e.target.value });
                                    if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: undefined });
                                }}
                                placeholder="Jean Dupont"
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(fieldErrors.name)}`}
                            />
                            <FieldError message={fieldErrors.name} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Email professionnel *</label>
                            <Input
                                type="email"
                                value={formData.email}
                                onChange={(e) => {
                                    setFormData({ ...formData, email: e.target.value });
                                    if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                                }}
                                placeholder="contact@rv69.fr"
                                className={`h-11 rounded-xl border-gray-200 ${errorInputClass(fieldErrors.email)}`}
                            />
                            <FieldError message={fieldErrors.email} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Mot de passe *</label>
                            <div className="relative">
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    value={formData.password}
                                    onChange={(e) => {
                                        setFormData({ ...formData, password: e.target.value });
                                        if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                                    }}
                                    placeholder="Min. 8 car., 1 maj., 1 chiffre, 1 spécial"
                                    className={`h-11 rounded-xl border-gray-200 pr-10 ${errorInputClass(fieldErrors.password)}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            <FieldError message={fieldErrors.password} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Rôle</label>
                            <select
                                className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            >
                                {ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>
                                        {r.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setIsAddMode(false)}
                                className="h-10 rounded-xl"
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="h-10 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
                            >
                                {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Créer le compte"}
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Search & Filter */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Rechercher par nom ou email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white"
                    />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    {[{ value: "ALL", label: "Tous" }, ...ROLES].map((r) => (
                        <button
                            key={r.value}
                            onClick={() => setRoleFilter(r.value)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                roleFilter === r.value
                                    ? "bg-gray-900 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Users List */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                {filteredUsers.length === 0 ? (
                    <div className="py-16 text-center px-4">
                        <div className="h-12 w-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3">
                            <Users className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-900">Aucun utilisateur trouvé</p>
                        <p className="text-xs text-gray-500 mt-1">Modifiez votre recherche ou créez un nouveau compte.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filteredUsers.map((user) => {
                            const meta = ROLE_META[user.role] || {
                                label: user.role,
                                badge: "bg-gray-50 text-gray-700 border-gray-200",
                                avatar: "bg-gray-100 text-gray-700",
                            };
                            const isBusy = busyId === user.id;

                            return (
                                <div
                                    key={user.id}
                                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/60 transition-colors"
                                >
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div
                                            className={`h-11 w-11 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${meta.avatar}`}
                                        >
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="text-sm font-bold text-gray-900 truncate">{user.name}</h3>
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.badge}`}
                                                >
                                                    <ShieldCheck className="h-3 w-3" />
                                                    {meta.label}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                                        <button
                                            disabled={isBusy}
                                            onClick={() => handleToggleActive(user.id, user.active)}
                                            className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] lg:min-h-[34px] py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                                user.active
                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                                    : "bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200"
                                            }`}
                                        >
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    user.active ? "bg-emerald-500" : "bg-gray-400"
                                                }`}
                                            />
                                            {user.active ? "Actif" : "Inactif"}
                                        </button>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            disabled={isBusy}
                                            aria-label="Supprimer l'utilisateur"
                                            title="Supprimer l'utilisateur"
                                            onClick={() => handleDelete(user.id, user.name)}
                                            className="h-10 w-10 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl"
                                        >
                                            <Trash className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <DeleteConfirmDialog
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Supprimer le compte utilisateur"
                description={
                    deleteTarget
                        ? `Supprimer définitivement le compte de ${deleteTarget.name} ?`
                        : ""
                }
            />
        </div>
    );
}
