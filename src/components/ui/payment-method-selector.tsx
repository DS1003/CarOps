"use client";

import { cn } from "@/lib/utils";
import { Banknote, ArrowUpRight, FileText, CheckCircle } from "reicon-react";

export interface PaymentMethodDef {
    id: string;
    label: string;
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
    { id: "Espèces", label: "Espèces" },
    { id: "Wave", label: "Wave" },
    { id: "Orange Money", label: "Orange Money" },
    { id: "CB", label: "Carte Bancaire" },
    { id: "Virement", label: "Virement" },
    { id: "Chèque", label: "Chèque" },
];

export function PaymentMethodLogo({
    method,
    className = "h-7 w-7",
}: {
    method: string;
    className?: string;
}) {
    switch (method) {
        case "Wave":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-white border border-gray-200/80 flex items-center justify-center p-0.5 overflow-hidden shrink-0",
                        className
                    )}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/payments/wave.png"
                        alt="Wave"
                        className="h-full w-full object-contain"
                    />
                </div>
            );

        case "Orange Money":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-white border border-gray-200/80 flex items-center justify-center p-1 overflow-hidden shrink-0",
                        className
                    )}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/payments/orange-money.webp"
                        alt="Orange Money"
                        className="h-full w-full object-contain"
                    />
                </div>
            );

        case "Espèces":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-emerald-50 border border-emerald-200/60 flex items-center justify-center p-1 overflow-hidden shrink-0",
                        className
                    )}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/payments/especes.png"
                        alt="Espèces"
                        className="h-full w-full object-contain"
                    />
                </div>
            );

        case "CB":
        case "Card":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 flex items-center justify-center shrink-0",
                        className
                    )}
                >
                    <Banknote className="h-4 w-4" />
                </div>
            );

        case "Virement":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center shrink-0",
                        className
                    )}
                >
                    <ArrowUpRight className="h-4 w-4" />
                </div>
            );

        case "Chèque":
            return (
                <div
                    className={cn(
                        "rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0",
                        className
                    )}
                >
                    <FileText className="h-4 w-4" />
                </div>
            );

        default:
            return (
                <div
                    className={cn(
                        "rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center shrink-0",
                        className
                    )}
                >
                    <CheckCircle className="h-4 w-4" />
                </div>
            );
    }
}

export function PaymentMethodSelector({
    value,
    onChange,
    columns = 2,
}: {
    value: string;
    onChange: (method: string) => void;
    columns?: 2 | 3;
}) {
    return (
        <div
            className={cn(
                "grid gap-2",
                columns === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
            )}
        >
            {PAYMENT_METHODS.map((m) => {
                const isSelected = value === m.id;
                return (
                    <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange(m.id)}
                        className={cn(
                            "flex items-center gap-2.5 p-2.5 min-h-[48px] rounded-xl border text-left transition-all cursor-pointer",
                            isSelected
                                ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                                : "bg-gray-50/70 text-gray-700 border-gray-200 hover:bg-white hover:border-gray-300"
                        )}
                    >
                        <PaymentMethodLogo method={m.id} className="h-7 w-7" />
                        <span className="text-xs font-semibold truncate">{m.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

export function PaymentMethodBadge({ method }: { method?: string | null }) {
    const label = method || "Non spécifié";
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800 text-xs font-semibold">
            {method && <PaymentMethodLogo method={method} className="h-5 w-5" />}
            <span>{label}</span>
        </span>
    );
}
