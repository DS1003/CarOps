"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Banknote, FileText, CloseCircle, Bell } from "reicon-react";
import { Button } from "@/components/ui/button";
import { getSecretaireLiveAlerts } from "@/app/actions/secretariat";

interface ToastAlert {
    key: string;
    kind: "intervention" | "invoice";
    id: string;
    code: string;
    clientName: string;
    vehicleLabel: string;
    amount: number;
    statusLabel: string;
}

const DISMISSED_KEY = "rv69_dismissed_sec_toasts";

export function SecretaireBillingToast() {
    const router = useRouter();
    const [alerts, setAlerts] = useState<ToastAlert[]>([]);
    const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem(DISMISSED_KEY);
            if (raw) setDismissedKeys(JSON.parse(raw));
        } catch {
            // ignore
        }
    }, []);

    const fetchAlerts = useCallback(async () => {
        const res = await getSecretaireLiveAlerts();
        if (!res.success || !res.data) return;

        const next: ToastAlert[] = [
            ...res.data.unbilledInterventions.map((int) => ({
                key: `int-${int.id}`,
                kind: "intervention" as const,
                id: int.id,
                code: int.customId,
                clientName: int.clientName,
                vehicleLabel: int.vehicleLabel,
                amount: int.cost,
                statusLabel: "Intervention terminée • À facturer",
            })),
            ...res.data.pendingInvoices.map((inv) => ({
                key: `inv-${inv.id}`,
                kind: "invoice" as const,
                id: inv.id,
                code: inv.customId,
                clientName: inv.clientName,
                vehicleLabel: inv.vehicleLabel,
                amount: inv.amount,
                statusLabel:
                    inv.status === "En retard"
                        ? "Facture en retard • À encaisser"
                        : "Facture en attente • À encaisser",
            })),
        ];
        setAlerts(next);
    }, []);

    useEffect(() => {
        fetchAlerts();
        const interval = setInterval(fetchAlerts, 15000);
        const onFocus = () => fetchAlerts();
        window.addEventListener("focus", onFocus);
        return () => {
            clearInterval(interval);
            window.removeEventListener("focus", onFocus);
        };
    }, [fetchAlerts]);

    const handleDismiss = (key: string) => {
        const updated = [...dismissedKeys, key];
        setDismissedKeys(updated);
        try {
            sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(updated));
        } catch {
            // ignore
        }
    };

    const visibleAlerts = alerts.filter((a) => !dismissedKeys.includes(a.key)).slice(0, 2);
    if (visibleAlerts.length === 0) return null;

    return (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 space-y-3 pointer-events-none">
            {visibleAlerts.map((alert) => (
                <div
                    key={alert.key}
                    className="pointer-events-auto bg-white rounded-2xl border border-gray-200 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.18)] p-4 space-y-3 animate-in slide-in-from-bottom-4 duration-300"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                            <div
                                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    alert.kind === "intervention"
                                        ? "bg-amber-50 text-amber-600"
                                        : "bg-emerald-50 text-emerald-600"
                                }`}
                            >
                                <Bell className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                    {alert.statusLabel}
                                </div>
                                <div className="text-sm font-bold text-gray-900 truncate mt-0.5">
                                    {alert.code} • {alert.clientName}
                                </div>
                                <div className="text-xs text-gray-500 truncate">
                                    {alert.vehicleLabel} —{" "}
                                    <span className="font-bold text-gray-900">
                                        {Number(alert.amount || 0).toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleDismiss(alert.key)}
                            aria-label="Fermer la notification"
                            className="text-gray-400 hover:text-gray-700 p-0.5 rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                            <CloseCircle className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                        {alert.kind === "intervention" ? (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                        handleDismiss(alert.key);
                                        router.push(`/secretaire/facture/nouveau?intervention=${alert.id}`);
                                    }}
                                    className="flex-1 h-9 rounded-xl text-xs font-semibold gap-1.5"
                                >
                                    <FileText className="h-3.5 w-3.5" /> Facturer
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => {
                                        handleDismiss(alert.key);
                                        router.push(`/secretaire/paiement/nouveau?intervention=${alert.id}`);
                                    }}
                                    className="flex-1 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold gap-1.5"
                                >
                                    <Banknote className="h-3.5 w-3.5" /> Encaisser
                                </Button>
                            </>
                        ) : (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                    handleDismiss(alert.key);
                                    router.push(`/secretaire/paiement/nouveau?invoice=${alert.id}`);
                                }}
                                className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold gap-1.5"
                            >
                                <Banknote className="h-3.5 w-3.5" /> Encaisser maintenant
                            </Button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
