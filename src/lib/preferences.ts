export interface PreferencesState {
    garageName: string;
    ninea: string;
    rccm: string;
    // Backward-compatibility aliases
    siret?: string;
    vatNumber?: string;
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
    ninea: "006543212 2V2",
    rccm: "SN.DKR.2023.B.14820",
    siret: "006543212 2V2",
    vatNumber: "SN.DKR.2023.B.14820",
    address: "Zone Industrielle - Km 4,5 Bd du Centenaire, Dakar",
    phone: "+221 33 824 69 69",
    email: "contact@rv69garage.sn",
    currency: "XOF",
    themeId: "red",
    defaultHourlyRate: 15000,
    lowStockThreshold: 5,
    notifyNewIntervention: true,
    notifyLowStock: true,
    notifyOverdueInvoice: true,
    autoInvoiceOnComplete: false,
    vatRate: 18,
    invoiceFooterNote: "Facture établie conformément à la législation fiscale sénégalaise (DGID) et aux règles de l'OHADA. Pénalités de retard au taux légal en vigueur en cas d'impayé. Escompte : néant.",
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

        // Migrate older French format to Senegalese format if detected
        let ninea = parsed.ninea;
        if (!ninea || ninea === "123 456 789 00010") {
            ninea = (parsed.siret && parsed.siret !== "123 456 789 00010") ? parsed.siret : DEFAULT_PREFS.ninea;
        }

        let rccm = parsed.rccm;
        if (!rccm || rccm === "FR 12 345678910") {
            rccm = (parsed.vatNumber && parsed.vatNumber !== "FR 12 345678910") ? parsed.vatNumber : DEFAULT_PREFS.rccm;
        }

        let address = parsed.address;
        if (!address || address.includes("Lyon")) {
            address = DEFAULT_PREFS.address;
        }

        let phone = parsed.phone;
        if (!phone || phone.includes("04 78") || phone === "04 78 00 00 00") {
            phone = DEFAULT_PREFS.phone;
        }

        let email = parsed.email;
        if (!email || email.includes(".fr")) {
            email = DEFAULT_PREFS.email;
        }

        let invoiceFooterNote = parsed.invoiceFooterNote;
        if (!invoiceFooterNote || invoiceFooterNote.includes("Norme Facturation 2026") || invoiceFooterNote.includes("26 240")) {
            invoiceFooterNote = DEFAULT_PREFS.invoiceFooterNote;
        }

        return {
            ...DEFAULT_PREFS,
            ...parsed,
            ninea,
            rccm,
            siret: ninea,
            vatNumber: rccm,
            address,
            phone,
            email,
            invoiceFooterNote,
            vatRate: typeof parsed.vatRate === "number" ? parsed.vatRate : DEFAULT_PREFS.vatRate,
        };
    } catch {
        return DEFAULT_PREFS;
    }
}

export function savePreferences(prefs: PreferencesState): void {
    if (typeof window === "undefined") return;
    try {
        const toSave = {
            ...prefs,
            siret: prefs.ninea,
            vatNumber: prefs.rccm,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        applyThemeToDocument(prefs.themeId);
        window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: toSave }));
    } catch (e) {
        console.error("Erreur lors de l'enregistrement des préférences :", e);
    }
}
