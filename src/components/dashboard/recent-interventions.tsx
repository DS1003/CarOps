"use client";

import { useState, ChangeEvent } from "react";
import {
    Search,
    Plus,
    Eye,
    Edit,
    Trash,
    MoreH,
    Car,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { deleteIntervention } from "@/app/actions/interventions";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";

export interface RecentInterventionData {
    id: string;
    customId: string;
    client: string;
    vehicle: string;
    status: string;
    date: string;
    cost: number;
}

interface RecentInterventionsProps {
    interventions: RecentInterventionData[];
}

export function RecentInterventions({ interventions }: RecentInterventionsProps) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedTab, setSelectedTab] = useState("Tous");
    const tabs = ["Tous", "En cours", "Terminé", "Facturée"];
    const [selectAll, setSelectAll] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const filteredInterventions = interventions.filter((int) => {
        const matchesSearch =
            int.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
            int.vehicle.toLowerCase().includes(searchTerm.toLowerCase()) ||
            int.customId.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesTab = selectedTab === "Tous" || int.status === selectedTab;
        return matchesSearch && matchesTab;
    });

    const getAvatarColor = (index: number) => {
        const colors = [
            "bg-blue-50 text-blue-600",
            "bg-purple-50 text-purple-600",
            "bg-emerald-50 text-emerald-600",
            "bg-amber-50 text-amber-600",
            "bg-rose-50 text-rose-600",
        ];
        return colors[index % colors.length];
    };

    const toggleSelectAll = (e: ChangeEvent<HTMLInputElement>) => {
        setSelectAll(e.target.checked);
        if (e.target.checked) {
            setSelectedIds(filteredInterventions.map((i) => i.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelection = (id: string) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter((i) => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteTargetId(id);
    };

    const confirmDelete = async () => {
        if (!deleteTargetId) return;
        const targetId = deleteTargetId;
        setDeleteTargetId(null);
        const res = await deleteIntervention(targetId);
        if (res.success) {
            router.refresh();
        } else {
            setErrorMessage(res.error || "Erreur lors de la suppression");
        }
    };

    const StatusBadge = ({ status }: { status: string }) => {
        const styles: Record<string, string> = {
            Terminé: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
            "En cours": "bg-blue-50 text-blue-700 border-blue-200/60",
            Facturée: "bg-purple-50 text-purple-700 border-purple-200/60",
            "En attente": "bg-amber-50 text-amber-700 border-amber-200/60",
        };
        const dots: Record<string, string> = {
            Terminé: "bg-emerald-500",
            "En cours": "bg-blue-500",
            Facturée: "bg-purple-500",
            "En attente": "bg-amber-500",
        };

        const badgeStyle = styles[status] || "bg-gray-50 text-gray-700 border-gray-200";
        const dotStyle = dots[status] || "bg-gray-400";

        return (
            <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold border ${badgeStyle}`}
            >
                <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
                {status}
            </span>
        );
    };

    return (
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col">
            <div className="p-5 sm:p-6 border-b border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h2 className="text-base sm:text-lg font-bold text-gray-900">
                                Interventions récentes
                            </h2>
                            <span className="text-[11px] text-primary font-semibold bg-primary/10 px-2.5 py-0.5 rounded-full">
                                {filteredInterventions.length} dossiers
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Suivi en temps réel de l&apos;atelier
                        </p>
                    </div>

                    <Button
                        onClick={() => router.push("/admin/intervention/nouveau")}
                        className="bg-primary hover:bg-primary/90 text-white gap-2 rounded-xl h-10 px-4 text-xs font-semibold shadow-xs w-full sm:w-auto cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Nouvelle intervention</span>
                    </Button>
                </div>

                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="flex p-1 bg-gray-100/80 rounded-xl overflow-x-auto">
                        {tabs.map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setSelectedTab(tab)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex-1 md:flex-none cursor-pointer ${selectedTab === tab
                                    ? "text-gray-900 bg-white shadow-xs"
                                    : "text-gray-500 hover:text-gray-800"
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-72">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Rechercher un client, véhicule..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 h-10 bg-gray-50/80 border-gray-200 rounded-xl text-sm focus:bg-white focus:border-gray-900"
                        />
                    </div>
                </div>
            </div>

            {/* Desktop & Tablet Table View */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse">
                    <thead className="bg-gray-50/70 border-b border-gray-100">
                        <tr>
                            <th className="pl-4 lg:pl-6 pr-2 lg:pr-3 py-3 text-left w-10">
                                <input
                                    type="checkbox"
                                    checked={selectAll}
                                    onChange={toggleSelectAll}
                                    aria-label="Tout sélectionner"
                                    className="rounded border-gray-300 text-primary focus:ring-primary/20 h-4 w-4 cursor-pointer"
                                />
                            </th>
                            <th className="px-3 lg:px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Client / Dossier
                            </th>
                            <th className="px-3 lg:px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Véhicule
                            </th>
                            <th className="hidden lg:table-cell px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Entrée
                            </th>
                            <th className="px-3 lg:px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Montant
                            </th>
                            <th className="px-3 lg:px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Statut
                            </th>
                            <th className="px-4 lg:px-6 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredInterventions.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-12 text-center text-sm text-gray-400">
                                    Aucune intervention trouvée.
                                </td>
                            </tr>
                        ) : (
                            filteredInterventions.map((item, index) => (
                                <tr
                                    key={item.id}
                                    onClick={() => router.push(`/admin/intervention/${item.id}`)}
                                    className="hover:bg-gray-50/70 transition-colors group cursor-pointer"
                                >
                                    <td
                                        className="pl-4 lg:pl-6 pr-2 lg:pr-3 py-3.5"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(item.id)}
                                            onChange={() => toggleSelection(item.id)}
                                            aria-label={`Sélectionner ${item.client}`}
                                            className="rounded border-gray-300 text-primary focus:ring-primary/20 h-4 w-4 cursor-pointer"
                                        />
                                    </td>
                                    <td className="px-3 lg:px-4 py-3.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={`h-9 w-9 flex items-center justify-center rounded-xl text-xs font-bold shrink-0 ${getAvatarColor(index)}`}
                                            >
                                                {item.client
                                                    .split(" ")
                                                    .map((n) => n[0])
                                                    .join("")
                                                    .slice(0, 2)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-gray-900 truncate">
                                                    {item.client}
                                                </div>
                                                <div className="text-[11px] text-gray-400 font-medium">
                                                    {item.customId}
                                                    <span className="lg:hidden">
                                                        {" "}• {new Date(item.date).toLocaleDateString("fr-FR")}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 lg:px-4 py-3.5 text-sm font-medium text-gray-700">
                                        {item.vehicle}
                                    </td>
                                    <td className="hidden lg:table-cell px-4 py-3.5 text-xs text-gray-500 font-medium whitespace-nowrap">
                                        {new Date(item.date).toLocaleDateString("fr-FR")}
                                    </td>
                                    <td className="px-3 lg:px-4 py-3.5 text-sm font-bold text-gray-900 tabular-nums whitespace-nowrap">
                                        {item.cost.toLocaleString("fr-FR")} F CFA
                                    </td>
                                    <td className="px-3 lg:px-4 py-3.5 whitespace-nowrap">
                                        <StatusBadge status={item.status} />
                                    </td>
                                    <td
                                        className="px-4 lg:px-6 py-3.5 text-right"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/admin/intervention/${item.id}`)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
                                                title="Voir"
                                                aria-label="Voir l'intervention"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/admin/intervention/${item.id}`)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                                                title="Éditer"
                                                aria-label="Éditer l'intervention"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item.id)}
                                                className="h-10 w-10 lg:h-8 lg:w-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                title="Supprimer"
                                                aria-label="Supprimer l'intervention"
                                            >
                                                <Trash className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-gray-100">
                {filteredInterventions.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-400">
                        Aucune intervention trouvée.
                    </div>
                ) : (
                    filteredInterventions.map((item, index) => (
                        <div
                            key={item.id}
                            onClick={() => router.push(`/admin/intervention/${item.id}`)}
                            className="p-4 hover:bg-gray-50/50 transition-colors cursor-pointer"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div
                                        className={`h-10 w-10 flex items-center justify-center rounded-xl text-xs font-bold shrink-0 ${getAvatarColor(index)}`}
                                    >
                                        {item.client
                                            .split(" ")
                                            .map((n) => n[0])
                                            .join("")
                                            .slice(0, 2)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {item.client}
                                        </p>
                                        <p className="text-[11px] text-gray-400 font-medium">
                                            {item.customId} • {new Date(item.date).toLocaleDateString("fr-FR")}
                                        </p>
                                    </div>
                                </div>

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            onClick={(e) => e.stopPropagation()}
                                            aria-label="Options"
                                            className="h-10 w-10 flex items-center justify-center text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 shrink-0"
                                        >
                                            <MoreH className="h-5 w-5" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="end"
                                        className="rounded-xl border-gray-200 shadow-lg p-1.5 min-w-[160px] bg-white z-50"
                                    >
                                        <DropdownMenuItem
                                            onClick={() => router.push(`/admin/intervention/${item.id}`)}
                                            className="gap-2 text-xs font-medium rounded-lg cursor-pointer"
                                        >
                                            <Eye className="h-4 w-4 text-gray-400" /> Voir détails
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => router.push(`/admin/intervention/${item.id}`)}
                                            className="gap-2 text-xs font-medium rounded-lg cursor-pointer"
                                        >
                                            <Edit className="h-4 w-4 text-gray-400" /> Modifier
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleDelete(item.id)}
                                            className="gap-2 text-xs font-medium rounded-lg cursor-pointer text-rose-600"
                                        >
                                            <Trash className="h-4 w-4" /> Supprimer
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:pl-13">
                                <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium min-w-0">
                                    <Car className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                                    <span className="truncate">{item.vehicle}</span>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <StatusBadge status={item.status} />
                                    <span className="text-sm font-bold text-gray-900 tabular-nums">
                                        {item.cost.toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 flex justify-center border-t border-gray-100 bg-gray-50/40">
                <Button
                    variant="ghost"
                    onClick={() => router.push("/admin/intervention")}
                    className="text-gray-500 hover:text-primary font-semibold text-xs gap-2 cursor-pointer"
                >
                    Voir tout l&apos;historique
                </Button>
            </div>

            <DeleteConfirmDialog
                isOpen={!!deleteTargetId}
                onClose={() => setDeleteTargetId(null)}
                onConfirm={confirmDelete}
                title="Supprimer l'intervention"
                description="Supprimer cette intervention et sa facture associée ? Cette action est irréversible."
            />

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Suppression impossible"
                message={errorMessage}
                variant="error"
            />
        </div>
    );
}
