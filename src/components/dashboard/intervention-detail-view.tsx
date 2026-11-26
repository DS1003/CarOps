"use client";

import { useState } from "react";
import {
    Car,
    CheckCircle,
    Printer,
    ArrowLeft,
    Loader,
    Banknote,
    FileText,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { PaymentMethodSelector } from "@/components/ui/payment-method-selector";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateIntervention } from "@/app/actions/interventions";
import { createInvoice, updateInvoiceStatus } from "@/app/actions/invoices";
import { generateInvoicePdf } from "@/lib/pdf-invoice";

const STATUS_STYLE: Record<string, string> = {
    "Terminé": "bg-emerald-50 text-emerald-700 border-emerald-200",
    "En cours": "bg-blue-50 text-blue-700 border-blue-200",
    "En attente": "bg-amber-50 text-amber-700 border-amber-200",
    "Facturée": "bg-purple-50 text-purple-700 border-purple-200",
};

const PAYMENT_METHODS = ["Espèces", "Wave", "Orange Money", "CB", "Virement", "Chèque"];

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function InterventionDetailView({ intervention }: { intervention: any }) {
    const router = useRouter();
    const [status, setStatus] = useState(intervention.status);
    const [invoice, setInvoice] = useState<any | null>(intervention.invoice || null);
    const [updating, setUpdating] = useState(false);

    // Billing / Payment Modal state
    const [billModalOpen, setBillModalOpen] = useState(false);
    const [billAmount, setBillAmount] = useState<string>(String(intervention.cost || 0));
    const [billMode, setBillMode] = useState<"Payée" | "En attente">("Payée");
    const [payMethod, setPayMethod] = useState("Espèces");
    const [payDate, setPayDate] = useState(() => getDefaultDateTimeLocal());
    const [submittingBill, setSubmittingBill] = useState(false);

    const client = intervention.client;
    const vehicle = intervention.vehicle;
    const code = invoice?.customId || intervention.customId || `INT-${intervention.id.slice(0, 6).toUpperCase()}`;
    const paymentStatus = invoice?.status || "Non facturée";

    const servicesList: string[] = Array.isArray(intervention.services)
        ? intervention.services
        : intervention.type
          ? [intervention.type]
          : [];
    const productsList: Array<{ name: string; price: number; quantity: number }> = Array.isArray(
        intervention.products
    )
        ? intervention.products
        : [];

    const handleStatusChange = async (newStatus: string) => {
        setUpdating(true);
        const payload: any = { status: newStatus };
        if (newStatus === "Terminé") {
            payload.dateOut = new Date().toISOString();
        }
        const res = await updateIntervention(intervention.id, payload);
        if (res.success) {
            setStatus(newStatus);
            router.refresh();
        } else {
            alert(res.error || "Erreur lors de la mise à jour");
        }
        setUpdating(false);
    };

    const handleConfirmBillOrPay = async () => {
        setSubmittingBill(true);
        if (!invoice) {
            const amt = Math.max(0, Number(billAmount) || 0);
            const res = await createInvoice({
                interventionId: intervention.id,
                amount: amt,
                status: billMode,
                method: billMode === "Payée" ? payMethod : null,
                date: payDate,
            });
            setSubmittingBill(false);
            if (res.success && res.data) {
                setInvoice(res.data);
                setStatus("Facturée");
                setBillModalOpen(false);
                router.refresh();
            } else {
                alert(res.error || "Erreur lors de la facturation");
            }
        } else {
            const res = await updateInvoiceStatus(invoice.id, "Payée", {
                method: payMethod,
                date: payDate,
            });
            setSubmittingBill(false);
            if (res.success) {
                setInvoice({ ...invoice, status: "Payée", method: payMethod, date: payDate });
                setStatus("Facturée");
                setBillModalOpen(false);
                router.refresh();
            } else {
                alert(res.error || "Erreur lors de l'encaissement");
            }
        }
    };

    const handlePrint = async () => {
        const lines = [
            ...servicesList.map((s) => ({
                description: s,
                category: "Prestation",
                quantity: 1,
                unitPriceHT: 0,
            })),
            ...productsList.map((p) => ({
                description: p.name,
                category: "Pièce",
                quantity: p.quantity,
                unitPriceHT: p.price / 1.2,
            })),
        ];

        await generateInvoicePdf({
            documentTitle: invoice
                ? paymentStatus === "Payée"
                    ? "FACTURE ACQUITTÉE"
                    : "FACTURE CLIENT"
                : "FACTURE / ORDRE DE RÉPARATION",
            documentNumber: code,
            issueDate: invoice?.date || intervention.dateIn,
            interventionStatus: status,
            paymentStatus,
            paymentMethod: invoice?.method || null,
            client: {
                name: client.name,
                phone: client.phone,
                email: client.email,
                address: client.address,
                city: client.city,
            },
            vehicle: {
                brand: vehicle.brand,
                model: vehicle.model,
                plate: vehicle.plate,
                year: vehicle.year,
                mileage: vehicle.mileage,
            },
            lines,
            totalAmount: invoice?.amount ?? intervention.cost ?? 0,
            notes: intervention.symptoms,
        });
    };

    return (
        <div className="space-y-6 pb-16 p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link href="/admin/intervention">
                        <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                                Intervention {code}
                            </h1>
                            <span
                                className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                    STATUS_STYLE[status] || "bg-gray-50 text-gray-700 border-gray-200"
                                }`}
                            >
                                {status}
                            </span>
                            <span
                                className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                    paymentStatus === "Payée"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : paymentStatus === "En attente"
                                          ? "bg-amber-50 text-amber-700 border-amber-200"
                                          : paymentStatus === "En retard"
                                            ? "bg-rose-50 text-rose-700 border-rose-200"
                                            : "bg-gray-100 text-gray-600 border-gray-200"
                                }`}
                            >
                                Paiement : {paymentStatus}
                                {invoice?.method && paymentStatus === "Payée" ? ` (${invoice.method})` : ""}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Créée le{" "}
                            {new Date(intervention.dateIn).toLocaleString("fr-FR", {
                                dateStyle: "short",
                                timeStyle: "short",
                            })}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        onClick={handlePrint}
                        className="h-10 px-4 rounded-xl border-gray-200 gap-2 font-semibold"
                    >
                        <Printer className="h-4 w-4" /> Imprimer
                    </Button>
                    {status === "En attente" && (
                        <Button
                            disabled={updating}
                            onClick={() => handleStatusChange("En cours")}
                            className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2"
                        >
                            {updating ? <Loader className="h-4 w-4 animate-spin" /> : "Démarrer"}
                        </Button>
                    )}
                    {status !== "Terminé" && status !== "Facturée" && (
                        <Button
                            disabled={updating}
                            onClick={() => handleStatusChange("Terminé")}
                            className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2"
                        >
                            {updating ? (
                                <Loader className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    <CheckCircle className="h-4 w-4" /> Terminer
                                </>
                            )}
                        </Button>
                    )}
                    {!invoice && status === "Terminé" && (
                        <Button
                            type="button"
                            onClick={() => {
                                setBillAmount(String(intervention.cost || 0));
                                setBillMode("Payée");
                                setBillModalOpen(true);
                            }}
                            className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 cursor-pointer"
                        >
                            <FileText className="h-4 w-4" /> Facturer / Encaisser
                        </Button>
                    )}
                    {invoice && invoice.status !== "Payée" && (
                        <Button
                            type="button"
                            onClick={() => setBillModalOpen(true)}
                            className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 cursor-pointer"
                        >
                            <Banknote className="h-4 w-4" /> Encaisser ({Number(invoice.amount).toLocaleString("fr-FR")} F CFA)
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                        <div className="flex items-center gap-3.5 mb-5">
                            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-base font-bold shrink-0">
                                {client.name[0]}
                            </div>
                            <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Client</div>
                                <h3 className="text-base font-bold text-gray-900 truncate">{client.name}</h3>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm py-2.5 border-b border-gray-100">
                                <span className="text-gray-500 font-medium">Téléphone</span>
                                <span className="text-gray-900 font-semibold">{client.phone}</span>
                            </div>
                            <Link href={`/admin/client/${client.id}`} className="block pt-1">
                                <Button variant="outline" className="w-full h-10 rounded-xl font-semibold text-xs">
                                    Voir profil complet
                                </Button>
                            </Link>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                        <div className="flex items-center gap-3.5 mb-5">
                            <div className="h-12 w-12 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                                <Car className="h-6 w-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Véhicule</div>
                                <h3 className="text-base font-bold text-gray-900 truncate">
                                    {vehicle.brand} {vehicle.model}
                                </h3>
                                <div className="text-xs font-bold text-primary mt-0.5">{vehicle.plate}</div>
                            </div>
                        </div>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between py-2 border-b border-gray-100">
                                <span className="text-gray-500 font-medium">Année</span>
                                <span className="text-gray-900 font-semibold">{vehicle.year}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-gray-500 font-medium">Kilométrage</span>
                                <span className="text-gray-900 font-semibold">{vehicle.mileage?.toLocaleString()} km</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                            Symptômes Client
                        </h3>
                        <p className="text-sm text-gray-900 font-medium leading-relaxed bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                            &ldquo;{intervention.symptoms}&rdquo;
                        </p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h2 className="text-base font-bold text-gray-900">Services & Pièces</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50/70 border-b border-gray-100">
                                        <th className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Description
                                        </th>
                                        <th className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Prix
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {servicesList.length === 0 && productsList.length === 0 ? (
                                        <tr>
                                            <td colSpan={2} className="px-6 py-8 text-center text-gray-400 italic">
                                                Aucun article détaillé pour le moment.
                                            </td>
                                        </tr>
                                    ) : (
                                        <>
                                            {servicesList.map((s, idx) => (
                                                <tr key={`s-${idx}`}>
                                                    <td className="px-6 py-3.5 font-medium text-gray-900">
                                                        Prestation : {s}
                                                    </td>
                                                    <td className="px-6 py-3.5 text-right text-gray-500">Inclus</td>
                                                </tr>
                                            ))}
                                            {productsList.map((p, idx) => (
                                                <tr key={`p-${idx}`}>
                                                    <td className="px-6 py-3.5 font-medium text-gray-900">
                                                        {p.name} <span className="text-gray-400">× {p.quantity}</span>
                                                    </td>
                                                    <td className="px-6 py-3.5 text-right font-semibold text-gray-900">
                                                        {(p.price * p.quantity).toLocaleString("fr-FR")} F CFA
                                                    </td>
                                                </tr>
                                            ))}
                                        </>
                                    )}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-gray-900 text-white">
                                        <td className="px-6 py-4 text-xs font-bold uppercase tracking-wider">
                                            Coût estimé total (HT)
                                        </td>
                                        <td className="px-6 py-4 text-right text-xl font-bold">
                                            {(invoice?.amount ?? intervention.cost ?? 0).toLocaleString("fr-FR")} F CFA
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Chronologie & Historique */}
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-4">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                            Chronologie &amp; Historique
                        </h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex items-center justify-between py-2 border-b border-gray-100">
                                <span className="text-gray-600 font-medium">Entrée véhicule / Ouverture</span>
                                <span className="font-semibold text-gray-900 tabular-nums">
                                    {new Date(intervention.dateIn).toLocaleString("fr-FR", {
                                        dateStyle: "short",
                                        timeStyle: "short",
                                    })}
                                </span>
                            </div>
                            {intervention.dateOut && (
                                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                                    <span className="text-gray-600 font-medium">Fin des travaux</span>
                                    <span className="font-semibold text-gray-900 tabular-nums">
                                        {new Date(intervention.dateOut).toLocaleString("fr-FR", {
                                            dateStyle: "short",
                                            timeStyle: "short",
                                        })}
                                    </span>
                                </div>
                            )}
                            {invoice && (
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-gray-600 font-medium">
                                        Facture {invoice.customId || ""} ({invoice.status}
                                        {invoice.method ? ` • ${invoice.method}` : ""})
                                    </span>
                                    <span className="font-semibold text-gray-900 tabular-nums">
                                        {new Date(invoice.date).toLocaleString("fr-FR", {
                                            dateStyle: "short",
                                            timeStyle: "short",
                                        })}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Facturation / Encaissement Modal */}
            <Dialog
                isOpen={billModalOpen}
                onClose={() => !submittingBill && setBillModalOpen(false)}
                title={invoice ? "Encaisser la facture" : "Facturer l'intervention"}
                description={`${code} — ${client.name} (${vehicle.brand} ${vehicle.model})`}
            >
                <div className="space-y-4">
                    {!invoice ? (
                        <>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Montant TTC (F CFA)</label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={billAmount}
                                    onChange={(e) => setBillAmount(e.target.value)}
                                    className="h-11 rounded-xl bg-gray-50/70 border-gray-200 font-bold"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-gray-600">Action</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setBillMode("Payée")}
                                        className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                            billMode === "Payée"
                                                ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        Facturer & Encaisser
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBillMode("En attente")}
                                        className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                            billMode === "En attente"
                                                ? "bg-amber-50 border-amber-400 text-amber-800"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        Émettre (En attente)
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between">
                            <span className="text-xs font-semibold text-emerald-700">Montant TTC à encaisser</span>
                            <span className="text-xl font-bold text-emerald-900 tabular-nums">
                                {Number(invoice.amount).toLocaleString("fr-FR")} F CFA
                            </span>
                        </div>
                    )}

                    {(invoice || billMode === "Payée") && (
                        <>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-gray-600">Mode de règlement</label>
                                <PaymentMethodSelector value={payMethod} onChange={setPayMethod} columns={2} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Date et heure</label>
                                <Input
                                    type="datetime-local"
                                    value={payDate}
                                    onChange={(e) => setPayDate(e.target.value)}
                                    className="h-10 rounded-xl bg-gray-50/70 border-gray-200"
                                />
                            </div>
                        </>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={submittingBill}
                            onClick={() => setBillModalOpen(false)}
                            className="h-10 rounded-xl"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            disabled={submittingBill}
                            onClick={handleConfirmBillOrPay}
                            className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                        >
                            {submittingBill ? (
                                <Loader className="h-4 w-4 animate-spin" />
                            ) : invoice || billMode === "Payée" ? (
                                "Valider l'encaissement"
                            ) : (
                                "Émettre la facture"
                            )}
                        </Button>
                    </div>
                </div>
            </Dialog>
        </div>
    );
}
