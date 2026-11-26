"use client";

import { useState } from "react";
import {
    Search,
    Plus,
    Envelope,
    Phone,
    Edit,
    Trash,
    Eye,
    Car,
    Users,
    ArrowLeft,
    ArrowRight,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientModal } from "@/components/modals/client-modal";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";
import Link from "next/link";
import { createClient, updateClient, deleteClient } from "@/app/actions/clients";
import { useRouter } from "next/navigation";

export function ClientList({ initialClients }: { initialClients: any[] }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedClient, setSelectedClient] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const filteredClients = initialClients.filter((client) => {
        const q = searchTerm.toLowerCase();
        return (
            (client.name || "").toLowerCase().includes(q) ||
            (client.email || "").toLowerCase().includes(q) ||
            (client.phone || "").toLowerCase().includes(q) ||
            (client.city || "").toLowerCase().includes(q)
        );
    });

    const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
    const paginatedClients = filteredClients.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handleAdd = () => {
        setSelectedClient(null);
        setIsModalOpen(true);
    };

    const handleEdit = (client: any) => {
        setSelectedClient(client);
        setIsModalOpen(true);
    };

    const handleDelete = (client: any) => {
        setSelectedClient(client);
        setIsDeleteOpen(true);
    };

    const onSave = async (data: any) => {
        setIsLoading(true);
        if (selectedClient) {
            await updateClient(selectedClient.id, data);
        } else {
            await createClient(data);
        }
        setIsLoading(false);
        setIsModalOpen(false);
        router.refresh();
    };

    const onConfirmDelete = async () => {
        if (selectedClient) {
            setIsLoading(true);
            await deleteClient(selectedClient.id);
            setIsLoading(false);
            setIsDeleteOpen(false);
            router.refresh();
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Clients</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Répertoire central et historique de votre clientèle ({filteredClients.length}).
                    </p>
                </div>
                <Button
                    onClick={handleAdd}
                    className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4" /> Nouveau Client
                </Button>
            </div>

            {/* Search bar */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Rechercher par nom, email, téléphone, ville..."
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white transition-all"
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-primary/5 text-primary text-xs font-semibold whitespace-nowrap w-full sm:w-auto justify-center">
                    <Users className="h-4 w-4" />
                    {filteredClients.length} client(s)
                </div>
            </div>

            {/* Content */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                {paginatedClients.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <Search className="h-6 w-6" />
                        </div>
                        <div className="text-sm font-semibold text-gray-900">Aucun client trouvé</div>
                        <div className="text-xs text-gray-500 mt-1">Ajustez vos critères ou ajoutez un nouveau client.</div>
                    </div>
                ) : (
                    <>
                        {/* Mobile Card View */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {paginatedClients.map((client) => {
                                const initials = client.name
                                    .split(" ")
                                    .filter(Boolean)
                                    .map((n: string) => n[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase();
                                return (
                                    <div key={client.id} className="p-4 space-y-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                                    {initials}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-bold text-gray-900 truncate">{client.name}</div>
                                                    <div className="text-[11px] font-medium text-gray-400">
                                                        {client.city || "Ville non renseignée"}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 rounded-lg text-[11px] font-semibold shrink-0">
                                                <Car className="h-3 w-3" />
                                                {client._count?.vehicles || 0}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                                            {client.email && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Envelope className="h-3.5 w-3.5 text-gray-400" />
                                                    {client.email}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1.5">
                                                <Phone className="h-3.5 w-3.5 text-gray-400" />
                                                {client.phone}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-end gap-1 pt-2 border-t border-gray-50">
                                            <Link href={`/admin/client/${client.id}`}>
                                                <Button variant="ghost" size="sm" className="h-8 px-2.5 rounded-lg text-xs gap-1">
                                                    <Eye className="h-3.5 w-3.5" /> Voir
                                                </Button>
                                            </Link>
                                            <Button variant="ghost" size="sm" className="h-8 px-2.5 rounded-lg text-xs gap-1 text-amber-600" onClick={() => handleEdit(client)}>
                                                <Edit className="h-3.5 w-3.5" /> Éditer
                                            </Button>
                                            <Button variant="ghost" size="sm" className="h-8 px-2.5 rounded-lg text-xs gap-1 text-rose-600" onClick={() => handleDelete(client)}>
                                                <Trash className="h-3.5 w-3.5" /> Suppr.
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead className="bg-gray-50/70 border-b border-gray-100">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Client</th>
                                        <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Coordonnées</th>
                                        <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Ville</th>
                                        <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Parc Auto</th>
                                        <th className="px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {paginatedClients.map((client) => {
                                        const initials = client.name
                                            .split(" ")
                                            .filter(Boolean)
                                            .map((n: string) => n[0])
                                            .join("")
                                            .slice(0, 2)
                                            .toUpperCase();
                                        return (
                                            <tr key={client.id} className="group hover:bg-gray-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3.5">
                                                        <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                                            {initials}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-gray-900">{client.name}</div>
                                                            <div className="text-[11px] font-medium text-gray-400">
                                                                #{client.id.slice(-4).toUpperCase()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="space-y-1 text-xs text-gray-600">
                                                        {client.email && (
                                                            <div className="flex items-center gap-2">
                                                                <Envelope className="h-3.5 w-3.5 text-gray-400" />
                                                                {client.email}
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-2">
                                                            <Phone className="h-3.5 w-3.5 text-gray-400" />
                                                            {client.phone}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-medium text-gray-700">
                                                    {client.city || "—"}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 text-gray-800 rounded-lg text-xs font-semibold">
                                                        <Car className="h-3.5 w-3.5 text-gray-500" />
                                                        {client._count?.vehicles || 0} véhicule(s)
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <Link href={`/admin/client/${client.id}`}>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5">
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                        </Link>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50" onClick={() => handleEdit(client)}>
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(client)}>
                                                            <Trash className="h-4 w-4" />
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

                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-2">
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
                                            : "text-gray-500 hover:bg-gray-100"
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

            <ClientModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={onSave}
                client={selectedClient}
            />

            <DeleteConfirmDialog
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={onConfirmDelete}
                title="Supprimer le client"
                description={`Êtes-vous sûr de vouloir supprimer ${selectedClient?.name} ? Toute son historique sera définitivement perdu.`}
            />
        </div>
    );
}
