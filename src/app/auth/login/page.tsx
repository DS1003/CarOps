"use client";

import {
    useState,
    useEffect,
    useRef,
    FormEvent,
    Suspense,
    KeyboardEvent,
    ClipboardEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Eye,
    EyeOff,
    CheckCircle,
    AlertCircle,
    Loader,
    Envelope,
    Lock,
    ShieldCheck,
    ArrowRight,
    ArrowLeft,
    Settings2,
    Car,
    Receipt,
    Speedometer,
    Key,
    Refresh,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AuthStep = "login" | "forgot-email" | "forgot-reset" | "forgot-success";

const REMEMBER_EMAIL_KEY = "rv69-remembered-email";

function AuthCard() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl");

    const [step, setStep] = useState<AuthStep>("login");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const [loginSuccess, setLoginSuccess] = useState(false);

    // Login state
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberEmail, setRememberEmail] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);

    // Forgot / Reset state
    const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Restore remembered email
    useEffect(() => {
        try {
            const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
            if (saved) {
                setEmail(saved);
                setRememberEmail(true);
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);

    const handleKeyEvent = (e: KeyboardEvent<HTMLInputElement>) => {
        setCapsLockOn(e.getModifierState("CapsLock"));
    };

    // Password strength rules
    const passwordRules = [
        { label: "8 caractères minimum", ok: newPassword.length >= 8 },
        { label: "1 lettre majuscule", ok: /[A-Z]/.test(newPassword) },
        { label: "1 chiffre", ok: /[0-9]/.test(newPassword) },
        { label: "1 caractère spécial", ok: /[^A-Za-z0-9]/.test(newPassword) },
    ];
    const strengthScore = passwordRules.filter((r) => r.ok).length;
    const passwordsMatch =
        newPassword.length > 0 && newPassword === confirmPassword;

    // ─── Handlers ────────────────────────────────────────────────
    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!email.trim() || !password) {
            setError("Veuillez saisir votre email et votre mot de passe.");
            return;
        }

        setIsLoading(true);
        const normalizedEmail = email.trim().toLowerCase();

        try {
            if (rememberEmail) {
                localStorage.setItem(REMEMBER_EMAIL_KEY, normalizedEmail);
            } else {
                localStorage.removeItem(REMEMBER_EMAIL_KEY);
            }
        } catch {
            // ignore storage errors
        }

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: normalizedEmail, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Identifiants invalides.");
                setIsLoading(false);
                return;
            }

            setLoginSuccess(true);

            const safeCallback =
                callbackUrl &&
                    callbackUrl.startsWith("/") &&
                    !callbackUrl.startsWith("//")
                    ? callbackUrl
                    : null;

            setTimeout(() => {
                router.push(safeCallback || data.redirectTo || "/admin");
                router.refresh();
            }, 350);
        } catch {
            setError("Impossible de joindre le serveur. Vérifiez votre connexion.");
            setIsLoading(false);
        }
    };

    const requestResetCode = async (targetEmail: string) => {
        setError(null);
        setInfoMessage(null);

        if (!targetEmail.trim()) {
            setError("Veuillez saisir votre adresse email professionnelle.");
            return false;
        }

        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: targetEmail.trim().toLowerCase() }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Erreur lors de l'envoi du code.");
                setIsLoading(false);
                return false;
            }

            setInfoMessage(data.message);
            setResendCooldown(60);
            setIsLoading(false);
            return true;
        } catch {
            setError("Impossible de joindre le serveur.");
            setIsLoading(false);
            return false;
        }
    };

    const handleForgotEmailSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const ok = await requestResetCode(email);
        if (ok) {
            setOtpDigits(["", "", "", "", "", ""]);
            setNewPassword("");
            setConfirmPassword("");
            setStep("forgot-reset");
            setTimeout(() => otpRefs.current[0]?.focus(), 100);
        }
    };

    const handleResendCode = async () => {
        if (resendCooldown > 0 || isLoading) return;
        await requestResetCode(email);
    };

    // OTP input interactions
    const handleOtpChange = (index: number, value: string) => {
        const digit = value.replace(/\D/g, "").slice(-1);
        const updated = [...otpDigits];
        updated[index] = digit;
        setOtpDigits(updated);
        if (error) setError(null);

        if (digit && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (
        index: number,
        e: KeyboardEvent<HTMLInputElement>
    ) => {
        if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);
        if (!pasted) return;
        const next = ["", "", "", "", "", ""];
        pasted.split("").forEach((char, i) => {
            next[i] = char;
        });
        setOtpDigits(next);
        const focusIndex = Math.min(pasted.length, 5);
        otpRefs.current[focusIndex]?.focus();
    };

    const handleResetPasswordSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        const code = otpDigits.join("");
        if (code.length !== 6) {
            setError("Veuillez saisir le code complet à 6 chiffres.");
            return;
        }
        if (strengthScore < 4) {
            setError("Le nouveau mot de passe ne respecte pas tous les critères.");
            return;
        }
        if (!passwordsMatch) {
            setError("Les mots de passe ne correspondent pas.");
            return;
        }

        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    code,
                    newPassword,
                }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Impossible de réinitialiser le mot de passe.");
                setIsLoading(false);
                return;
            }

            setIsLoading(false);
            setStep("forgot-success");
        } catch {
            setError("Erreur réseau. Réessayez.");
            setIsLoading(false);
        }
    };

    const switchStep = (next: AuthStep) => {
        setError(null);
        setInfoMessage(null);
        setStep(next);
    };

    return (
        <div className="w-full max-w-[440px] mx-auto">
            {/* Mobile-first compact brand header */}
            <div className="flex flex-col items-center text-center mb-5 sm:mb-7 lg:hidden">
                <div className="h-14 w-14 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center p-2 mb-2.5">
                    <img
                        src="/logo.png"
                        alt="Logo RV 69"
                        className="h-full w-full object-contain"
                    />
                </div>
                <span className="text-2xl font-black tracking-tight text-gray-900">
                    RV <span className="text-primary">69</span>
                </span>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5 tracking-widest uppercase">
                    Vente • Achat • Entretien
                </p>
            </div>

            {/* Card */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.08)] p-6 sm:p-8 lg:p-10 transition-all">
                {/* ─── STEP 1: LOGIN ──────────────────────────────── */}
                {step === "login" && (
                    <div className="animate-in fade-in duration-200">
                        <div className="mb-6">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold mb-3">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Espace professionnel
                            </div>
                            <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900">
                                Connexion
                            </h2>
                            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                                Accédez à votre plateforme de gestion RV 69.
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mb-5 p-3.5 rounded-xl bg-red-50/90 border border-red-200/80 flex items-start gap-3 animate-in fade-in duration-200"
                            >
                                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm font-medium text-red-800 leading-snug">
                                    {error}
                                </p>
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="space-y-4" noValidate>
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="email"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    Adresse email
                                </label>
                                <div className="relative">
                                    <Envelope className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        inputMode="email"
                                        enterKeyHint="next"
                                        autoComplete="email"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        required
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (error) setError(null);
                                        }}
                                        placeholder="nom@carops.fr"
                                        disabled={isLoading || loginSuccess}
                                        className="h-12 pl-10 pr-4 rounded-xl bg-gray-50/80 border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label
                                        htmlFor="password"
                                        className="block text-xs font-semibold text-gray-700"
                                    >
                                        Mot de passe
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => switchStep("forgot-email")}
                                        className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                                    >
                                        Mot de passe oublié ?
                                    </button>
                                </div>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        enterKeyHint="go"
                                        autoComplete="current-password"
                                        required
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (error) setError(null);
                                        }}
                                        onKeyUp={handleKeyEvent}
                                        onKeyDown={handleKeyEvent}
                                        placeholder="••••••••"
                                        disabled={isLoading || loginSuccess}
                                        className="h-12 pl-10 pr-11 rounded-xl bg-gray-50/80 border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={
                                            showPassword
                                                ? "Masquer le mot de passe"
                                                : "Afficher le mot de passe"
                                        }
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100/80 transition-colors"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {capsLockOn && (
                                    <p className="text-[11px] font-medium text-amber-600">
                                        Attention : Verr. Maj est activée
                                    </p>
                                )}
                            </div>

                            {/* Remember email */}
                            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                                <input
                                    type="checkbox"
                                    checked={rememberEmail}
                                    onChange={(e) => setRememberEmail(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                                />
                                <span className="text-xs font-medium text-gray-600">
                                    Mémoriser mon adresse email
                                </span>
                            </label>

                            <Button
                                type="submit"
                                disabled={isLoading || loginSuccess}
                                className="w-full h-12 rounded-xl bg-gray-900 hover:bg-gray-800 active:scale-[0.99] text-white font-semibold text-sm shadow-sm transition-all mt-2 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader className="h-4 w-4 animate-spin" />
                                        <span>Connexion en cours...</span>
                                    </>
                                ) : loginSuccess ? (
                                    <>
                                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                                        <span>Accès autorisé</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Se connecter</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </Button>
                        </form>
                    </div>
                )}

                {/* ─── STEP 2: FORGOT PASSWORD (EMAIL) ────────────── */}
                {step === "forgot-email" && (
                    <div className="animate-in fade-in slide-in-from-right-2 duration-200">
                        <button
                            type="button"
                            onClick={() => switchStep("login")}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 mb-5 transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Retour à la connexion
                        </button>

                        <div className="mb-6">
                            <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                <Key className="h-5 w-5" />
                            </div>
                            <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                                Mot de passe oublié
                            </h2>
                            <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
                                Saisissez votre email professionnel pour recevoir un code de
                                vérification à 6 chiffres.
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mb-5 p-3.5 rounded-xl bg-red-50/90 border border-red-200/80 flex items-start gap-3"
                            >
                                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm font-medium text-red-800">
                                    {error}
                                </p>
                            </div>
                        )}

                        <form onSubmit={handleForgotEmailSubmit} className="space-y-4" noValidate>
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="reset-email"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    Adresse email
                                </label>
                                <div className="relative">
                                    <Envelope className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        id="reset-email"
                                        type="email"
                                        inputMode="email"
                                        autoComplete="email"
                                        autoCapitalize="none"
                                        required
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (error) setError(null);
                                        }}
                                        placeholder="nom@carops.fr"
                                        disabled={isLoading}
                                        className="h-12 pl-10 pr-4 rounded-xl bg-gray-50/80 border-gray-200 text-sm text-gray-900 focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-12 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader className="h-4 w-4 animate-spin" />
                                        <span>Envoi du code...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Envoyer le code par email</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </Button>
                        </form>
                    </div>
                )}

                {/* ─── STEP 3: OTP CODE + NEW PASSWORD ────────────── */}
                {step === "forgot-reset" && (
                    <div className="animate-in fade-in slide-in-from-right-2 duration-200">
                        <button
                            type="button"
                            onClick={() => switchStep("forgot-email")}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 mb-5 transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Changer d&apos;email
                        </button>

                        <div className="mb-5">
                            <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                                Vérification &amp; nouveau mot de passe
                            </h2>
                            <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed">
                                Code envoyé à{" "}
                                <span className="font-semibold text-gray-800">{email}</span>
                            </p>
                        </div>

                        {infoMessage && !error && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs font-medium text-emerald-800">
                                {infoMessage}
                            </div>
                        )}

                        {error && (
                            <div
                                role="alert"
                                className="mb-4 p-3.5 rounded-xl bg-red-50/90 border border-red-200/80 flex items-start gap-3"
                            >
                                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm font-medium text-red-800">
                                    {error}
                                </p>
                            </div>
                        )}

                        <form onSubmit={handleResetPasswordSubmit} className="space-y-4" noValidate>
                            {/* 6-digit OTP inputs */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-gray-700">
                                        Code à 6 chiffres
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleResendCode}
                                        disabled={resendCooldown > 0 || isLoading}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary disabled:text-gray-400 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                        <Refresh className="h-3 w-3" />
                                        {resendCooldown > 0
                                            ? `Renvoyer (${resendCooldown}s)`
                                            : "Renvoyer le code"}
                                    </button>
                                </div>
                                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                                    {otpDigits.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={(el) => {
                                                otpRefs.current[index] = el;
                                            }}
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete={index === 0 ? "one-time-code" : "off"}
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            onPaste={handleOtpPaste}
                                            aria-label={`Chiffre ${index + 1} du code`}
                                            className="h-11 sm:h-12 w-full text-center text-base sm:text-lg font-bold rounded-xl border border-gray-200 bg-gray-50/80 text-gray-900 focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all"
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* New password */}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="new-password"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    Nouveau mot de passe
                                </label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        id="new-password"
                                        type={showNewPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        required
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            if (error) setError(null);
                                        }}
                                        placeholder="••••••••"
                                        className="h-12 pl-10 pr-11 rounded-xl bg-gray-50/80 border-gray-200 text-sm focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword((p) => !p)}
                                        aria-label={
                                            showNewPassword
                                                ? "Masquer le mot de passe"
                                                : "Afficher le mot de passe"
                                        }
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-gray-700"
                                    >
                                        {showNewPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>

                                {/* Strength bar & checklist */}
                                {newPassword.length > 0 && (
                                    <div className="pt-1.5 space-y-2">
                                        <div className="grid grid-cols-4 gap-1">
                                            {[1, 2, 3, 4].map((level) => (
                                                <div
                                                    key={level}
                                                    className={`h-1.5 rounded-full transition-colors ${strengthScore >= level
                                                        ? strengthScore <= 2
                                                            ? "bg-amber-500"
                                                            : strengthScore === 3
                                                                ? "bg-blue-500"
                                                                : "bg-emerald-500"
                                                        : "bg-gray-200"
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                        <div className="grid grid-cols-2 gap-1">
                                            {passwordRules.map((rule) => (
                                                <div
                                                    key={rule.label}
                                                    className={`flex items-center gap-1.5 text-[11px] font-medium ${rule.ok ? "text-emerald-600" : "text-gray-400"
                                                        }`}
                                                >
                                                    <CheckCircle className="h-3 w-3 shrink-0" />
                                                    <span>{rule.label}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Confirm password */}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    Confirmer le mot de passe
                                </label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        id="confirm-password"
                                        type={showNewPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            if (error) setError(null);
                                        }}
                                        placeholder="••••••••"
                                        className="h-12 pl-10 pr-4 rounded-xl bg-gray-50/80 border-gray-200 text-sm focus:bg-white focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
                                    />
                                </div>
                                {confirmPassword.length > 0 && !passwordsMatch && (
                                    <p className="text-[11px] font-medium text-red-600">
                                        Les mots de passe ne correspondent pas
                                    </p>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-12 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader className="h-4 w-4 animate-spin" />
                                        <span>Réinitialisation...</span>
                                    </>
                                ) : (
                                    <span>Valider le nouveau mot de passe</span>
                                )}
                            </Button>
                        </form>
                    </div>
                )}

                {/* ─── STEP 4: RESET SUCCESS ──────────────────────── */}
                {step === "forgot-success" && (
                    <div className="text-center py-4 animate-in fade-in zoom-in-95 duration-200">
                        <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="h-7 w-7" />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                            Mot de passe mis à jour
                        </h2>
                        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                            Votre nouveau mot de passe est actif. Vous pouvez maintenant vous
                            connecter avec <span className="font-semibold text-gray-800">{email}</span>.
                        </p>
                        <Button
                            type="button"
                            onClick={() => {
                                setPassword("");
                                switchStep("login");
                            }}
                            className="w-full h-12 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-semibold text-sm mt-6 cursor-pointer"
                        >
                            Se connecter maintenant
                        </Button>
                    </div>
                )}

                {/* Security Footer */}
                <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-center gap-2 text-[11px] font-medium text-gray-400">
                    <Lock className="h-3 w-3 text-gray-400" />
                    <span>Session chiffrée • Accès restreint au personnel</span>
                </div>
            </div>
        </div>
    );
}

const FEATURES = [
    {
        icon: Settings2,
        title: "Atelier & Interventions",
        desc: "Suivi en temps réel des réparations",
    },
    {
        icon: Car,
        title: "Parc Auto & Moto",
        desc: "Fiches véhicules et historiques",
    },
    {
        icon: Receipt,
        title: "Facturation & Devis",
        desc: "Encaissements et gestion client",
    },
    {
        icon: Speedometer,
        title: "Pilotage Rapide",
        desc: "Tableaux de bord par métier",
    },
];

export default function LoginPage() {
    return (
        <main className="min-h-dvh w-full flex flex-col lg:flex-row bg-[#F7F8FA]">
            {/* DESKTOP LEFT BRAND PANEL */}
            <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] relative bg-[#0c0e12] text-white flex-col justify-between p-12 xl:p-16 overflow-hidden">
                <div
                    className="absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage:
                            "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
                        backgroundSize: "28px 28px",
                    }}
                />
                <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/20 rounded-full blur-[130px] pointer-events-none" />
                <div className="absolute -bottom-32 -right-20 w-96 h-96 bg-white/5 rounded-full blur-[130px] pointer-events-none" />

                <div className="relative z-10 flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center">
                        <img
                            src="/logo.png"
                            alt="RV 69"
                            className="h-full w-full object-contain"
                        />
                    </div>
                    <div>
                        <span className="text-xl font-black tracking-tight text-white">
                            RV <span className="text-primary">69</span>
                        </span>
                        <p className="text-[11px] font-medium text-gray-400 tracking-widest uppercase">
                            Auto • Motos
                        </p>
                    </div>
                </div>

                <div className="relative z-10 my-auto py-12 max-w-md">
                    <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
                        La gestion de votre garage,{" "}
                        <span className="text-primary">simplifiée.</span>
                    </h1>
                    <p className="mt-4 text-base text-gray-400 leading-relaxed">
                        Centralisez l&apos;accueil client, l&apos;atelier mécanique, le stock
                        et la facturation sur une interface unique.
                    </p>

                    <div className="mt-10 grid grid-cols-2 gap-3.5">
                        {FEATURES.map((item) => (
                            <div
                                key={item.title}
                                className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-4 backdrop-blur-sm"
                            >
                                <item.icon className="h-5 w-5 text-primary mb-2.5" />
                                <p className="text-sm font-semibold text-white">
                                    {item.title}
                                </p>
                                <p className="text-xs text-gray-400 mt-0.5 leading-snug">
                                    {item.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-xs text-gray-500">
                    <span>© {new Date().getFullYear()} RV 69</span>
                    <span>Vente • Achat • Entretien</span>
                </div>
            </aside>

            {/* MOBILE-FIRST RIGHT / MAIN FORM SECTION */}
            <section className="flex-1 flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-12 xl:px-16 relative">
                <div className="w-full max-w-[440px] mx-auto mb-4 flex items-center justify-between">
                    <a
                        href="/vitrine"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Retour au site vitrine
                    </a>
                </div>
                <Suspense
                    fallback={
                        <div className="w-full max-w-[440px] mx-auto bg-white rounded-3xl border border-gray-200/80 h-[460px] animate-pulse" />
                    }
                >
                    <AuthCard />
                </Suspense>
            </section>
        </main>
    );
}
