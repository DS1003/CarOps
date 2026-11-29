"use client";

import { useState } from "react";
import {
    ArrowLeft,
    User,
    Car,
    ClipboardList,
    Phone,
    Envelope,
    Plus,
    Edit,
    ArrowRight,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClientModal } from "@/components/modals/client-modal";
import { VehicleModal } from "@/components/modals/vehicle-modal";
import { updateClient } from "@/app/actions/clients";
import { createVehicle } from "@/app/actions/vehicles";

export function ClientDetailView({ client }: { client: any }) {
    const router = useRouter();
    const [isEditClientOpen, setIsEditClientOpen] = useState(false);
    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

    const initials = client.name
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const handleSaveClient = async (data: any) => {
        await updateClient(client.id, data);
        router.refresh();
    };

    const handleSaveVehicle = async (formData: FormData) => {
        await createVehicle(formData);
        router.refresh();
    };

    return (
        <div className="max-w-[1400px] mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <Link href="/admin/client">
                    <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Dossier Client</h1>
                    <p className="text-sm text-gray-500">
                        Historique et véhicules de {client.name}.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-lg font-bold shrink-0">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-lg font-bold text-gray-900 truncate">{client.name}</h2>
                                <p className="text-xs font-medium text-gray-500">
                                    Client depuis {new Date(client.joinedAt).toLocaleDateString("fr-FR")}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2.5 text-sm">
                            {client.email && (
                                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/80 text-gray-700">
                                    <Envelope className="h-4 w-4 text-gray-400 shrink-0" />
                                    <span className="truncate font-medium">{client.email}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/80 text-gray-700">
                                <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                                <span className="font-medium">{client.phone}</span>
                            </div>
                            {(client.city || client.address) && (
                                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/80 text-gray-700">
                                    <User className="h-4 w-4 text-gray-400 shrink-0" />
                                    <span className="font-medium">
                                        {[client.address, client.city].filter(Boolean).join(", ")}
                                    </span>
                                </div>
                            )}
                        </div>

                        <Button
                            onClick={() => setIsEditClientOpen(true)}
                            className="w-full mt-5 h-10 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-sm gap-2"
                        >
                            <Edit className="h-4 w-4" /> Modifier le profil
                        </Button>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Car className="h-4 w-4 text-primary" />
                            Statistiques
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3.5 bg-gray-50 rounded-xl text-center">
                                <div className="text-xl font-bold text-gray-900">{client.vehicles.length}</div>
                                <div className="text-[11px] text-gray-500 font-semibold">Véhicules</div>
                            </div>
                            <div className="p-3.5 bg-gray-50 rounded-xl text-center">
                                <div className="text-xl font-bold text-gray-900">{client.interventions.length}</div>
                                <div className="text-[11px] text-gray-500 font-semibold">Visites</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Vehicles */}
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-base font-bold text-gray-900">Parc Automobile</h3>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsAddVehicleOpen(true)}
                                className="h-9 rounded-xl font-semibold gap-1.5"
                            >
                                <Plus className="h-3.5 w-3.5" /> Ajouter
                            </Button>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {client.vehicles.length === 0 ? (
                                <div className="p-10 text-center text-gray-400 font-medium text-sm">
                                    Aucun véhicule enregistré pour ce client.
                                </div>
                            ) : (
                                client.vehicles.map((v: any) => (
                                    <Link
                                        key={v.id}
                                        href={`/admin/vehicule/${v.id}`}
                                        className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 hover:bg-gray-50/70 transition-colors"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="h-10 w-10 rounded-xl bg-gray-100 text-gray-500 flex items-center justify-center shrink-0">
                                                <Car className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-bold text-sm text-gray-900 truncate">
                                                    {v.brand} {v.model}
                                                </div>
                                                <div className="text-xs font-semibold text-primary">{v.plate}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 shrink-0">
                                            <div className="sm:text-right">
                                                <div className="text-xs text-gray-500">
                                                    {v.year} • {v.color}
                                                </div>
                                                <div className="text-sm font-bold text-gray-800">
                                                    {v.mileage?.toLocaleString()} km
                                                </div>
                                            </div>
                                            <ArrowRight className="h-4 w-4 text-gray-300" />
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Interventions */}
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h3 className="text-base font-bold text-gray-900">Historique des Interventions</h3>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {client.interventions.length === 0 ? (
                                <div className="p-10 text-center text-gray-400 font-medium text-sm">
                                    Aucune intervention passée.
                                </div>
                            ) : (
                                client.interventions.map((int: any) => (
                                    <Link
                                        key={int.id}
                                        href={`/admin/intervention/${int.id}`}
                                        className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div
                                                className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                                                    int.status === "Terminé"
                                                        ? "bg-emerald-50 text-emerald-600"
                                                        : "bg-blue-50 text-blue-600"
                                                }`}
                                            >
                                                <ClipboardList className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-bold text-sm text-gray-900 truncate">{int.type}</div>
                                                <div className="text-xs text-gray-500">
                                                    {new Date(int.dateIn).toLocaleDateString("fr-FR")}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                                            <div className="sm:text-right flex sm:block items-center gap-2">
                                                <div className="text-sm font-bold text-gray-900 whitespace-nowrap">{Number(int.cost || 0).toLocaleString("fr-FR")} F CFA</div>
                                                <span
                                                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${
                                                        int.status === "Terminé"
                                                            ? "bg-emerald-50 text-emerald-700"
                                                            : "bg-blue-50 text-blue-700"
                                                    }`}
                                                >
                                                    {int.status}
                                                </span>
                                            </div>
                                            <ArrowRight className="h-4 w-4 text-gray-300 shrink-0" />
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ClientModal
                isOpen={isEditClientOpen}
                onClose={() => setIsEditClientOpen(false)}
                onSave={handleSaveClient}
                client={client}
            />

            <VehicleModal
                isOpen={isAddVehicleOpen}
                onClose={() => setIsAddVehicleOpen(false)}
                onSave={handleSaveVehicle}
                defaultOwnerId={client.id}
            />
        </div>
    );
}
