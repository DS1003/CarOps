"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { PaymentMethodSelector, PaymentMethodLogo, PaymentMethodBadge } from "@/components/ui/payment-method-selector";
import { FieldErrors, errorInputClass } from "@/lib/form-validation";
import {
    ArrowLeft,
    CheckCircle,
    Banknote,
    Loader,
    Search,
    FileText,
    Printer,
    Plus,
} from "reicon-react";
import { createInvoice, updateInvoiceStatus } from "@/app/actions/invoices";
import { generateInvoicePdf } from "@/lib/pdf-invoice";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function NewPaymentForm({
    invoices,
    unbilledInterventions = [],
    recentPayments = [],
    initialInvoiceId = "",
    initialInterventionId = "",
}: {
    invoices: any[];
    unbilledInterventions?: any[];
    recentPayments?: any[];
    initialInvoiceId?: string;
    initialInterventionId?: string;
}) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [errors, setErrors] = useState<FieldErrors<"target" | "date" | "amount">>({});
    const [completedPdfData, setCompletedPdfData] = useState<any | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const defaultTarget = initialInvoiceId
        ? `inv:${initialInvoiceId}`
        : initialInterventionId
          ? `int:${initialInterventionId}`
          : "";

    const [selectedTarget, setSelectedTarget] = useState(defaultTarget);
    const [customAmount, setCustomAmount] = useState<string>(() => {
        if (initialInterventionId) {
            const match = unbilledInterventions.find((i) => i.id === initialInterventionId);
            if (match) return String(match.cost || 0);
        }
        return "";
    });
    const [method, setMethod] = useState("Espèces");
    const [date, setDate] = useState(() => getDefaultDateTimeLocal());

    const filteredInvoices = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return invoices;
        return invoices.filter((inv) => {
            const code = (inv.customId || inv.id).toLowerCase();
            const client = (inv.intervention?.client?.name || "").toLowerCase();
            const plate = (inv.intervention?.vehicle?.plate || "").toLowerCase();
            return code.includes(q) || client.includes(q) || plate.includes(q);
        });
    }, [invoices, searchQuery]);

    const filteredInterventions = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return unbilledInterventions;
        return unbilledInterventions.filter((int) => {
            const code = (int.customId || int.id).toLowerCase();
            const client = (int.client?.name || "").toLowerCase();
            const plate = (int.vehicle?.plate || "").toLowerCase();
            return code.includes(q) || client.includes(q) || plate.includes(q);
        });
    }, [unbilledInterventions, searchQuery]);

    const selectedInvoice = selectedTarget.startsWith("inv:")
        ? invoices.find((inv) => inv.id === selectedTarget.slice(4))
        : null;

    const selectedIntervention = selectedTarget.startsWith("int:")
        ? unbilledInterventions.find((int) => int.id === selectedTarget.slice(4))
        : null;

    const handleSelectIntervention = (int: any) => {
        setSelectedTarget(`int:${int.id}`);
        setCustomAmount(String(int.cost || 0));
        if (errors.target) setErrors({ ...errors, target: undefined });
    };

    const handleSelectInvoice = (inv: any) => {
        setSelectedTarget(`inv:${inv.id}`);
        if (errors.target) setErrors({ ...errors, target: undefined });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const next: FieldErrors<"target" | "date" | "amount"> = {};
        if (!selectedTarget) next.target = "Veuillez sélectionner une facture ou une intervention terminée.";
        if (!date) next.date = "La date de règlement est requise.";
        if (selectedIntervention && (Number(customAmount) <= 0 || isNaN(Number(customAmount)))) {
            next.amount = "Veuillez saisir un montant valide (> 0).";
        }
        setErrors(next);
        if (Object.keys(next).length > 0) return;

        setIsLoading(true);

        if (selectedInvoice) {
            const result = await updateInvoiceStatus(selectedInvoice.id, "Payée", {
                method,
                date,
            });
            setIsLoading(false);
            if (result.success) {
                setCompletedPdfData({
                    documentTitle: "FACTURE ACQUITTÉE",
                    documentNumber: selectedInvoice.customId || selectedInvoice.id,
                    issueDate: date,
                    interventionStatus: "Facturée",
                    paymentStatus: "Payée",
                    paymentMethod: method,
                    client: selectedInvoice.intervention?.client,
                    vehicle: selectedInvoice.intervention?.vehicle,
                    lines: [
                        {
                            description: selectedInvoice.intervention?.type || "Prestation atelier",
                            category: "Prestation",
                            quantity: 1,
                            unitPriceHT: (selectedInvoice.amount || 0) / 1.2,
                        },
                    ],
                    totalAmount: selectedInvoice.amount || 0,
                    notes: selectedInvoice.intervention?.symptoms,
                });
                router.refresh();
            } else {
                setErrorMessage(result.error || "Erreur lors de l'enregistrement du paiement");
            }
        } else if (selectedIntervention) {
            const amt = Number(customAmount) || 0;
            const result = await createInvoice({
                interventionId: selectedIntervention.id,
                amount: amt,
                status: "Payée",
                method,
                date,
            });
            setIsLoading(false);
            if (result.success && result.data) {
                setCompletedPdfData({
                    documentTitle: "FACTURE ACQUITTÉE",
                    documentNumber: result.data.customId || result.data.id,
                    issueDate: date,
                    interventionStatus: "Facturée",
                    paymentStatus: "Payée",
                    paymentMethod: method,
                    client: selectedIntervention.client,
                    vehicle: selectedIntervention.vehicle,
                    lines: [
                        {
                            description: selectedIntervention.type || "Prestation atelier",
                            category: "Prestation",
                            quantity: 1,
                            unitPriceHT: amt / 1.2,
                        },
                    ],
                    totalAmount: amt,
                    notes: selectedIntervention.symptoms,
                });
                router.refresh();
            } else {
                setErrorMessage(result.error || "Erreur lors de la facturation et de l'encaissement");
            }
        }
    };

    const handleDownloadReceipt = async () => {
        if (!completedPdfData) return;
        await generateInvoicePdf({
            ...completedPdfData,
            client: {
                name: completedPdfData.client?.name || "Client",
                phone: completedPdfData.client?.phone,
                email: completedPdfData.client?.email,
                address: completedPdfData.client?.address,
                city: completedPdfData.client?.city,
            },
            vehicle: completedPdfData.vehicle
                ? {
                      brand: completedPdfData.vehicle.brand,
                      model: completedPdfData.vehicle.model,
                      plate: completedPdfData.vehicle.plate,
                      year: completedPdfData.vehicle.year,
                      mileage: completedPdfData.vehicle.mileage,
                  }
                : null,
        });
    };

    if (completedPdfData) {
        return (
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-8 text-center space-y-5 max-w-xl mx-auto">
                <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle className="h-9 w-9" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Paiement encaissé avec succès</h2>
                    <p className="text-sm text-gray-500 mt-1 flex items-center justify-center gap-2 flex-wrap">
                        <span>
                            Facture <span className="font-semibold text-gray-900">{completedPdfData.documentNumber}</span> —{" "}
                            <span className="font-bold text-emerald-600">
                                {completedPdfData.totalAmount.toLocaleString("fr-FR")} F CFA
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-gray-100 text-xs font-semibold text-gray-800">
                            <PaymentMethodLogo method={completedPdfData.paymentMethod} className="h-4 w-4" />
                            {completedPdfData.paymentMethod}
                        </span>
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleDownloadReceipt}
                        className="w-full sm:w-auto h-11 px-5 rounded-xl gap-2 font-semibold"
                    >
                        <Printer className="h-4 w-4" /> Télécharger Facture Acquittée (PDF)
                    </Button>
                    <Button
                        type="button"
                        onClick={() => router.push("/secretaire/paiement")}
                        className="w-full sm:w-auto h-11 px-5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold"
                    >
                        Voir les paiements
                    </Button>
                </div>
            </div>
        );
    }

    const hasAnythingToCollect = invoices.length > 0 || unbilledInterventions.length > 0;

    return (
        <div className="space-y-6">
            {/* Page Header matching site layout */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => router.back()}
                        className="h-10 w-10 rounded-xl border-gray-200 bg-white shrink-0"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                            Encaisser Paiement
                        </h1>
                        <p className="text-sm text-gray-500">
                            Réglez une facture en attente ou facturez &amp; encaissez directement une intervention terminée.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href="/secretaire/facture">
                        <Button variant="outline" className="h-10 px-4 rounded-xl border-gray-200 font-semibold gap-2 text-xs">
                            <FileText className="h-4 w-4" /> Toutes les factures
                        </Button>
                    </Link>
                    <Link href="/secretaire/paiement">
                        <Button variant="outline" className="h-10 px-4 rounded-xl border-gray-200 font-semibold gap-2 text-xs">
                            <Banknote className="h-4 w-4" /> Historique paiements
                        </Button>
                    </Link>
                </div>
            </div>

            {!hasAnythingToCollect ? (
                <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-10 text-center space-y-4">
                    <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                        <CheckCircle className="h-8 w-8" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">Tout est à jour</h3>
                        <p className="text-xs text-gray-500 mt-1">
                            Aucune facture en attente ni aucune intervention terminée non facturée.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        <Link href="/secretaire/facture/nouveau">
                            <Button className="h-10 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-semibold gap-2">
                                <Plus className="h-4 w-4" /> Nouvelle Facture
                            </Button>
                        </Link>
                        <Link href="/secretaire">
                            <Button variant="outline" className="h-10 px-4 rounded-xl text-xs font-semibold">
                                Tableau de bord
                            </Button>
                        </Link>
                    </div>
                </div>
            ) : (
                <form noValidate onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    {/* Left 2 columns: Dossier Selection */}
                    <div className="lg:col-span-2 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">
                                    Dossiers à encaisser *
                                </h2>
                                <p className="text-xs text-gray-500">
                                    {invoices.length} facture(s) en attente • {unbilledInterventions.length} intervention(s) terminée(s)
                                </p>
                            </div>
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                <Input
                                    placeholder="Rechercher client, N°, plaque..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-8 h-10 text-xs rounded-xl bg-gray-50/70 border-gray-200"
                                />
                            </div>
                        </div>

                        <div className={`space-y-5 ${errors.target ? "p-2 rounded-xl ring-1 ring-rose-500" : ""}`}>
                            {filteredInvoices.length > 0 && (
                                <div className="space-y-2.5">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                        Factures en attente / retard ({filteredInvoices.length})
                                    </div>
                                    <div className="grid gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                                        {filteredInvoices.map((inv) => {
                                            const isSelected = selectedTarget === `inv:${inv.id}`;
                                            const code = inv.customId || inv.id;
                                            return (
                                                <button
                                                    key={inv.id}
                                                    type="button"
                                                    onClick={() => handleSelectInvoice(inv)}
                                                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                                        isSelected
                                                            ? "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500"
                                                            : "bg-gray-50/50 border-gray-200/80 hover:bg-white hover:border-gray-300"
                                                    }`}
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold text-gray-900">{code}</span>
                                                            <span
                                                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                                                    inv.status === "En retard"
                                                                        ? "bg-rose-100 text-rose-700"
                                                                        : "bg-amber-100 text-amber-700"
                                                                }`}
                                                            >
                                                                {inv.status}
                                                            </span>
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 truncate mt-1">
                                                            {inv.intervention?.client?.name}
                                                        </div>
                                                        <div className="text-xs text-gray-500 truncate">
                                                            {inv.intervention?.vehicle?.brand} {inv.intervention?.vehicle?.model} ({inv.intervention?.vehicle?.plate})
                                                        </div>
                                                    </div>
                                                    <div className="text-base font-bold text-gray-900 tabular-nums shrink-0">
                                                        {inv.amount.toLocaleString("fr-FR")} F CFA
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {filteredInterventions.length > 0 && (
                                <div className="space-y-2.5">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                        Interventions terminées à facturer &amp; encaisser ({filteredInterventions.length})
                                    </div>
                                    <div className="grid gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                                        {filteredInterventions.map((int) => {
                                            const isSelected = selectedTarget === `int:${int.id}`;
                                            const code = int.customId || int.id.slice(0, 8);
                                            return (
                                                <button
                                                    key={int.id}
                                                    type="button"
                                                    onClick={() => handleSelectIntervention(int)}
                                                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                                        isSelected
                                                            ? "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500"
                                                            : "bg-gray-50/50 border-gray-200/80 hover:bg-white hover:border-gray-300"
                                                    }`}
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold text-gray-900">{code}</span>
                                                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                                                                Terminé • Non facturée
                                                            </span>
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 truncate mt-1">
                                                            {int.client?.name}
                                                        </div>
                                                        <div className="text-xs text-gray-500 truncate">
                                                            {int.vehicle?.brand} {int.vehicle?.model} ({int.vehicle?.plate}) — {int.type}
                                                        </div>
                                                    </div>
                                                    <div className="text-base font-bold text-gray-900 tabular-nums shrink-0">
                                                        {Number(int.cost || 0).toLocaleString("fr-FR")} F CFA
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {filteredInvoices.length === 0 && filteredInterventions.length === 0 && (
                                <p className="text-xs text-gray-400 text-center py-8">
                                    Aucun dossier trouvé pour &ldquo;{searchQuery}&rdquo;.
                                </p>
                            )}
                        </div>
                        <FieldError message={errors.target} />
                    </div>

                    {/* Right column: Payment Summary, Logos & Validation */}
                    <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-6 space-y-5 lg:sticky lg:top-20">
                        <h3 className="text-base font-bold text-gray-900">Règlement</h3>

                        {selectedInvoice && (
                            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-semibold text-emerald-700">Montant TTC</span>
                                    <span className="text-xl font-bold text-emerald-900 tabular-nums">
                                        {selectedInvoice.amount.toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-xs border-t border-emerald-200/70 pt-2">
                                    <span className="text-emerald-700 font-medium">Client</span>
                                    <span className="font-bold text-emerald-900">
                                        {selectedInvoice.intervention?.client?.name}
                                    </span>
                                </div>
                            </div>
                        )}

                        {selectedIntervention && (
                            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-3">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-emerald-700 font-medium truncate pr-2">
                                        {selectedIntervention.client?.name}
                                    </span>
                                    <span className="font-bold text-emerald-900 shrink-0">
                                        {selectedIntervention.customId || selectedIntervention.id.slice(0, 8)}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-emerald-800">Montant TTC (F CFA) *</label>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={customAmount}
                                        onChange={(e) => {
                                            setCustomAmount(e.target.value);
                                            if (errors.amount) setErrors({ ...errors, amount: undefined });
                                        }}
                                        className={`h-10 rounded-xl bg-white border-emerald-300 font-bold ${errorInputClass(errors.amount)}`}
                                    />
                                    <FieldError message={errors.amount} />
                                </div>
                            </div>
                        )}

                        {!selectedInvoice && !selectedIntervention && (
                            <div className="p-4 rounded-xl bg-gray-50 border border-dashed border-gray-200 text-xs text-gray-500 text-center">
                                Sélectionnez un dossier à gauche pour afficher le montant.
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-600">Mode de règlement</label>
                            <PaymentMethodSelector value={method} onChange={setMethod} columns={2} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Date et heure d&apos;encaissement *</label>
                            <Input
                                name="date"
                                type="datetime-local"
                                value={date}
                                onChange={(e) => {
                                    setDate(e.target.value);
                                    if (errors.date) setErrors({ ...errors, date: undefined });
                                }}
                                className={`h-11 rounded-xl bg-gray-50/70 border-gray-200 ${errorInputClass(errors.date)}`}
                            />
                            <FieldError message={errors.date} />
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 cursor-pointer"
                        >
                            {isLoading ? (
                                <Loader className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    <Banknote className="h-4 w-4" />{" "}
                                    {selectedIntervention ? "Facturer & Encaisser" : "Valider le Paiement"}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            )}

            {/* Payment History Section */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-gray-900">
                            Historique des derniers encaissements ({recentPayments.length})
                        </h3>
                        <p className="text-xs text-gray-500">
                            Traçabilité horodatée des règlements enregistrés.
                        </p>
                    </div>
                    <Link href="/secretaire/paiement" className="text-xs font-semibold text-primary hover:underline">
                        Voir tout l&apos;historique
                    </Link>
                </div>

                {recentPayments.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-400">
                        Aucun encaissement enregistré pour le moment.
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {recentPayments.map((pay) => {
                            const code = pay.customId || pay.id;
                            return (
                                <div
                                    key={pay.id}
                                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/60 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-bold text-gray-900">{code}</span>
                                            <span className="text-sm font-semibold text-gray-900 truncate">
                                                {pay.intervention?.client?.name}
                                            </span>
                                            <PaymentMethodBadge method={pay.method} />
                                        </div>
                                        <div className="text-xs text-gray-500 mt-0.5">
                                            {pay.intervention?.vehicle?.brand} {pay.intervention?.vehicle?.model} •{" "}
                                            {new Date(pay.date).toLocaleString("fr-FR", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                        <span className="text-sm font-bold text-emerald-600 tabular-nums">
                                            +{Number(pay.amount || 0).toLocaleString("fr-FR")} F CFA
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title="Télécharger facture acquittée PDF"
                                            onClick={() =>
                                                generateInvoicePdf({
                                                    documentTitle: "FACTURE ACQUITTÉE",
                                                    documentNumber: code,
                                                    issueDate: pay.date,
                                                    interventionStatus: pay.intervention?.status,
                                                    paymentStatus: "Payée",
                                                    paymentMethod: pay.method || null,
                                                    client: {
                                                        name: pay.intervention?.client?.name || "Client",
                                                        phone: pay.intervention?.client?.phone,
                                                        email: pay.intervention?.client?.email,
                                                        address: pay.intervention?.client?.address,
                                                        city: pay.intervention?.client?.city,
                                                    },
                                                    vehicle: pay.intervention?.vehicle
                                                        ? {
                                                              brand: pay.intervention.vehicle.brand,
                                                              model: pay.intervention.vehicle.model,
                                                              plate: pay.intervention.vehicle.plate,
                                                              year: pay.intervention.vehicle.year,
                                                              mileage: pay.intervention.vehicle.mileage,
                                                          }
                                                        : null,
                                                    lines: [
                                                        {
                                                            description: pay.intervention?.type || "Prestation atelier",
                                                            category: "Prestation",
                                                            quantity: 1,
                                                            unitPriceHT: (pay.amount || 0) / 1.2,
                                                        },
                                                    ],
                                                    totalAmount: pay.amount || 0,
                                                    notes: pay.intervention?.symptoms,
                                                })
                                            }
                                            className="h-8 w-8 rounded-lg text-gray-400 hover:text-gray-900"
                                        >
                                            <Printer className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Erreur d'encaissement"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
