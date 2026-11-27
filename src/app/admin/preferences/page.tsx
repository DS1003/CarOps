"use client";

import { useState, useEffect } from "react";
import {
    Gear,
    Sliders,
    Bell,
    Banknote,
    ShieldCheck,
    CheckCircle,
    Refresh,
    Check,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DEFAULT_PREFS,
    THEMES,
    loadPreferences,
    savePreferences,
    applyThemeToDocument,
    PreferencesState,
} from "@/lib/preferences";
import { applyGlobalLowStockThreshold } from "@/app/actions/products";

const NAV_TABS = [
    { id: "general", label: "Général", icon: Gear },
    { id: "atelier", label: "Atelier", icon: Sliders },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "facturation", label: "Facturation", icon: Banknote },
    { id: "securite", label: "Sécurité", icon: ShieldCheck },
] as const;

type TabId = (typeof NAV_TABS)[number]["id"];

export default function PreferencesPage() {
    const [activeTab, setActiveTab] = useState<TabId>("general");
    const [prefs, setPrefs] = useState<PreferencesState>(DEFAULT_PREFS);
    const [applyToExistingStock, setApplyToExistingStock] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

    useEffect(() => {
        const loaded = loadPreferences();
        setPrefs(loaded);
        applyThemeToDocument(loaded.themeId);
    }, []);

    const handleThemeSelect = (themeId: string) => {
        setPrefs((prev) => ({ ...prev, themeId }));
        applyThemeToDocument(themeId);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setSaveStatus(null);
        try {
            savePreferences(prefs);

            if (applyToExistingStock && prefs.lowStockThreshold > 0) {
                const res = await applyGlobalLowStockThreshold(prefs.lowStockThreshold);
                if (res.success) {
                    setSaveStatus({
                        type: "success",
                        message: `Préférences enregistrées ! Seuil de ${prefs.lowStockThreshold} unités appliqué à ${res.count} produit(s).`,
                    });
                } else {
                    setSaveStatus({
                        type: "success",
                        message: "Préférences enregistrées avec succès.",
                    });
                }
            } else {
                setSaveStatus({
                    type: "success",
                    message: "Préférences enregistrées et appliquées sur toute la plateforme.",
                });
            }

            setTimeout(() => setSaveStatus(null), 4000);
        } catch {
            setSaveStatus({
                type: "error",
                message: "Erreur lors de l'enregistrement des préférences.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        setPrefs(DEFAULT_PREFS);
        savePreferences(DEFAULT_PREFS);
        applyThemeToDocument(DEFAULT_PREFS.themeId);
        setSaveStatus({
            type: "success",
            message: "Paramètres réinitialisés aux valeurs d'origine.",
        });
        setTimeout(() => setSaveStatus(null), 3000);
    };

    const ToggleRow = ({
        title,
        description,
        checked,
        onChange,
    }: {
        title: string;
        description: string;
        checked: boolean;
        onChange: (val: boolean) => void;
    }) => (
        <div className="flex items-center justify-between py-3.5 border-b border-gray-100 last:border-b-0">
            <div className="pr-4">
                <div className="text-sm font-semibold text-gray-900">{title}</div>
                <div className="text-xs text-gray-500 mt-0.5">{description}</div>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`h-6 w-11 rounded-full transition-colors p-0.5 shrink-0 focus:outline-none ${checked ? "bg-primary" : "bg-gray-200"
                    }`}
            >
                <span
                    className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-5" : "translate-x-0"
                        }`}
                />
            </button>
        </div>
    );

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1150px] mx-auto space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Préférences</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Configurez le fonctionnement global et l&apos;identité de votre plateforme RV 69.
                </p>
            </div>

            {saveStatus && (
                <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold animate-in fade-in transition-all ${saveStatus.type === "success"
                        ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                        : "bg-red-50 border border-red-200 text-red-800"
                        }`}
                >
                    <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{saveStatus.message}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Sidebar Nav */}
                <div className="lg:col-span-1 flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    {NAV_TABS.map((nav) => {
                        const isActive = activeTab === nav.id;
                        return (
                            <button
                                key={nav.id}
                                onClick={() => setActiveTab(nav.id)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${isActive
                                    ? "bg-white text-primary shadow-sm border border-gray-200/80"
                                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-100/70"
                                    }`}
                            >
                                <nav.icon className="h-4 w-4 shrink-0" />
                                {nav.label}
                            </button>
                        );
                    })}
                </div>

                {/* Content */}
                <div className="lg:col-span-3 space-y-6">
                    {/* ONGLET GÉNÉRAL */}
                    {activeTab === "general" && (
                        <>
                            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-5">
                                <div>
                                    <h2 className="text-base font-bold text-gray-900">Configuration du Garage</h2>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Informations publiques affichées sur les factures, devis et documents légaux.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Nom commercial</label>
                                        <Input
                                            value={prefs.garageName}
                                            onChange={(e) => setPrefs({ ...prefs, garageName: e.target.value })}
                                            className="h-11 rounded-xl border-gray-200 font-semibold"
                                            placeholder="Ex: RV 69 Premium Garage"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Numéro NINEA (Sénégal)</label>
                                            <Input
                                                value={prefs.ninea}
                                                onChange={(e) => setPrefs({ ...prefs, ninea: e.target.value, siret: e.target.value })}
                                                className="h-11 rounded-xl border-gray-200 font-mono text-sm"
                                                placeholder="Ex: 006543212 2V2"
                                            />
                                            <p className="text-[11px] text-gray-400">Numéro d&apos;Identification Nationale des Entreprises</p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Registre du Commerce (RCCM)</label>
                                            <Input
                                                value={prefs.rccm}
                                                onChange={(e) => setPrefs({ ...prefs, rccm: e.target.value, vatNumber: e.target.value })}
                                                className="h-11 rounded-xl border-gray-200 font-mono text-sm"
                                                placeholder="Ex: SN.DKR.2023.B.14820"
                                            />
                                            <p className="text-[11px] text-gray-400">Immatriculation au Greffe du Tribunal de Commerce</p>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Adresse de l&apos;établissement</label>
                                        <Input
                                            value={prefs.address}
                                            onChange={(e) => setPrefs({ ...prefs, address: e.target.value })}
                                            className="h-11 rounded-xl border-gray-200"
                                            placeholder="Zone Industrielle - Rue de l'Automobile"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Téléphone de contact</label>
                                            <Input
                                                value={prefs.phone}
                                                onChange={(e) => setPrefs({ ...prefs, phone: e.target.value })}
                                                className="h-11 rounded-xl border-gray-200"
                                                placeholder="+221 33 800 00 00"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Email professionnel</label>
                                            <Input
                                                type="email"
                                                value={prefs.email}
                                                onChange={(e) => setPrefs({ ...prefs, email: e.target.value })}
                                                className="h-11 rounded-xl border-gray-200"
                                                placeholder="contact@rv69garage.com"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Devise du système</label>
                                        <select
                                            value={prefs.currency}
                                            onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        >
                                            <option value="XOF">Franc CFA (F CFA / XOF) — Par défaut</option>
                                            <option value="EUR">Euro (€)</option>
                                            <option value="USD">Dollar US ($)</option>
                                            <option value="MAD">Dirham marocain (MAD)</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-4">
                                <div>
                                    <h2 className="text-base font-bold text-gray-900">Personnalisation du Thème</h2>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Sélectionnez la couleur d&apos;accentuation de l&apos;interface. Changement appliqué instantanément.
                                    </p>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {THEMES.map((theme) => {
                                        const isActive = prefs.themeId === theme.id;
                                        return (
                                            <button
                                                key={theme.id}
                                                type="button"
                                                onClick={() => handleThemeSelect(theme.id)}
                                                className={`p-4 rounded-xl border transition-all text-center relative ${isActive
                                                    ? "border-primary bg-primary/5 shadow-sm ring-2 ring-primary/20"
                                                    : "border-gray-200 hover:border-gray-300"
                                                    }`}
                                            >
                                                {isActive && (
                                                    <span className="absolute top-2 right-2 h-4 w-4 rounded-full bg-primary text-white flex items-center justify-center">
                                                        <Check className="h-3 w-3 stroke-[3]" />
                                                    </span>
                                                )}
                                                <div className={`h-8 w-8 rounded-full ${theme.color} mx-auto mb-2 shadow-sm ring-2 ring-white`} />
                                                <div className={`text-xs font-bold ${isActive ? "text-primary" : "text-gray-700"}`}>
                                                    {theme.label}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}

                    {/* ONGLET ATELIER */}
                    {activeTab === "atelier" && (
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-5">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">Paramètres Atelier & Pièces de Stock</h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Définissez le coût horaire par défaut de la main-d&apos;œuvre et les règles de gestion du stock critique.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Taux horaire standard (F CFA / heure)</label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="500"
                                        value={prefs.defaultHourlyRate}
                                        onChange={(e) => setPrefs({ ...prefs, defaultHourlyRate: Number(e.target.value) })}
                                        className="h-11 rounded-xl border-gray-200 font-semibold"
                                    />
                                    <p className="text-[11px] text-gray-400">Appliqué lors de la saisie automatique des temps passés.</p>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Seuil d&apos;alerte stock bas (unités)</label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={prefs.lowStockThreshold}
                                        onChange={(e) => setPrefs({ ...prefs, lowStockThreshold: Number(e.target.value) })}
                                        className="h-11 rounded-xl border-gray-200 font-semibold"
                                    />
                                    <p className="text-[11px] text-gray-400">Déclenche un badge critique dans l&apos;inventaire.</p>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={applyToExistingStock}
                                        onChange={(e) => setApplyToExistingStock(e.target.checked)}
                                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                    />
                                    <div className="text-xs">
                                        <span className="font-semibold text-gray-800">
                                            Synchroniser immédiatement ce seuil avec tous les produits existants
                                        </span>
                                        <p className="text-gray-500 mt-0.5">
                                            Met à jour le champ <code>minStock</code> de toutes les pièces déjà enregistrées dans la base de données lors de l&apos;enregistrement.
                                        </p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    )}

                    {/* ONGLET NOTIFICATIONS */}
                    {activeTab === "notifications" && (
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                            <h2 className="text-base font-bold text-gray-900 mb-1">Alertes & Notifications en temps réel</h2>
                            <p className="text-xs text-gray-500 mb-4">
                                Personnalisez les événements déclenchant des avertissements dans les tableaux de bord.
                            </p>
                            <ToggleRow
                                title="Nouvelles interventions enregistrées"
                                description="Alerter l'atelier dès qu'un véhicule est réceptionné et assigné."
                                checked={prefs.notifyNewIntervention}
                                onChange={(val) => setPrefs({ ...prefs, notifyNewIntervention: val })}
                            />
                            <ToggleRow
                                title="Alertes de stock bas et rupture"
                                description="Signaler visuellement toute pièce dont la quantité passe sous le seuil d'alerte."
                                checked={prefs.notifyLowStock}
                                onChange={(val) => setPrefs({ ...prefs, notifyLowStock: val })}
                            />
                            <ToggleRow
                                title="Factures en attente et retards de paiement"
                                description="Rappeler quotidiennement les dossiers terminés non encore encaissés."
                                checked={prefs.notifyOverdueInvoice}
                                onChange={(val) => setPrefs({ ...prefs, notifyOverdueInvoice: val })}
                            />
                        </div>
                    )}

                    {/* ONGLET FACTURATION */}
                    {activeTab === "facturation" && (
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-5">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">Paramètres de Facturation & PDF</h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Configurez les règles fiscales et les mentions légales imprimées sur vos factures.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Taux de TVA standard (%)</label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={prefs.vatRate}
                                        onChange={(e) => setPrefs({ ...prefs, vatRate: Number(e.target.value) })}
                                        className="h-11 rounded-xl border-gray-200 font-semibold"
                                    />
                                    <p className="text-[11px] text-gray-400">18% — Taux normal au Sénégal (DGID / zone UEMOA).</p>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Mention légale personnalisée (Bas de facture PDF)</label>
                                <textarea
                                    rows={3}
                                    value={prefs.invoiceFooterNote}
                                    onChange={(e) => setPrefs({ ...prefs, invoiceFooterNote: e.target.value })}
                                    className="w-full rounded-xl border border-gray-200 p-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    placeholder="Mentions légales, conditions d'escompte ou pénalités de retard..."
                                />
                            </div>

                            <div className="pt-2 border-t border-gray-100">
                                <ToggleRow
                                    title="Génération automatique de facture à la clôture"
                                    description="Préparer instantanément une facture en attente lorsqu'une intervention passe à 'Terminé'."
                                    checked={prefs.autoInvoiceOnComplete}
                                    onChange={(val) => setPrefs({ ...prefs, autoInvoiceOnComplete: val })}
                                />
                            </div>
                        </div>
                    )}

                    {/* ONGLET SÉCURITÉ */}
                    {activeTab === "securite" && (
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-5">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">Sécurité & Contrôle d&apos;Accès</h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Paramètres de protection des comptes et durée maximale de sessions inactives.
                                </p>
                            </div>

                            <div className="space-y-1.5 max-w-sm">
                                <label className="text-xs font-semibold text-gray-600">Expiration de session (minutes d&apos;inactivité)</label>
                                <Input
                                    type="number"
                                    min="15"
                                    max="480"
                                    step="15"
                                    value={prefs.sessionTimeoutMinutes}
                                    onChange={(e) => setPrefs({ ...prefs, sessionTimeoutMinutes: Number(e.target.value) })}
                                    className="h-11 rounded-xl border-gray-200 font-semibold"
                                />
                                <p className="text-[11px] text-gray-400">Recommandé : 60 minutes pour les terminaux d&apos;accueil.</p>
                            </div>

                            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/70 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                                    Chiffrement et intégrité des données
                                </div>
                                <p className="text-xs text-gray-500">
                                    Les sessions sont sécurisées par jetons HTTP-only signés cryptographiquement. Toutes les opérations de modification sont tracées dans le journal d&apos;activité du garage.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ACTION BUTTONS */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleReset}
                            className="h-11 px-5 rounded-xl border-gray-200 text-gray-600 hover:text-gray-900 font-semibold gap-2"
                        >
                            <Refresh className="h-4 w-4" /> Réinitialiser
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="h-11 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold shadow-sm gap-2"
                        >
                            {isSaving ? (
                                <>Enregistrement...</>
                            ) : (
                                <>
                                    <Check className="h-4 w-4" /> Appliquer les changements
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
