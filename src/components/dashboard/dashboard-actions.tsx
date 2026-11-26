"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Filter, FileText, Check, Refresh } from "reicon-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { DashboardPeriod } from "@/app/actions/dashboard";

interface DashboardActionsProps {
    period?: DashboardPeriod;
    data: {
        stats: any[];
        recentInterventions: any[];
    };
}

declare module "jspdf" {
    interface jsPDF {
        autoTable: (options: any) => jsPDF;
    }
}

const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
    { value: "today", label: "Aujourd'hui" },
    { value: "week", label: "Cette semaine" },
    { value: "month", label: "Ce mois" },
    { value: "quarter", label: "Ce trimestre" },
    { value: "year", label: "Cette année" },
    { value: "all", label: "Tout l'historique" },
];

export function DashboardActions({ period = "month", data }: DashboardActionsProps) {
    const router = useRouter();
    const [refreshing, setRefreshing] = useState(false);
    const currentLabel =
        PERIOD_OPTIONS.find((p) => p.value === period)?.label || "Ce mois";

    useEffect(() => {
        const interval = setInterval(() => {
            router.refresh();
        }, 30000);
        return () => clearInterval(interval);
    }, [router]);

    const handleManualRefresh = () => {
        setRefreshing(true);
        router.refresh();
        setTimeout(() => setRefreshing(false), 600);
    };

    const handlePeriodChange = (nextPeriod: DashboardPeriod) => {
        router.push(`/admin?period=${nextPeriod}`);
        router.refresh();
    };

    const handleExportPDF = () => {
        const doc = new jsPDF();

        doc.setFillColor(17, 24, 39);
        doc.rect(0, 0, 210, 40, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("RV 69", 20, 24);

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text("RAPPORT D'ACTIVITE AUTOMOBILE", 20, 31);

        doc.text(`Genere le: ${new Date().toLocaleDateString("fr-FR")}`, 148, 24);
        doc.text(`Periode: ${currentLabel.toUpperCase()}`, 148, 31);

        doc.setTextColor(17, 24, 39);
        doc.setFontSize(13);
        doc.setFont("helvetica", "bold");
        doc.text("RESUME DES PERFORMANCES", 20, 54);

        let yPos = 64;
        data.stats.forEach((stat) => {
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text(`${stat.label}:`, 20, yPos);
            doc.setFont("helvetica", "normal");
            doc.text(String(stat.value), 80, yPos);
            yPos += 8;
        });

        doc.setFontSize(13);
        doc.setFont("helvetica", "bold");
        doc.text("INTERVENTIONS RECENTES", 20, yPos + 10);

        const tableColumn = ["ID", "Client", "Vehicule", "Date", "Montant", "Statut"];
        const tableRows = data.recentInterventions.map((int) => [
            int.customId || int.id.slice(0, 8),
            int.client,
            int.vehicle,
            new Date(int.date).toLocaleDateString("fr-FR"),
            `${int.cost} F CFA`,
            int.status,
        ]);

        autoTable(doc, {
            startY: yPos + 15,
            head: [tableColumn],
            body: tableRows,
            theme: "grid",
            headStyles: { fillColor: [227, 27, 35], textColor: 255, fontStyle: "bold" },
            alternateRowStyles: { fillColor: [249, 250, 251] },
            margin: { left: 20, right: 20 },
            styles: { fontSize: 9, cellPadding: 4 },
        });

        doc.save(
            `Rapport_RV69_${period}_${new Date().toISOString().split("T")[0]}.pdf`
        );
    };

    return (
        <div className="flex flex-wrap items-center gap-2.5">
            <Button
                type="button"
                variant="outline"
                onClick={handleManualRefresh}
                title="Actualiser les données en direct"
                className="h-10 px-3 rounded-xl border-gray-200/90 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 gap-1.5 shadow-xs cursor-pointer"
            >
                <Refresh className={`h-4 w-4 text-gray-500 ${refreshing ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Actualiser</span>
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        className="bg-white hover:bg-gray-50 text-gray-700 gap-2 border-gray-200/90 h-10 px-4 rounded-xl transition-all font-semibold text-xs shadow-xs cursor-pointer"
                    >
                        <Filter className="h-4 w-4 text-primary" />
                        <span>Période : {currentLabel}</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="end"
                    className="w-52 rounded-xl p-1.5 shadow-lg border-gray-200/80 bg-white z-50"
                >
                    <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 px-2.5 py-1.5">
                        Période d&apos;analyse
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-gray-100" />
                    {PERIOD_OPTIONS.map((p) => (
                        <DropdownMenuItem
                            key={p.value}
                            onClick={() => handlePeriodChange(p.value)}
                            className="flex items-center justify-between rounded-lg px-2.5 py-2 cursor-pointer hover:bg-gray-50 text-xs font-medium"
                        >
                            <span
                                className={
                                    period === p.value
                                        ? "text-primary font-semibold"
                                        : "text-gray-700"
                                }
                            >
                                {p.label}
                            </span>
                            {period === p.value && (
                                <Check className="h-3.5 w-3.5 text-primary" />
                            )}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <Button
                onClick={handleExportPDF}
                className="bg-gray-900 hover:bg-gray-800 text-white gap-2 shadow-xs h-10 px-4 rounded-xl transition-all font-semibold text-xs cursor-pointer"
            >
                <FileText className="h-4 w-4" />
                <span>Exporter PDF</span>
            </Button>
        </div>
    );
}
