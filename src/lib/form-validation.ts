export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

export function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
    const digits = phone.replace(/[\s.\-()]/g, "");
    return /^\+?\d{8,15}$/.test(digits);
}

export function validatePasswordStrength(password: string): string | null {
    if (!password) return "Le mot de passe est requis.";
    if (password.length < 8) return "Minimum 8 caractères requis.";
    if (!/[A-Z]/.test(password)) return "Au moins une lettre majuscule requise.";
    if (!/[0-9]/.test(password)) return "Au moins un chiffre requis.";
    if (!/[^A-Za-z0-9]/.test(password)) return "Au moins un caractère spécial requis.";
    return null;
}

export function errorInputClass(hasError?: string): string {
    return hasError
        ? "border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
        : "";
}
