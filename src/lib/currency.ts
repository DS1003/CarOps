export type CurrencyCode = "XOF" | "FCFA" | "EUR" | "USD" | "MAD";

export const DEFAULT_CURRENCY_CODE: CurrencyCode = "XOF";
export const DEFAULT_CURRENCY_SYMBOL = "F CFA";

export function getCurrencySymbol(code?: string | null): string {
    switch (code) {
        case "EUR":
            return "€";
        case "USD":
            return "$";
        case "MAD":
            return "MAD";
        case "XOF":
        case "FCFA":
        default:
            return "F CFA";
    }
}

export function getStoredCurrencySymbol(): string {
    if (typeof window === "undefined") return DEFAULT_CURRENCY_SYMBOL;
    try {
        const raw = localStorage.getItem("rv69_preferences");
        if (!raw) return DEFAULT_CURRENCY_SYMBOL;
        const parsed = JSON.parse(raw);
        return getCurrencySymbol(parsed.currency);
    } catch {
        return DEFAULT_CURRENCY_SYMBOL;
    }
}

export function formatMoney(
    amount: number | null | undefined,
    symbol: string = DEFAULT_CURRENCY_SYMBOL
): string {
    const val = Number(amount) || 0;
    const isCfa = symbol === "F CFA" || symbol === "XOF";
    const formatted = val
        .toLocaleString("fr-FR", {
            minimumFractionDigits: isCfa ? 0 : 2,
            maximumFractionDigits: isCfa ? 0 : 2,
        })
        .replace(/[\u202f\u00a0]/g, " ");
    return `${formatted} ${symbol}`;
}
