"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Car, ArrowRight, Clock, CheckCircle, ClipboardList } from "reicon-react";
import { updateIntervention } from "@/app/actions/interventions";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function InterventionKanban({ initialInterventions }: { initialInterventions: any[] }) {
    const router = useRouter();
    const [filter, setFilter] = useState<"all" | "pending" | "active" | "done">("all");
    const [busyId, setBusyId] = useState<string | null>(null);

    const filteredInterventions = initialInterventions.filter((int) => {
        if (filter === "all") return int.status !== "Facturée";
        if (filter === "pending") return int.status === "En attente";
        if (filter === "active") return int.status === "En cours";
        if (filter === "done") return int.status === "Terminé";
        return true;
    });

    const handleUpdateStatus = async (id: string, status: string) => {
        setBusyId(id);
        await updateIntervention(id, { status });
        setBusyId(null);
        router.refresh();
    };

    const tabs = [
        { id: "all", label: "Tout voir" },
        { id: "pending", label: "En attente" },
        { id: "active", label: "En cours" },
        { id: "done", label: "Terminé" },
    ] as const;

    return (
        <div className="space-y-6">
            <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] w-fit overflow-x-auto max-w-full">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setFilter(tab.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                            filter === tab.id
                                ? "bg-gray-900 text-white"
                                : "text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {filteredInterventions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 text-center">
                    <Car className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-900">Aucune intervention dans cette catégorie</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                    {filteredInterventions.map((intervention) => {
                        const isPending = intervention.status === "En attente";
                        const isActive = intervention.status === "En cours";
                        const isDone = intervention.status === "Terminé";
                        const isBusy = busyId === intervention.id;

                        return (
                            <div
                                key={intervention.id}
                                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between min-h-[260px] bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] ${
                                    isActive
                                        ? "border-primary/30"
                                        : isDone
                                          ? "border-emerald-200/80"
                                          : "border-gray-200/80"
                                }`}
                            >
                                <div>
                                    <div className="flex items-center gap-3 mb-4">
                                        <div
                                            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                                            <Car className="h-5 w-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-bold text-gray-900 text-sm truncate">
                                                {intervention.vehicle.brand} {intervention.vehicle.model}
                                            </h3>
                                            <p className="text-xs font-semibold text-gray-400">
                                                {intervention.vehicle.plate}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mb-4 space-y-2">
                                        <span
                                            className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "bg-gray-100 text-gray-600"
                                            }`}
                                        >
                                            {intervention.type}
                                        </span>
                                        <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                                            {intervention.symptoms}
                                        </p>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-gray-100 space-y-2">
                                    {isPending && (
                                        <Button
                                            disabled={isBusy}
                                            className="w-full bg-gray-900 hover:bg-black text-white font-semibold h-10 rounded-xl text-xs gap-1.5"
                                            onClick={() => handleUpdateStatus(intervention.id, "En cours")}
                                        >
                                            Commencer <ArrowRight className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                    {isActive && (
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                disabled={isBusy}
                                                className="flex-1 font-semibold h-10 rounded-xl text-xs gap-1"
                                                onClick={() => handleUpdateStatus(intervention.id, "En attente")}
                                            >
                                                <Clock className="h-3.5 w-3.5" /> Pause
                                            </Button>
                                            <Button
                                                disabled={isBusy}
                                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-10 rounded-xl text-xs gap-1"
                                                onClick={() => handleUpdateStatus(intervention.id, "Terminé")}
                                            >
                                                <CheckCircle className="h-3.5 w-3.5" /> Finir
                                            </Button>
                                        </div>
                                    )}
                                    {isDone && (
                                        <div className="text-center w-full py-2.5 bg-emerald-50 rounded-xl text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1.5">
                                            <CheckCircle className="h-4 w-4" /> Prêt pour facturation
                                        </div>
                                    )}
                                    <Link href={`/atelier/intervention/${intervention.id}`} className="block">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            className="w-full h-9 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 gap-1.5"
                                        >
                                            <ClipboardList className="h-3.5 w-3.5" /> Dossier / Produits &amp; OR
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
