"use client";

import { useState, useMemo } from "react";
import {
    Plus,
    Search,
    Banknote,
    Download,
    Calendar,
    CheckCircle,
    ChartTrend,
    Printer,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaymentMethodBadge } from "@/components/ui/payment-method-selector";
import Link from "next/link";
import { generateInvoicePdf } from "@/lib/pdf-invoice";

export function PaymentList({ initialPayments }: { initialPayments: any[] }) {
    const [searchTerm, setSearchTerm] = useState("");
    const [methodFilter, setMethodFilter] = useState("ALL");

    const methods = useMemo(() => {
        const list = Array.from(
            new Set(initialPayments.map((p) => p.method || "Non spécifié"))
        );
        return ["ALL", ...list];
    }, [initialPayments]);

    const filteredPayments = initialPayments.filter((inv) => {
        const q = searchTerm.toLowerCase();
        const code = inv.customId || inv.id;
        const clientName = inv.intervention?.client?.name || "";
        const matchesSearch =
            code.toLowerCase().includes(q) ||
            clientName.toLowerCase().includes(q);
        const methodLabel = inv.method || "Non spécifié";
        const matchesMethod = methodFilter === "ALL" || methodLabel === methodFilter;
        return matchesSearch && matchesMethod;
    });

    const totalEncaisse = filteredPayments.reduce((s, i) => s + i.amount, 0);
    const avgTicket = filteredPayments.length > 0 ? totalEncaisse / filteredPayments.length : 0;

    const handlePrintReceipt = async (inv: any) => {
        const code = inv.customId || inv.id;
        await generateInvoicePdf({
            documentTitle: "FACTURE ACQUITTÉE",
            documentNumber: code,
            issueDate: inv.date,
            interventionStatus: inv.intervention?.status,
            paymentStatus: "Payée",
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
            lines: [
                {
                    description: inv.intervention?.type || "Prestation atelier",
                    category: "Prestation",
                    quantity: 1,
                    unitPriceHT: (inv.amount || 0) / 1.2,
                },
            ],
            totalAmount: inv.amount || 0,
            notes: inv.intervention?.symptoms,
        });
    };

    const handleExportCsv = () => {
        const header = ["N° Transaction", "Client", "Date", "Méthode", "Montant (F CFA)"];
        const rows = filteredPayments.map((inv) => [
            inv.customId || inv.id,
            inv.intervention?.client?.name || "",
            new Date(inv.date).toLocaleDateString("fr-FR"),
            inv.method || "Non spécifié",
            inv.amount.toFixed(2),
        ]);
        const csv = [header, ...rows]
            .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
            .join("\n");
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `paiements-rv69-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6 max-w-[1400px] mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Paiements</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Historique des règlements clients encaissés ({filteredPayments.length}).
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
                    <Link href="/secretaire/paiement/nouveau">
                        <Button className="h-11 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2 font-semibold px-5 shadow-sm">
                            <Plus className="h-4 w-4" /> Encaisser Règlement
                        </Button>
                    </Link>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-gray-500">Total Encaissé</p>
                        <h3 className="text-2xl font-bold text-gray-900 mt-1">
                            {totalEncaisse.toLocaleString("fr-FR")} F CFA
                        </h3>
                    </div>
                    <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <Banknote className="h-5 w-5" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-gray-500">Transactions</p>
                        <h3 className="text-2xl font-bold text-gray-900 mt-1">{filteredPayments.length}</h3>
                    </div>
                    <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <CheckCircle className="h-5 w-5" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-gray-500">Panier Moyen</p>
                        <h3 className="text-2xl font-bold text-gray-900 mt-1">
                            {Math.round(avgTicket).toLocaleString("fr-FR")} F CFA
                        </h3>
                    </div>
                    <div className="h-11 w-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                        <ChartTrend className="h-5 w-5" />
                    </div>
                </div>
            </div>

            {/* Search & Method Filter */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row gap-3 lg:items-center">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Rechercher par client ou N° facture..."
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    {methods.map((m) => (
                        <button
                            key={m}
                            onClick={() => setMethodFilter(m)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                methodFilter === m
                                    ? "bg-gray-900 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {m === "ALL" ? "Toutes méthodes" : m}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table / Cards */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                {filteredPayments.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <Banknote className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-900">Aucun paiement trouvé</p>
                        <p className="text-xs text-gray-500 mt-1">Aucun règlement ne correspond à vos critères.</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile Cards */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {filteredPayments.map((inv) => {
                                const code = inv.customId || inv.id;
                                return (
                                    <div key={inv.id} className="p-4 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Banknote className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-gray-900 truncate">
                                                    {inv.intervention?.client?.name}
                                                </div>
                                                <div className="text-xs text-gray-400">
                                                    {code} •{" "}
                                                    {new Date(inv.date).toLocaleString("fr-FR", {
                                                        dateStyle: "short",
                                                        timeStyle: "short",
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <div className="text-right">
                                                <div className="text-sm font-bold text-emerald-600">
                                                    +{inv.amount.toLocaleString("fr-FR")} F CFA
                                                </div>
                                                <div className="text-[11px] font-medium text-gray-400">
                                                    {inv.method || "—"}
                                                </div>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handlePrintReceipt(inv)}
                                                aria-label="Télécharger facture acquittée PDF"
                                                title="Télécharger facture acquittée PDF"
                                                className="h-10 w-10 rounded-xl text-gray-400 hover:text-gray-900"
                                            >
                                                <Printer className="h-4 w-4" />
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
                                        <th className="py-4 px-4 lg:px-6 text-left text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Transaction</th>
                                        <th className="py-4 px-4 lg:px-6 text-left text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Client</th>
                                        <th className="hidden lg:table-cell py-4 px-6 text-left text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Date</th>
                                        <th className="py-4 px-4 lg:px-6 text-left text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Méthode</th>
                                        <th className="py-4 px-4 lg:px-6 text-right text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Montant</th>
                                        <th className="py-4 px-4 lg:px-6 text-right text-[11px] font-semibold uppercase text-gray-500 tracking-wider">Reçu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredPayments.map((inv) => {
                                        const code = inv.customId || inv.id;
                                        return (
                                            <tr key={inv.id} className="hover:bg-gray-50/60 transition-colors">
                                                <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                                            <Banknote className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <span className="font-bold text-sm text-gray-900">{code}</span>
                                                            <div className="lg:hidden text-[11px] text-gray-400">
                                                                {new Date(inv.date).toLocaleDateString("fr-FR")}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4 lg:px-6 text-sm font-semibold text-gray-900">
                                                    {inv.intervention?.client?.name}
                                                </td>
                                                <td className="hidden lg:table-cell py-4 px-6 text-xs font-medium text-gray-500 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Calendar className="h-3.5 w-3.5 text-gray-400" />
                                                        {new Date(inv.date).toLocaleString("fr-FR", {
                                                            dateStyle: "short",
                                                            timeStyle: "short",
                                                        })}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                                                    <PaymentMethodBadge method={inv.method} />
                                                </td>
                                                <td className="py-4 px-4 lg:px-6 text-right text-sm lg:text-base font-bold text-emerald-600 tabular-nums whitespace-nowrap">
                                                    +{inv.amount.toLocaleString("fr-FR")} F CFA
                                                </td>
                                                <td className="py-4 px-4 lg:px-6 text-right whitespace-nowrap">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handlePrintReceipt(inv)}
                                                        aria-label="Télécharger facture acquittée PDF"
                                                        title="Télécharger facture acquittée PDF"
                                                        className="h-10 w-10 lg:h-8 lg:w-8 rounded-lg text-gray-400 hover:text-gray-900"
                                                    >
                                                        <Printer className="h-4 w-4" />
                                                    </Button>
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
        </div>
    );
}
