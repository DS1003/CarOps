"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, FileText, Plus, Trash } from "reicon-react";
import { FieldError } from "@/components/ui/field-error";
import { errorInputClass } from "@/lib/form-validation";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface InvoiceLine {
    description: string;
    qty: number;
    unitPrice: number;
}

export default function NouvelleFacturePage() {
    const router = useRouter();
    const [lines, setLines] = useState<InvoiceLine[]>([
        { description: "", qty: 1, unitPrice: 0 },
    ]);
    const [lineErrors, setLineErrors] = useState<Record<number, string>>({});

    const addLine = () => setLines([...lines, { description: "", qty: 1, unitPrice: 0 }]);
    const removeLine = (index: number) => {
        if (lines.length === 1) return;
        setLines(lines.filter((_, i) => i !== index));
    };
    const updateLine = (index: number, field: keyof InvoiceLine, value: string | number) => {
        setLines(lines.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
        if (field === "description" && lineErrors[index]) {
            const next = { ...lineErrors };
            delete next[index];
            setLineErrors(next);
        }
    };

    const totalHT = lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    const tva = totalHT * 0.2;
    const totalTTC = totalHT + tva;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const nextErrors: Record<number, string> = {};
        lines.forEach((l, i) => {
            if (!l.description.trim()) nextErrors[i] = "La désignation est requise.";
        });
        setLineErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        router.push("/secretaire/facture/nouveau");
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
            <div className="flex items-center gap-3">
                <Link href="/admin/facture">
                    <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">Nouvelle Facture</h1>
                    <p className="text-sm text-gray-500">Préparez les lignes de facturation ou liez une intervention.</p>
                </div>
            </div>

            <form noValidate onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                    <div className="px-6 py-4 bg-gray-50/60 border-b border-gray-100">
                        <h2 className="text-base font-bold text-gray-900">Lignes de facturation</h2>
                    </div>
                    <div className="p-5 sm:p-6 space-y-4">
                        {lines.map((line, i) => (
                            <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start pb-4 border-b border-gray-100 last:border-0">
                                <div className="sm:col-span-6 space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Désignation *</label>
                                    <Input
                                        placeholder="Description des travaux"
                                        value={line.description}
                                        onChange={(e) => updateLine(i, "description", e.target.value)}
                                        className={`h-11 rounded-xl border-gray-200 ${errorInputClass(lineErrors[i])}`}
                                    />
                                    <FieldError message={lineErrors[i]} />
                                </div>
                                <div className="sm:col-span-2 space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Qté</label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={line.qty}
                                        onChange={(e) => updateLine(i, "qty", Number(e.target.value) || 1)}
                                        className="h-11 rounded-xl border-gray-200"
                                    />
                                </div>
                                <div className="sm:col-span-3 space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">P.U (F CFA)</label>
                                    <Input
                                        type="number"
                                        step="1"
                                        min="0"
                                        value={line.unitPrice}
                                        onChange={(e) => updateLine(i, "unitPrice", Number(e.target.value) || 0)}
                                        className="h-11 rounded-xl border-gray-200"
                                    />
                                </div>
                                <div className="sm:col-span-1 flex justify-end">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeLine(i)}
                                        className="h-11 w-11 text-gray-400 hover:text-rose-600 rounded-xl"
                                    >
                                        <Trash className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={addLine}
                            className="w-full h-11 border-dashed rounded-xl gap-2 text-gray-600 font-semibold"
                        >
                            <Plus className="h-4 w-4" /> Ajouter une ligne
                        </Button>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Récapitulatif</h3>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Total HT</span>
                            <span className="font-semibold text-gray-900">{Math.round(totalHT).toLocaleString("fr-FR")} F CFA</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">TVA (20%)</span>
                            <span className="font-semibold text-gray-900">{Math.round(tva).toLocaleString("fr-FR")} F CFA</span>
                        </div>
                        <div className="pt-4 border-t border-gray-100 flex justify-between items-baseline">
                            <span className="text-gray-900 font-bold text-sm">Total TTC</span>
                            <span className="text-2xl font-bold text-primary">{Math.round(totalTTC).toLocaleString("fr-FR")} F CFA</span>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-12 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                    >
                        <FileText className="h-4 w-4" /> Continuer vers l&apos;édition
                    </Button>
                </div>
            </form>
        </div>
    );
}
