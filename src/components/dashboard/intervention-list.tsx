"use client";

import { useState } from "react";
import {
    Search,
    Plus,
    User,
    Car,
    Calendar,
    ArrowRight,
    Trash,
    ClipboardList,
    ArrowLeft,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { deleteIntervention } from "@/app/actions/interventions";

const TABS = ["Tous", "En attente", "En cours", "Terminé", "Facturée"];

const STATUS_STYLE: Record<string, { badge: string; dot: string }> = {
    "Terminé": { badge: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
    "En cours": { badge: "bg-blue-50 text-blue-700 border-blue-200", dot: "bg-blue-500" },
    "En attente": { badge: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
    "Facturée": { badge: "bg-purple-50 text-purple-700 border-purple-200", dot: "bg-purple-500" },
};

export function InterventionList({ initialInterventions }: { initialInterventions: any[] }) {
    const router = useRouter();
    const [selectedTab, setSelectedTab] = useState("Tous");
    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const itemsPerPage = 6;

    const filteredInterventions = initialInterventions.filter((int) => {
        const query = searchTerm.toLowerCase();
        const matchesSearch =
            (int.client?.name || "").toLowerCase().includes(query) ||
            (int.vehicle?.plate || "").toLowerCase().includes(query) ||
            (int.vehicle?.brand || "").toLowerCase().includes(query) ||
            (int.vehicle?.model || "").toLowerCase().includes(query) ||
            (int.type || "").toLowerCase().includes(query) ||
            (int.customId || "").toLowerCase().includes(query);
        const matchesTab = selectedTab === "Tous" || int.status === selectedTab;
        return matchesSearch && matchesTab;
    });

    const totalPages = Math.ceil(filteredInterventions.length / itemsPerPage);
    const paginatedInterventions = filteredInterventions.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handleDelete = async (id: string, label: string) => {
        if (!confirm(`Supprimer le dossier ${label} ? Cette action est irréversible.`)) return;
        setDeletingId(id);
        const res = await deleteIntervention(id);
        if (!res.success) {
            alert(res.error || "Erreur lors de la suppression");
        } else {
            router.refresh();
        }
        setDeletingId(null);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Fiches d&apos;Intervention
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Suivi des dossiers atelier en temps réel ({filteredInterventions.length}).
                    </p>
                </div>
                <Button
                    onClick={() => router.push("/reception/intervention/nouveau")}
                    className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4" /> Nouveau Dossier
                </Button>
            </div>

            {/* Filters & Search */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row gap-3 lg:items-center">
                <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    {TABS.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => {
                                setSelectedTab(tab);
                                setCurrentPage(1);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                selectedTab === tab
                                    ? "bg-gray-900 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Rechercher un client, une plaque, un type ou un N° dossier..."
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white transition-all"
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                </div>
            </div>

            {/* Cards */}
            <div className="space-y-3">
                {paginatedInterventions.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <ClipboardList className="h-6 w-6" />
                        </div>
                        <h3 className="text-sm font-semibold text-gray-900">Aucun dossier trouvé</h3>
                        <p className="text-xs text-gray-500 mt-1">
                            Ajustez vos filtres ou créez une nouvelle fiche d&apos;intervention.
                        </p>
                    </div>
                ) : (
                    paginatedInterventions.map((int) => {
                        const code = int.customId || `RV-${int.id.slice(0, 4).toUpperCase()}`;
                        const statusMeta = STATUS_STYLE[int.status] || {
                            badge: "bg-gray-50 text-gray-700 border-gray-200",
                            dot: "bg-gray-400",
                        };

                        return (
                            <div
                                key={int.id}
                                className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] hover:border-gray-300 transition-all p-4 sm:p-5"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                                    {/* ID & Status */}
                                    <div className="flex items-center justify-between lg:flex-col lg:items-start lg:w-40 shrink-0 lg:border-r lg:border-gray-100 lg:pr-5 gap-2">
                                        <div>
                                            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                                Dossier
                                            </span>
                                            <div className="text-base font-bold text-gray-900">{code}</div>
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${statusMeta.badge}`}
                                        >
                                            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                                            {int.status}
                                        </span>
                                    </div>

                                    {/* Client & Vehicle */}
                                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                                <User className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-[11px] font-medium text-gray-400">Client</div>
                                                <div className="text-sm font-bold text-gray-900 truncate">
                                                    {int.client?.name}
                                                </div>
                                                <div className="text-xs text-gray-500">{int.client?.phone}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="h-10 w-10 rounded-xl bg-gray-900 text-white flex items-center justify-center shrink-0">
                                                <Car className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-[11px] font-medium text-gray-400">Véhicule</div>
                                                <div className="text-sm font-bold text-gray-900 truncate">
                                                    {int.vehicle?.brand} {int.vehicle?.model}
                                                </div>
                                                <span className="inline-block bg-gray-100 text-gray-700 text-[11px] font-bold px-2 py-0.5 rounded mt-0.5">
                                                    {int.vehicle?.plate}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Type & Date */}
                                    <div className="lg:w-48 shrink-0 lg:border-l lg:border-gray-100 lg:pl-5 flex items-center justify-between lg:block">
                                        <div>
                                            <div className="text-[11px] font-medium text-gray-400">Prestation</div>
                                            <div className="text-sm font-semibold text-gray-900 line-clamp-1">
                                                {int.type}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-xs text-gray-500 lg:mt-1">
                                            <Calendar className="h-3.5 w-3.5 text-gray-400" />
                                            {new Date(int.dateIn).toLocaleDateString("fr-FR", {
                                                day: "numeric",
                                                month: "short",
                                            })}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-gray-100 shrink-0">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            disabled={deletingId === int.id}
                                            onClick={() => handleDelete(int.id, code)}
                                            title="Supprimer le dossier"
                                            className="h-9 w-9 rounded-xl text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                                        >
                                            <Trash className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            onClick={() => router.push(`/admin/intervention/${int.id}`)}
                                            className="h-9 px-4 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-xs gap-1.5"
                                        >
                                            Piloter <ArrowRight className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between gap-2 pt-2">
                    <Button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((prev) => prev - 1)}
                        variant="outline"
                        size="sm"
                        className="h-9 rounded-xl gap-1 text-xs font-semibold"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" /> Précédent
                    </Button>
                    <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors ${
                                    currentPage === page
                                        ? "bg-gray-900 text-white"
                                        : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                    </div>
                    <Button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((prev) => prev + 1)}
                        variant="outline"
                        size="sm"
                        className="h-9 rounded-xl gap-1 text-xs font-semibold"
                    >
                        Suivant <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                </div>
            )}
        </div>
    );
}
