"use client";

import { useState } from "react";
import {
    Search,
    FileText,
    Download,
    Printer,
    ChartTrend,
    Banknote,
    Clock,
    CheckCircle,
    ArrowRight,
    Loader,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { PaymentMethodSelector } from "@/components/ui/payment-method-selector";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";
import { useRouter } from "next/navigation";
import { updateInvoiceStatus } from "@/app/actions/invoices";
import { generateInvoicePdf } from "@/lib/pdf-invoice";

const STATUS_TABS = ["Toutes", "Payée", "En attente", "En retard"];
const PAYMENT_METHODS = ["CB", "Espèces", "Virement", "Chèque"];

const STATUS_STYLE: Record<string, string> = {
    "Payée": "bg-emerald-50 text-emerald-700 border-emerald-200",
    "En attente": "bg-amber-50 text-amber-700 border-amber-200",
    "En retard": "bg-rose-50 text-rose-700 border-rose-200",
};

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function InvoiceList({
    initialInvoices,
    unbilledInterventions = [],
    isAdmin = true,
}: {
    initialInvoices: any[];
    unbilledInterventions?: any[];
    isAdmin?: boolean;
}) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("Toutes");
    const [payingInvoice, setPayingInvoice] = useState<any | null>(null);
    const [payMethod, setPayMethod] = useState("CB");
    const [payDate, setPayDate] = useState(() => getDefaultDateTimeLocal());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const statusCounts: Record<string, number> = {
        Toutes: initialInvoices.length,
        Payée: initialInvoices.filter((i) => i.status === "Payée").length,
        "En attente": initialInvoices.filter((i) => i.status === "En attente").length,
        "En retard": initialInvoices.filter((i) => i.status === "En retard").length,
    };

    const filteredInvoices = initialInvoices.filter((inv) => {
        const q = searchTerm.toLowerCase();
        const clientName = inv.intervention?.client?.name || "";
        const code = inv.customId || inv.id;
        const matchesSearch =
            code.toLowerCase().includes(q) ||
            clientName.toLowerCase().includes(q) ||
            (inv.intervention?.vehicle?.plate || "").toLowerCase().includes(q);
        const matchesStatus = statusFilter === "Toutes" || inv.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const totalFacture = initialInvoices.reduce((s, i) => s + i.amount, 0);
    const totalEncaisse = initialInvoices
        .filter((i) => i.status === "Payée")
        .reduce((s, i) => s + i.amount, 0);
    const totalAttente = initialInvoices
        .filter((i) => i.status === "En attente")
        .reduce((s, i) => s + i.amount, 0);

    const stats = [
        { label: "Total Facturé", value: `${totalFacture.toLocaleString("fr-FR")} F CFA`, icon: ChartTrend, color: "bg-blue-50 text-blue-600" },
        { label: "Encaissé", value: `${totalEncaisse.toLocaleString("fr-FR")} F CFA`, icon: Banknote, color: "bg-emerald-50 text-emerald-600" },
        { label: "En Attente", value: `${totalAttente.toLocaleString("fr-FR")} F CFA`, icon: Clock, color: "bg-amber-50 text-amber-600" },
    ];

    const handleExportCsv = () => {
        const header = ["N° Facture", "Client", "Véhicule", "Date", "Montant (F CFA)", "Statut", "Méthode"];
        const rows = filteredInvoices.map((inv) => [
            inv.customId || inv.id,
            inv.intervention?.client?.name || "",
            inv.intervention?.vehicle ? `${inv.intervention.vehicle.brand} ${inv.intervention.vehicle.model} (${inv.intervention.vehicle.plate})` : "",
            new Date(inv.date).toLocaleDateString("fr-FR"),
            inv.amount.toFixed(2),
            inv.status,
            inv.method || "-",
        ]);
        const csv = [header, ...rows]
            .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
            .join("\n");
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `factures-rv69-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handlePrintPdf = async (inv: any) => {
        const code = inv.customId || inv.id;
        await generateInvoicePdf({
            documentTitle: "FACTURE CLIENT",
            documentNumber: code,
            issueDate: inv.date,
            interventionStatus: inv.intervention?.status,
            paymentStatus: inv.status,
            paymentMethod: inv.method || null,
            client: {
                name: inv.intervention?.client?.name || "Client",
                phone: inv.intervention?.client?.phone,
                email: inv.intervention?.client?.email,
                address: inv.intervention?.client?.address,
                city: inv.intervention?.client?.city,
            },
            vehicle: inv.intervention?.vehicle
                ? {
                    brand: inv.intervention.vehicle.brand,
                    model: inv.intervention.vehicle.model,
                    plate: inv.intervention.vehicle.plate,
                    year: inv.intervention.vehicle.year,
                    mileage: inv.intervention.vehicle.mileage,
                }
                : null,
            lines:
                Array.isArray(inv.itemsSnapshot) && inv.itemsSnapshot.length > 0
                    ? inv.itemsSnapshot.map((l: any) => ({
                          description: l.description,
                          category: l.category || "Article",
                          condition: l.condition || null,
                          unit: l.unit || null,
                          quantity: Number(l.quantity) || 1,
                          unitPriceHT: Number(l.unitPriceHT ?? Number(l.unitPrice || 0) / 1.2),
                      }))
                    : Array.isArray(inv.intervention?.items) && inv.intervention.items.length > 0
                      ? inv.intervention.items.map((it: any) => ({
                            description: it.productName,
                            category: "Pièce / Produit",
                            condition: it.condition === "OCCASION" ? "Occasion" : "Neuf",
                            unit: it.unit || "Unité",
                            quantity: Number(it.quantity) || 1,
                            unitPriceHT: Number(it.unitPrice || 0) / 1.2,
                        }))
                      : [
                            {
                                description: inv.intervention?.type || "Intervention atelier",
                                category: "Prestation",
                                quantity: 1,
                                unitPriceHT: (inv.amount || 0) / 1.2,
                            },
                        ],
            totalAmount: inv.amount || 0,
            notes: inv.intervention?.symptoms,
        });
    };

    const handleOpenPayModal = (inv: any) => {
        setPayingInvoice(inv);
        setPayMethod(inv.method || "CB");
        setPayDate(getDefaultDateTimeLocal());
    };

    const handleConfirmPay = async () => {
        if (!payingInvoice) return;
        setIsSubmitting(true);
        const res = await updateInvoiceStatus(payingInvoice.id, "Payée", {
            method: payMethod,
            date: payDate,
        });
        setIsSubmitting(false);
        if (!res.success) {
            setErrorMessage(res.error || "Erreur lors de la mise à jour");
        } else {
            setPayingInvoice(null);
            router.refresh();
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Facturation</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Suivez vos flux de trésorerie et vos factures clients ({filteredInvoices.length}).
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        onClick={handleExportCsv}
                        className="h-11 px-4 rounded-xl border-gray-200 font-semibold gap-2"
                    >
                        <Download className="h-4 w-4" /> Exporter CSV
                    </Button>
                    <Button
                        onClick={() => router.push("/secretaire/facture/nouveau")}
                        className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm"
                    >
                        <FileText className="h-4 w-4" /> Nouvelle Facture
                    </Button>
                </div>
            </div>

            {/* KPIs */}
            {isAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                    {stats.map((stat, i) => (
                        <div
                            key={i}
                            className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center justify-between"
                        >
                            <div>
                                <div className="text-xs font-semibold text-gray-500">{stat.label}</div>
                                <div className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</div>
                            </div>
                            <div className={`h-11 w-11 rounded-xl ${stat.color} flex items-center justify-center shrink-0`}>
                                <stat.icon className="h-5 w-5" />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Unbilled Finished Interventions Banner */}
            {unbilledInterventions.length > 0 && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-amber-900">
                                {unbilledInterventions.length} intervention(s) terminée(s) en attente de facturation
                            </h3>
                            <p className="text-xs text-amber-700 mt-0.5">
                                Générez la facture ou encaissez directement le règlement client.
                            </p>
                        </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {unbilledInterventions.slice(0, 6).map((int) => (
                            <div
                                key={int.id}
                                className="bg-white rounded-xl border border-amber-200/80 p-3 flex items-center justify-between gap-3"
                            >
                                <div className="min-w-0">
                                    <div className="text-xs font-bold text-gray-900 truncate">
                                        {int.customId || int.id.slice(0, 8)} • {int.client?.name}
                                    </div>
                                    <div className="text-[11px] text-gray-500 truncate">
                                        {int.vehicle?.brand} {int.vehicle?.model} •{" "}
                                        <span className="font-semibold text-gray-700">
                                            {Number(int.cost || 0).toLocaleString("fr-FR")} F CFA
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => router.push(`/secretaire/facture/nouveau?intervention=${int.id}`)}
                                        className="h-8 px-2.5 rounded-lg text-xs font-semibold"
                                    >
                                        Facturer
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={() => router.push(`/secretaire/paiement/nouveau?intervention=${int.id}`)}
                                        className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                    >
                                        Encaisser
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Search & Filter */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row gap-3 lg:items-center">
                <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setStatusFilter(tab)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${statusFilter === tab
                                ? "bg-gray-900 text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                        >
                            {tab} ({statusCounts[tab] ?? 0})
                        </button>
                    ))}
                </div>
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="N° facture, client ou immatriculation..."
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Table / Cards */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                {filteredInvoices.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <FileText className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-900">Aucune facture trouvée</p>
                        <p className="text-xs text-gray-500 mt-1">Ajustez vos filtres ou créez une nouvelle facture.</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile Cards */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {filteredInvoices.map((inv) => {
                                const code = inv.customId || inv.id;
                                return (
                                    <div key={inv.id} className="p-4 space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-sm font-bold text-gray-900">{code}</div>
                                                <div className="text-xs text-gray-500">{inv.intervention?.client?.name}</div>
                                            </div>
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border ${STATUS_STYLE[inv.status] || "bg-gray-50 text-gray-700 border-gray-200"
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
                                            <span className="text-base font-bold text-gray-900">{inv.amount.toLocaleString("fr-FR")} F CFA</span>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-50">
                                            {inv.status !== "Payée" && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleOpenPayModal(inv)}
                                                    className="h-10 rounded-xl text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50 gap-1"
                                                >
                                                    <CheckCircle className="h-3.5 w-3.5" /> Encaisser
                                                </Button>
                                            )}
                                            <Button variant="ghost" size="sm" onClick={() => handlePrintPdf(inv)} className="h-10 rounded-xl text-xs gap-1">
                                                <Printer className="h-3.5 w-3.5" /> PDF
                                            </Button>
                                            <Button
                                                size="sm"
                                                onClick={() => router.push(`/admin/intervention/${inv.interventionId}`)}
                                                className="h-10 rounded-xl bg-gray-900 text-white text-xs gap-1"
                                            >
                                                Dossier <ArrowRight className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Tablet & Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/70 border-b border-gray-100">
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Facture</th>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Client</th>
                                        <th className="hidden lg:table-cell px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Date</th>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Montant</th>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Statut</th>
                                        <th className="px-4 lg:px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredInvoices.map((inv) => {
                                        const code = inv.customId || inv.id;
                                        return (
                                            <tr key={inv.id} className="group hover:bg-gray-50/60 transition-colors">
                                                <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                                    <div className="font-bold text-sm text-gray-900">{code}</div>
                                                    <div className="lg:hidden text-[11px] text-gray-400">
                                                        {new Date(inv.date).toLocaleDateString("fr-FR")}
                                                    </div>
                                                </td>
                                                <td className="px-4 lg:px-6 py-4">
                                                    <div className="text-sm font-semibold text-gray-900">{inv.intervention?.client?.name}</div>
                                                    <div className="text-xs text-gray-400">
                                                        {inv.intervention?.vehicle?.brand} {inv.intervention?.vehicle?.model}
                                                    </div>
                                                </td>
                                                <td className="hidden lg:table-cell px-6 py-4 text-xs font-medium text-gray-500 whitespace-nowrap">
                                                    {new Date(inv.date).toLocaleString("fr-FR", {
                                                        dateStyle: "short",
                                                        timeStyle: "short",
                                                    })}
                                                </td>
                                                <td className="px-4 lg:px-6 py-4 text-sm font-bold text-gray-900 tabular-nums whitespace-nowrap">
                                                    {inv.amount.toLocaleString("fr-FR")} F CFA
                                                </td>
                                                <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${STATUS_STYLE[inv.status] || "bg-gray-50 text-gray-700 border-gray-200"
                                                            }`}
                                                    >
                                                        {inv.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 lg:px-6 py-4 text-right whitespace-nowrap">
                                                    <div className="flex justify-end items-center gap-1.5">
                                                        {inv.status !== "Payée" && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleOpenPayModal(inv)}
                                                                className="h-9 lg:h-8 px-2.5 rounded-lg text-xs font-semibold text-emerald-700 border-emerald-200 hover:bg-emerald-50 gap-1"
                                                            >
                                                                <CheckCircle className="h-3.5 w-3.5" /> Encaisser
                                                            </Button>
                                                        )}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handlePrintPdf(inv)}
                                                            title="Télécharger PDF"
                                                            aria-label="Télécharger PDF"
                                                            className="h-10 w-10 lg:h-8 lg:w-8 rounded-lg text-gray-400 hover:text-gray-900"
                                                        >
                                                            <Printer className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            onClick={() => router.push(`/admin/intervention/${inv.interventionId}`)}
                                                            className="h-9 lg:h-8 px-3 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold"
                                                        >
                                                            Détails
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            <Dialog
                isOpen={!!payingInvoice}
                onClose={() => !isSubmitting && setPayingInvoice(null)}
                title="Encaisser la facture"
                description={
                    payingInvoice
                        ? `${payingInvoice.customId || payingInvoice.id} — ${payingInvoice.intervention?.client?.name || "Client"}`
                        : ""
                }
            >
                {payingInvoice && (
                    <div className="space-y-5">
                        <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between">
                            <span className="text-xs font-semibold text-emerald-700">Montant TTC</span>
                            <span className="text-2xl font-bold text-emerald-900 tabular-nums">
                                {payingInvoice.amount.toLocaleString("fr-FR")} F CFA
                            </span>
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
                                onClick={handleConfirmPay}
                                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                            >
                                {isSubmitting ? <Loader className="h-4 w-4 animate-spin" /> : "Valider le règlement"}
                            </Button>
                        </div>
                    </div>
                )}
            </Dialog>

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Mise à jour impossible"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
