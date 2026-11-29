export const dynamic = "force-dynamic";

import { getReceptionStats } from "@/app/actions/reception";
import { StatCard } from "@/components/dashboard/stat-card";
import {
    ValidateArrivalButton,
    ReceptionQuickSearch,
} from "@/components/dashboard/reception-widgets";
import {
    Plus,
    Car,
    ChevronRight,
    Phone,
    Settings2,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function ReceptionDashboard() {
    const statsResult = await getReceptionStats();

    if (!statsResult.success || !statsResult.data) {
        return (
            <div className="p-6 bg-white rounded-2xl border border-gray-200 text-sm text-gray-600">
                Erreur de chargement.
            </div>
        );
    }

    const { stats, todayInterventions, fleetVehicles } = statsResult.data;

    const iconNameMap: Record<string, string> = {
        "Rendez-vous Jour": "clipboard",
        "Arrivées en attente": "car",
        "Véhicules en atelier": "wrench",
        "Prêts à restituer": "car",
    };

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Header & Quick Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Accueil Réception
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Gestion des entrées, sorties et rendez-vous du jour.
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2.5">
                    <Link href="/reception/client/nouveau" className="w-full sm:w-auto">
                        <Button className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white gap-2 h-11 sm:h-10 px-4 rounded-xl text-xs font-semibold shadow-xs cursor-pointer">
                            <Plus className="h-4 w-4" /> Nouveau Client
                        </Button>
                    </Link>
                    <Link href="/reception/vehicule/nouveau" className="w-full sm:w-auto">
                        <Button className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white gap-2 h-11 sm:h-10 px-4 rounded-xl text-xs font-semibold shadow-xs cursor-pointer">
                            <Car className="h-4 w-4" /> Entrée Véhicule
                        </Button>
                    </Link>
                    <Link href="/reception/intervention/nouveau" className="w-full sm:w-auto">
                        <Button
                            variant="outline"
                            className="w-full sm:w-auto bg-white hover:bg-gray-50 text-gray-800 border-gray-200 gap-2 h-11 sm:h-10 px-4 rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                        >
                            <Settings2 className="h-4 w-4 text-primary" /> Intervention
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

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base sm:text-lg font-bold text-gray-900">
                            Arrivées &amp; Interventions du jour
                        </h2>
                        <Link href="/reception/intervention">
                            <Button
                                variant="ghost"
                                className="text-primary font-semibold text-xs gap-1.5 cursor-pointer"
                            >
                                Voir planning <ChevronRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </div>

                    <div className="space-y-3">
                        {todayInterventions.length === 0 ? (
                            <div className="p-10 text-center bg-white rounded-2xl border border-gray-200/80 text-sm text-gray-400 font-medium">
                                Aucune intervention en attente ou prévue aujourd&apos;hui.
                            </div>
                        ) : (
                            todayInterventions.map((int: any) => (
                                <div
                                    key={int.id}
                                    className="group bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center gap-4"
                                >
                                    <div className="h-12 w-14 rounded-xl bg-gray-50 flex flex-col items-center justify-center border border-gray-200/60 shrink-0">
                                        <span className="text-[10px] font-semibold text-gray-400 uppercase">
                                            Date
                                        </span>
                                        <span className="text-xs font-bold text-gray-900">
                                            {new Date(int.dateIn).toLocaleDateString("fr-FR", {
                                                day: "2-digit",
                                                month: "short",
                                            })}
                                        </span>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <h3 className="font-semibold text-gray-900 text-sm">
                                                {int.client.name}
                                            </h3>
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                                                    int.status === "En cours"
                                                        ? "bg-blue-50 text-blue-700"
                                                        : int.status === "Terminé"
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-amber-50 text-amber-700"
                                                }`}
                                            >
                                                {int.type}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                                            <div className="flex items-center gap-1.5">
                                                <Car className="h-3.5 w-3.5 text-primary" />
                                                <span className="font-semibold text-gray-700">
                                                    {int.vehicle.brand} {int.vehicle.model}
                                                </span>
                                                <span className="text-[11px] bg-gray-100 px-1.5 py-0.5 rounded font-mono">
                                                    {int.vehicle.plate}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Phone className="h-3.5 w-3.5 text-gray-400" />
                                                {int.client.phone}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Link href="/reception/intervention">
                                            <Button
                                                variant="outline"
                                                className="h-9 px-3.5 rounded-xl border-gray-200 text-xs font-semibold cursor-pointer"
                                            >
                                                Fiche
                                            </Button>
                                        </Link>
                                        <ValidateArrivalButton
                                            interventionId={int.id}
                                            status={int.status}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-5">
                    <div className="bg-gray-900 rounded-2xl p-5 text-white shadow-sm relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-base font-bold mb-3 flex items-center gap-2">
                                <Car className="h-4 w-4 text-primary" /> Derniers véhicules enregistrés
                            </h3>
                            <div className="space-y-2.5">
                                {fleetVehicles.length === 0 ? (
                                    <p className="text-xs text-gray-400">Aucun véhicule enregistré.</p>
                                ) : (
                                    fleetVehicles.map((v: any) => (
                                        <div
                                            key={v.id}
                                            className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10"
                                        >
                                            <div className="min-w-0">
                                                <div className="font-semibold text-sm truncate">
                                                    {v.brand} {v.model}
                                                </div>
                                                <div className="text-[11px] text-gray-400 font-mono">
                                                    {v.plate} • {v.ownerName}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                            <Link href="/reception/vehicule">
                                <Button className="w-full mt-4 bg-white text-gray-900 hover:bg-gray-100 font-semibold text-xs h-10 rounded-xl cursor-pointer">
                                    Gérer les véhicules
                                </Button>
                            </Link>
                        </div>
                    </div>

                    <ReceptionQuickSearch />
                </div>
            </div>
        </div>
    );
}
