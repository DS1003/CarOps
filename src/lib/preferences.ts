export interface PreferencesState {
    garageName: string;
    siret: string;
    vatNumber: string;
    address: string;
    phone: string;
    email: string;
    currency: string;
    themeId: string;
    defaultHourlyRate: number;
    lowStockThreshold: number;
    notifyNewIntervention: boolean;
    notifyLowStock: boolean;
    notifyOverdueInvoice: boolean;
    autoInvoiceOnComplete: boolean;
    vatRate: number;
    invoiceFooterNote: string;
    sessionTimeoutMinutes: number;
}

export const STORAGE_KEY = "rv69_preferences";
export const PREFERENCES_EVENT = "rv69_preferences_updated";

export const THEMES = [
    { id: "red", color: "bg-red-600", label: "RV 69 Red", hsl: "0 79% 50%" },
    { id: "blue", color: "bg-blue-600", label: "Ocean Blue", hsl: "221 83% 53%" },
    { id: "emerald", color: "bg-emerald-600", label: "Forest Green", hsl: "152 69% 38%" },
    { id: "indigo", color: "bg-indigo-600", label: "Dark Indigo", hsl: "243 75% 59%" },
] as const;

export const DEFAULT_PREFS: PreferencesState = {
    garageName: "RV 69 Premium Garage",
    siret: "123 456 789 00010",
    vatNumber: "FR 12 345678910",
    address: "Zone Industrielle - Rue de l'Automobile, Dakar",
    phone: "+221 33 800 00 00",
    email: "contact@rv69garage.com",
    currency: "XOF",
    themeId: "red",
    defaultHourlyRate: 15000,
    lowStockThreshold: 5,
    notifyNewIntervention: true,
    notifyLowStock: true,
    notifyOverdueInvoice: true,
    autoInvoiceOnComplete: false,
    vatRate: 18,
    invoiceFooterNote: "Merci de votre confiance. En cas de retard de paiement, une indemnité légale sera exigible.",
    sessionTimeoutMinutes: 60,
};

export function applyThemeToDocument(themeId: string) {
    if (typeof window === "undefined") return;
    const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
    document.documentElement.style.setProperty("--primary", theme.hsl);
    document.documentElement.style.setProperty("--ring", theme.hsl);
}

export function loadPreferences(): PreferencesState {
    if (typeof window === "undefined") return DEFAULT_PREFS;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_PREFS;
        const parsed = JSON.parse(raw);
        return {
            ...DEFAULT_PREFS,
            ...parsed,
        };
    } catch {
        return DEFAULT_PREFS;
    }
}

export function savePreferences(prefs: PreferencesState): void {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        applyThemeToDocument(prefs.themeId);
        window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: prefs }));
    } catch (e) {
        console.error("Erreur lors de l'enregistrement des préférences :", e);
    }
}
