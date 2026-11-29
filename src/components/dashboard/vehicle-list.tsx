"use client";

import { useState, useMemo } from "react";
import { Search, Plus, Car, Edit, Trash, Eye, Speedometer } from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VehicleModal } from "@/components/modals/vehicle-modal";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";
import Link from "next/link";
import { createVehicle, updateVehicle, deleteVehicle } from "@/app/actions/vehicles";
import { useRouter } from "next/navigation";

export function VehicleList({ initialVehicles }: { initialVehicles: any[] }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [typeFilter, setTypeFilter] = useState("ALL");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const vehicleTypes = useMemo(() => {
        const types = Array.from(new Set(initialVehicles.map((v) => v.type).filter(Boolean)));
        return ["ALL", ...types];
    }, [initialVehicles]);

    const filteredVehicles = initialVehicles.filter((v) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            (v.brand || "").toLowerCase().includes(q) ||
            (v.model || "").toLowerCase().includes(q) ||
            (v.plate || "").toLowerCase().includes(q) ||
            (v.owner?.name || "").toLowerCase().includes(q);
        const matchesType = typeFilter === "ALL" || v.type === typeFilter;
        return matchesSearch && matchesType;
    });

    const handleAdd = () => {
        setSelectedVehicle(null);
        setIsModalOpen(true);
    };

    const handleEdit = (vehicle: any) => {
        setSelectedVehicle(vehicle);
        setIsModalOpen(true);
    };

    const handleDelete = (vehicle: any) => {
        setSelectedVehicle(vehicle);
        setIsDeleteOpen(true);
    };

    const onSave = async (formData: FormData) => {
        setIsLoading(true);
        if (selectedVehicle) {
            await updateVehicle(selectedVehicle.id, formData);
        } else {
            await createVehicle(formData);
        }
        setIsLoading(false);
        setIsModalOpen(false);
        router.refresh();
    };

    const onConfirmDelete = async () => {
        if (selectedVehicle) {
            setIsLoading(true);
            await deleteVehicle(selectedVehicle.id);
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
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Véhicules</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Consultez et gérez le parc automobile du garage ({filteredVehicles.length}).
                    </p>
                </div>
                <Button
                    onClick={handleAdd}
                    className="h-11 bg-gray-900 hover:bg-black text-white rounded-xl gap-2 font-semibold px-5 shadow-sm w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4" /> Enregistrer un Véhicule
                </Button>
            </div>

            {/* Search & Filter */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Chercher par plaque, marque, modèle ou propriétaire..."
                        className="pl-10 h-11 bg-gray-50/70 border-gray-200/60 rounded-xl focus:bg-white transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    {vehicleTypes.map((type) => (
                        <button
                            key={type}
                            onClick={() => setTypeFilter(type)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                typeFilter === type
                                    ? "bg-gray-900 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {type === "ALL" ? "Tous" : type}
                        </button>
                    ))}
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                {filteredVehicles.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <div className="h-12 w-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <Car className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-900">Aucun véhicule trouvé</p>
                        <p className="text-xs text-gray-500 mt-1">Ajustez votre recherche ou enregistrez un véhicule.</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile Cards */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {filteredVehicles.map((vehicle) => (
                                <div key={vehicle.id} className="p-4 space-y-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="h-11 w-11 rounded-xl bg-gray-100 overflow-hidden flex items-center justify-center text-gray-400 shrink-0">
                                                {vehicle.imageUrl ? (
                                                    <img src={vehicle.imageUrl} alt={vehicle.brand} className="h-full w-full object-cover" />
                                                ) : (
                                                    <Car className="h-5 w-5" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-gray-900 truncate">
                                                    {vehicle.brand} {vehicle.model}
                                                </div>
                                                <div className="text-[11px] font-medium text-gray-400">
                                                    {vehicle.type} • {vehicle.year}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="bg-gray-100 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider text-gray-800 shrink-0">
                                            {vehicle.plate}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs text-gray-600">
                                        <span>Propriétaire : <strong className="text-gray-900">{vehicle.owner?.name || "—"}</strong></span>
                                        <span className="inline-flex items-center gap-1 font-medium">
                                            <Speedometer className="h-3.5 w-3.5 text-gray-400" />
                                            {vehicle.mileage.toLocaleString()} km
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-gray-50">
                                        <Link href={`/admin/vehicule/${vehicle.id}`}>
                                            <Button variant="ghost" size="sm" className="h-10 px-3 rounded-xl text-xs gap-1">
                                                <Eye className="h-4 w-4" /> Voir
                                            </Button>
                                        </Link>
                                        <Button variant="ghost" size="sm" className="h-10 px-3 rounded-xl text-xs gap-1 text-amber-600" onClick={() => handleEdit(vehicle)}>
                                            <Edit className="h-4 w-4" /> Éditer
                                        </Button>
                                        <Button variant="ghost" size="sm" className="h-10 px-3 rounded-xl text-xs gap-1 text-rose-600" onClick={() => handleDelete(vehicle)}>
                                            <Trash className="h-4 w-4" /> Suppr.
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Tablet & Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead className="bg-gray-50/70 border-b border-gray-100">
                                    <tr>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Véhicule</th>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Immatriculation</th>
                                        <th className="px-4 lg:px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Propriétaire</th>
                                        <th className="hidden lg:table-cell px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">Kilométrage</th>
                                        <th className="px-4 lg:px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredVehicles.map((vehicle) => (
                                        <tr key={vehicle.id} className="group hover:bg-gray-50/60 transition-colors">
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="flex items-center gap-3.5">
                                                    <div className="h-11 w-11 rounded-xl bg-gray-100 overflow-hidden flex items-center justify-center text-gray-400 shrink-0">
                                                        {vehicle.imageUrl ? (
                                                            <img src={vehicle.imageUrl} alt={vehicle.brand} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <Car className="h-5 w-5" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-bold text-gray-900 truncate">{vehicle.brand} {vehicle.model}</div>
                                                        <div className="text-[11px] font-medium text-gray-400">
                                                            {vehicle.type} • {vehicle.year}
                                                            <span className="lg:hidden"> • {vehicle.mileage.toLocaleString()} km</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                                <span className="bg-gray-100 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider text-gray-800">
                                                    {vehicle.plate}
                                                </span>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                                        {vehicle.owner?.name?.charAt(0) || "?"}
                                                    </div>
                                                    <span className="text-sm font-medium text-gray-700 truncate">{vehicle.owner?.name || "—"}</span>
                                                </div>
                                            </td>
                                            <td className="hidden lg:table-cell px-6 py-4 text-sm font-medium text-gray-600 whitespace-nowrap">
                                                {vehicle.mileage.toLocaleString()} km
                                            </td>
                                            <td className="px-4 lg:px-6 py-4 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-1">
                                                    <Link href={`/admin/vehicule/${vehicle.id}`}>
                                                        <Button variant="ghost" size="icon" aria-label="Voir le véhicule" className="h-10 w-10 lg:h-8 lg:w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                    <Button variant="ghost" size="icon" aria-label="Éditer le véhicule" className="h-10 w-10 lg:h-8 lg:w-8 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50" onClick={() => handleEdit(vehicle)}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" aria-label="Supprimer le véhicule" className="h-10 w-10 lg:h-8 lg:w-8 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(vehicle)}>
                                                        <Trash className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            <VehicleModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={onSave}
                vehicle={selectedVehicle}
            />

            <DeleteConfirmDialog
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={onConfirmDelete}
                title="Supprimer le véhicule"
                description={`L'action supprimera définitivement le véhicule ${selectedVehicle?.brand} ${selectedVehicle?.model} (${selectedVehicle?.plate}).`}
            />
        </div>
    );
}
