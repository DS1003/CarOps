"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    CheckCircle,
    ArrowUpRight,
    ChartTrend,
    Plus,
    Search,
    Banknote,
    FileText,
    ClipboardList,
    Loader,
    Printer,
    Sliders,
} from "reicon-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { InvoicePrintButton } from "@/components/dashboard/invoice-print-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { PaymentMethodSelector } from "@/components/ui/payment-method-selector";
import { updateInvoiceStatus } from "@/app/actions/invoices";
import { generateInvoicePdf } from "@/lib/pdf-invoice";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";

const PAYMENT_METHODS = ["CB", "Espèces", "Virement", "Chèque"] as const;

interface SecretaireDashboardViewProps {
    data: {
        stats: any[];
        totalEncaisse: number;
        totalPendingAmount: number;
        methodBreakdown: { method: string; amount: number }[];
        pendingInvoices: any[];
        readyInterventions: any[];
        recentActivity: any[];
    };
}

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function SecretaireDashboardView({ data }: SecretaireDashboardViewProps) {
    const router = useRouter();
    const {
        stats,
        totalEncaisse,
        totalPendingAmount,
        methodBreakdown,
        pendingInvoices,
        readyInterventions,
        recentActivity,
    } = data;

    const [searchQuery, setSearchQuery] = useState("");
    const [monthlyGoal, setMonthlyGoal] = useState(50000);
    const [editingGoal, setEditingGoal] = useState(false);
    const [goalInput, setGoalInput] = useState("50000");

    // Quick payment modal state
    const [payingInvoice, setPayingInvoice] = useState<any | null>(null);
    const [payMethod, setPayMethod] = useState<string>("CB");
    const [payDate, setPayDate] = useState<string>(() => getDefaultDateTimeLocal());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [paidSuccessInvoice, setPaidSuccessInvoice] = useState<any | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        try {
            const saved = localStorage.getItem("rv69_monthly_goal");
            if (saved && Number(saved) > 0) {
                setMonthlyGoal(Number(saved));
                setGoalInput(saved);
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    const iconNameMap: Record<string, string> = {
        "Clients Actifs": "users",
        "Factures Émises": "file-text",
        "Montant Encaissé": "banknote",
        "Alertes Stock": "alert",
    };

    const progressPercent = monthlyGoal > 0 ? Math.min(100, Math.round((totalEncaisse / monthlyGoal) * 100)) : 0;

    const filteredPending = pendingInvoices.filter((inv) => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return true;
        return (
            inv.clientName.toLowerCase().includes(q) ||
            inv.customId.toLowerCase().includes(q) ||
            inv.vehicleLabel.toLowerCase().includes(q)
        );
    });

    const handleSaveGoal = () => {
        const parsed = Number(goalInput);
        if (parsed > 0) {
            setMonthlyGoal(parsed);
            try {
                localStorage.setItem("rv69_monthly_goal", String(parsed));
            } catch {
                // ignore
            }
        }
        setEditingGoal(false);
    };

    const handleConfirmQuickPay = async () => {
        if (!payingInvoice) return;
        setIsSubmitting(true);
        const res = await updateInvoiceStatus(payingInvoice.id, "Payée", {
            method: payMethod,
            date: payDate,
        });
        setIsSubmitting(false);

        if (res.success) {
            setPaidSuccessInvoice({
                ...payingInvoice,
                status: "Payée",
                method: payMethod,
                date: payDate,
            });
            setPayingInvoice(null);
            router.refresh();
        } else {
            setErrorMessage(res.error || "Erreur lors de l'encaissement");
        }
    };

    const handleDownloadPaidReceipt = async () => {
        if (!paidSuccessInvoice) return;
        await generateInvoicePdf({
            documentTitle: "FACTURE ACQUITTÉE",
            documentNumber: paidSuccessInvoice.customId,
            issueDate: paidSuccessInvoice.date,
            interventionStatus: paidSuccessInvoice.interventionStatus,
            paymentStatus: "Payée",
            paymentMethod: paidSuccessInvoice.method,
            client: {
                name: paidSuccessInvoice.clientName,
                phone: paidSuccessInvoice.clientPhone,
                email: paidSuccessInvoice.clientEmail,
                address: paidSuccessInvoice.clientAddress,
                city: paidSuccessInvoice.clientCity,
            },
            vehicle: paidSuccessInvoice.vehicleBrand
                ? {
                      brand: paidSuccessInvoice.vehicleBrand,
                      model: paidSuccessInvoice.vehicleModel,
                      plate: paidSuccessInvoice.vehiclePlate,
                      year: paidSuccessInvoice.vehicleYear,
                      mileage: paidSuccessInvoice.vehicleMileage,
                  }
                : null,
            lines:
                Array.isArray(paidSuccessInvoice.itemsSnapshot) &&
                paidSuccessInvoice.itemsSnapshot.length > 0
                    ? paidSuccessInvoice.itemsSnapshot.map((l: any) => ({
                          description: l.description,
                          category: l.category || "Article",
                          condition: l.condition || null,
                          unit: l.unit || null,
                          quantity: Number(l.quantity) || 1,
                          unitPriceHT: Number(l.unitPriceHT ?? Number(l.unitPrice || 0) / 1.2),
                      }))
                    : [
                          {
                              description: paidSuccessInvoice.interventionType,
                              category: "Prestation",
                              quantity: 1,
                              unitPriceHT: paidSuccessInvoice.amount / 1.2,
                          },
                      ],
            totalAmount: paidSuccessInvoice.amount,
            notes: paidSuccessInvoice.symptoms,
        });
    };

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Espace Secrétariat
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Gestion administrative, facturation et encaissements en temps réel.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    <Link href="/secretaire/facture/nouveau">
                        <Button className="bg-gray-900 hover:bg-gray-800 text-white gap-2 h-10 px-4 rounded-xl text-xs font-semibold shadow-xs cursor-pointer">
                            <Plus className="h-4 w-4" /> Nouvelle Facture
                        </Button>
                    </Link>
                    <Link href="/secretaire/paiement/nouveau">
                        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-10 px-4 rounded-xl text-xs font-semibold shadow-xs cursor-pointer">
                            <Banknote className="h-4 w-4" /> Encaisser Paiement
                        </Button>
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 auto-rows-fr">
                {stats.map((stat: any) => (
                    <StatCard
                        key={stat.label}
                        data={{ ...stat, iconName: iconNameMap[stat.label] }}
                    />
                ))}
            </div>

            {/* Quick Action Strip */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3">
                <Link
                    href="/secretaire/facture"
                    className="bg-white p-3.5 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3 transition-all"
                >
                    <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">À encaisser</div>
                        <div className="text-[11px] text-gray-500 font-semibold">
                            {pendingInvoices.length} facture(s) • {totalPendingAmount.toLocaleString("fr-FR")} F CFA
                        </div>
                    </div>
                </Link>

                <Link
                    href="/secretaire/facture/nouveau"
                    className="bg-white p-3.5 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3 transition-all"
                >
                    <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <ClipboardList className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">À facturer</div>
                        <div className="text-[11px] text-gray-500 font-semibold">
                            {readyInterventions.length} intervention(s) terminée(s)
                        </div>
                    </div>
                </Link>

                <Link
                    href="/secretaire/paiement"
                    className="bg-white p-3.5 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3 transition-all"
                >
                    <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Banknote className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Encaissements</div>
                        <div className="text-[11px] text-gray-500 font-semibold">
                            Historique & reçus PDF
                        </div>
                    </div>
                </Link>

                <Link
                    href="/secretaire/client"
                    className="bg-white p-3.5 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3 transition-all"
                >
                    <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Répertoire Clients</div>
                        <div className="text-[11px] text-gray-500 font-semibold">
                            Fiches & véhicules
                        </div>
                    </div>
                </Link>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 space-y-6">
                    {/* Pending Invoices Section */}
                    <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-gray-900">
                                Factures en attente de paiement ({filteredPending.length})
                            </h2>
                            <div className="flex items-center gap-2">
                                <div className="relative w-full sm:w-56">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                    <Input
                                        placeholder="Filtrer client, N°..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-8 h-9 text-xs rounded-xl bg-white border-gray-200"
                                    />
                                </div>
                                <Link href="/secretaire/facture">
                                    <Button
                                        variant="ghost"
                                        className="text-primary font-semibold text-xs gap-1 cursor-pointer shrink-0"
                                    >
                                        Voir tout <ArrowUpRight className="h-4 w-4" />
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                            {filteredPending.length === 0 ? (
                                <div className="p-10 text-center space-y-2">
                                    <CheckCircle className="h-9 w-9 text-emerald-500 mx-auto" />
                                    <p className="text-sm font-semibold text-gray-900">
                                        {searchQuery
                                            ? "Aucune facture ne correspond à la recherche."
                                            : "Aucune facture en attente de paiement."}
                                    </p>
                                    {!searchQuery && (
                                        <p className="text-xs text-gray-500">
                                            Toutes les factures émises ont été encaissées.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <>
                                    {/* Mobile Cards (< 768px) */}
                                    <div className="divide-y divide-gray-100 md:hidden">
                                        {filteredPending.map((inv) => (
                                            <div key={inv.id} className="p-4 space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-sm text-gray-900 truncate">
                                                            {inv.clientName}
                                                        </div>
                                                        <div className="text-xs text-gray-500 truncate">
                                                            {inv.customId} • {inv.vehicleLabel}
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${
                                                            inv.status === "En retard"
                                                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                                                : "bg-amber-50 text-amber-700 border-amber-200"
                                                        }`}
                                                    >
                                                        {inv.status}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between text-xs text-gray-500">
                                                    <span>
                                                        {new Date(inv.date).toLocaleString("fr-FR", {
                                                            dateStyle: "short",
                                                            timeStyle: "short",
                                                        })}
                                                    </span>
                                                    <span className="text-base font-bold text-gray-900 tabular-nums">
                                                        {inv.amount.toLocaleString("fr-FR")} F CFA
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                                                    <InvoicePrintButton invoice={inv} />
                                                    <Button
                                                        type="button"
                                                        onClick={() => {
                                                            setPayingInvoice(inv);
                                                            setPayMethod("CB");
                                                            setPayDate(getDefaultDateTimeLocal());
                                                        }}
                                                        className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                                    >
                                                        Encaisser
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Tablet & Desktop Table (>= 768px) */}
                                    <div className="hidden md:block overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="bg-gray-50/70 border-b border-gray-100">
                                                    <th className="px-4 lg:px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                        Client & Facture
                                                    </th>
                                                    <th className="hidden lg:table-cell px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                        Date
                                                    </th>
                                                    <th className="px-4 lg:px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                        Statut
                                                    </th>
                                                    <th className="px-4 lg:px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                        Montant
                                                    </th>
                                                    <th className="px-4 lg:px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {filteredPending.map((inv) => (
                                                    <tr
                                                        key={inv.id}
                                                        className="hover:bg-gray-50/60 transition-colors"
                                                    >
                                                        <td className="px-4 lg:px-5 py-3.5">
                                                            <div className="font-semibold text-sm text-gray-900">
                                                                {inv.clientName}
                                                            </div>
                                                            <div className="text-[11px] text-gray-400 font-medium">
                                                                {inv.customId} • {inv.vehicleLabel}
                                                                <span className="lg:hidden">
                                                                    {" "}• {new Date(inv.date).toLocaleDateString("fr-FR")}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="hidden lg:table-cell px-5 py-3.5 text-xs text-gray-500 font-medium whitespace-nowrap">
                                                            {new Date(inv.date).toLocaleString("fr-FR", {
                                                                dateStyle: "short",
                                                                timeStyle: "short",
                                                            })}
                                                        </td>
                                                        <td className="px-4 lg:px-5 py-3.5 whitespace-nowrap">
                                                            <span
                                                                className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                                                    inv.status === "En retard"
                                                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                                                        : "bg-amber-50 text-amber-700 border-amber-200"
                                                                }`}
                                                            >
                                                                {inv.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 lg:px-5 py-3.5 text-sm font-bold text-gray-900 tabular-nums whitespace-nowrap">
                                                            {inv.amount.toLocaleString("fr-FR")} F CFA
                                                        </td>
                                                        <td className="px-4 lg:px-5 py-3.5 text-right whitespace-nowrap">
                                                            <div className="flex justify-end items-center gap-1.5">
                                                                <InvoicePrintButton invoice={inv} />
                                                                <Button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setPayingInvoice(inv);
                                                                        setPayMethod("CB");
                                                                        setPayDate(getDefaultDateTimeLocal());
                                                                    }}
                                                                    className="h-9 lg:h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                                                >
                                                                    Encaisser
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Ready Interventions to Invoice */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base sm:text-lg font-bold text-gray-900">
                                Interventions terminées à facturer ({readyInterventions.length})
                            </h2>
                            <Link href="/secretaire/intervention">
                                <Button
                                    variant="ghost"
                                    className="text-primary font-semibold text-xs gap-1 cursor-pointer"
                                >
                                    Interventions <ArrowUpRight className="h-4 w-4" />
                                </Button>
                            </Link>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                            {readyInterventions.length === 0 ? (
                                <div className="p-8 text-center text-xs text-gray-400 font-medium">
                                    Toutes les interventions terminées ont déjà été facturées.
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {readyInterventions.slice(0, 5).map((int) => (
                                        <div
                                            key={int.id}
                                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/60 transition-colors"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[11px] font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                                                        {int.customId}
                                                    </span>
                                                    <span className="font-semibold text-sm text-gray-900 truncate">
                                                        {int.clientName}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-0.5 truncate">
                                                    {int.vehicleLabel} — {int.type}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                                <span className="text-sm font-bold text-gray-900 tabular-nums">
                                                    {int.cost > 0 ? `${int.cost.toLocaleString("fr-FR")} F CFA` : "À chiffrer"}
                                                </span>
                                                <Link href={`/secretaire/facture/nouveau?intervention=${int.id}`}>
                                                    <Button className="h-8 px-3 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold cursor-pointer">
                                                        Facturer
                                                    </Button>
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-5">
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold text-gray-900">
                                Derniers encaissements
                            </h3>
                            <Link href="/secretaire/paiement" className="text-xs font-semibold text-primary hover:underline">
                                Historique
                            </Link>
                        </div>
                        <div className="space-y-3.5">
                            {recentActivity.length === 0 ? (
                                <p className="text-xs text-gray-400">
                                    Aucun encaissement récent.
                                </p>
                            ) : (
                                recentActivity.map((act) => (
                                    <div key={act.id} className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                                <CheckCircle className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-gray-900 truncate">
                                                    {act.clientName}
                                                </p>
                                                <p className="text-[11px] text-gray-500">
                                                    {act.customId} • {act.method}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-bold text-emerald-600 tabular-nums shrink-0">
                                            +{act.amount.toLocaleString("fr-FR")} F CFA
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Method Breakdown */}
                    {methodBreakdown.length > 0 && (
                        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                            <h3 className="text-base font-bold text-gray-900 mb-3">
                                Répartition des règlements
                            </h3>
                            <div className="space-y-2.5">
                                {methodBreakdown.map((item) => {
                                    const pct = totalEncaisse > 0 ? Math.round((item.amount / totalEncaisse) * 100) : 0;
                                    return (
                                        <div key={item.method} className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span className="font-semibold text-gray-700">{item.method}</span>
                                                <span className="font-bold text-gray-900 tabular-nums">
                                                    {item.amount.toLocaleString("fr-FR")} F CFA ({pct}%)
                                                </span>
                                            </div>
                                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-emerald-500 rounded-full"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Monthly Goal */}
                    <div className="bg-gray-900 p-5 rounded-2xl text-white shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold flex items-center gap-2">
                                <ChartTrend className="h-4 w-4 text-primary" /> Objectif Mensuel
                            </h3>
                            <button
                                type="button"
                                onClick={() => setEditingGoal(!editingGoal)}
                                title="Modifier l'objectif"
                                className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                            >
                                <Sliders className="h-3.5 w-3.5" />
                            </button>
                        </div>

                        {editingGoal ? (
                            <div className="flex gap-2 mb-3">
                                <Input
                                    type="number"
                                    value={goalInput}
                                    onChange={(e) => setGoalInput(e.target.value)}
                                    className="h-8 bg-white/10 border-white/20 text-white text-xs rounded-lg"
                                />
                                <Button
                                    type="button"
                                    onClick={handleSaveGoal}
                                    className="h-8 px-3 bg-primary hover:bg-primary/90 text-white text-xs font-semibold rounded-lg"
                                >
                                    OK
                                </Button>
                            </div>
                        ) : null}

                        <div className="space-y-3">
                            <div className="flex justify-between text-xs font-semibold text-gray-400">
                                <span>Progression ({totalEncaisse.toLocaleString("fr-FR")} F CFA)</span>
                                <span className="text-white">{progressPercent}%</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-primary rounded-full transition-all"
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>
                            <p className="text-xs text-gray-400">
                                Objectif : <span className="text-white font-semibold">{monthlyGoal.toLocaleString("fr-FR")} F CFA</span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Payment Modal */}
            <Dialog
                isOpen={!!payingInvoice}
                onClose={() => !isSubmitting && setPayingInvoice(null)}
                title="Encaisser la facture"
                description={
                    payingInvoice
                        ? `${payingInvoice.customId} — ${payingInvoice.clientName}`
                        : ""
                }
            >
                {payingInvoice && (
                    <div className="space-y-5">
                        <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between">
                            <div>
                                <div className="text-xs font-semibold text-emerald-700">Montant TTC à encaisser</div>
                                <div className="text-[11px] text-emerald-600 mt-0.5">{payingInvoice.vehicleLabel}</div>
                            </div>
                            <div className="text-2xl font-bold text-emerald-900 tabular-nums">
                                {payingInvoice.amount.toLocaleString("fr-FR")} F CFA
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-600">Mode de règlement</label>
                            <PaymentMethodSelector value={payMethod} onChange={setPayMethod} columns={2} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Date et heure d&apos;encaissement</label>
                            <Input
                                type="datetime-local"
                                value={payDate}
                                onChange={(e) => setPayDate(e.target.value)}
                                className="h-11 rounded-xl bg-gray-50/70 border-gray-200"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={isSubmitting}
                                onClick={() => setPayingInvoice(null)}
                                className="h-10 rounded-xl"
                            >
                                Annuler
                            </Button>
                            <Button
                                type="button"
                                disabled={isSubmitting}
                                onClick={handleConfirmQuickPay}
                                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                            >
                                {isSubmitting ? <Loader className="h-4 w-4 animate-spin" /> : "Valider le règlement"}
                            </Button>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* Paid Confirmation Modal with PDF receipt */}
            <Dialog
                isOpen={!!paidSuccessInvoice}
                onClose={() => setPaidSuccessInvoice(null)}
                title="Règlement enregistré"
                description="La facture a été marquée comme payée."
            >
                {paidSuccessInvoice && (
                    <div className="space-y-5 text-center py-2">
                        <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                            <CheckCircle className="h-8 w-8" />
                        </div>
                        <div>
                            <p className="text-base font-bold text-gray-900">
                                {paidSuccessInvoice.customId} — {paidSuccessInvoice.amount.toLocaleString("fr-FR")} F CFA
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Encaissé par {paidSuccessInvoice.method} pour {paidSuccessInvoice.clientName}
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleDownloadPaidReceipt}
                                className="flex-1 h-10 rounded-xl gap-2 font-semibold"
                            >
                                <Printer className="h-4 w-4" /> Télécharger Facture PDF
                            </Button>
                            <Button
                                type="button"
                                onClick={() => setPaidSuccessInvoice(null)}
                                className="flex-1 h-10 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold"
                            >
                                Fermer
                            </Button>
                        </div>
                    </div>
                )}
            </Dialog>

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Encaissement impossible"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
