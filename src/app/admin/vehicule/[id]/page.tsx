import { getVehicleById } from "@/app/actions/vehicles";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Car, User, Speedometer, ClipboardList, ArrowRight } from "reicon-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const result = await getVehicleById(id);

    if (!result.success || !result.data) {
        notFound();
    }

    const vehicle = result.data;

    return (
        <div className="max-w-[1300px] mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Link href="/admin/vehicule">
                    <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        {vehicle.brand} {vehicle.model}
                    </h1>
                    <p className="text-sm text-gray-500">
                        Fiche véhicule • <span className="font-bold text-primary">{vehicle.plate}</span>
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-5">
                        {vehicle.imageUrl ? (
                            <div className="h-44 rounded-xl overflow-hidden border border-gray-100">
                                <img src={vehicle.imageUrl} alt={vehicle.brand} className="w-full h-full object-cover" />
                            </div>
                        ) : (
                            <div className="h-32 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
                                <Car className="h-10 w-10" />
                            </div>
                        )}

                        <div className="space-y-2.5 text-sm">
                            <div className="flex justify-between py-2 border-b border-gray-100">
                                <span className="text-gray-500">Immatriculation</span>
                                <span className="font-bold text-gray-900">{vehicle.plate}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                                <span className="text-gray-500">Catégorie</span>
                                <span className="font-semibold text-gray-900">{vehicle.type}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                                <span className="text-gray-500">Année / Couleur</span>
                                <span className="font-semibold text-gray-900">{vehicle.year} • {vehicle.color}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-gray-500 flex items-center gap-1.5">
                                    <Speedometer className="h-4 w-4 text-gray-400" /> Kilométrage
                                </span>
                                <span className="font-bold text-gray-900">{vehicle.mileage.toLocaleString()} km</span>
                            </div>
                        </div>

                        <Link href={`/admin/client/${vehicle.owner.id}`} className="block pt-2">
                            <Button variant="outline" className="w-full h-10 rounded-xl font-semibold text-xs gap-2">
                                <User className="h-4 w-4" /> Propriétaire : {vehicle.owner.name}
                            </Button>
                        </Link>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-gray-900">
                                Historique des Interventions ({vehicle.interventions.length})
                            </h2>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {vehicle.interventions.length === 0 ? (
                                <div className="p-10 text-center text-gray-400 text-sm">
                                    Aucune intervention enregistrée pour ce véhicule.
                                </div>
                            ) : (
                                vehicle.interventions.map((int: any) => (
                                    <Link
                                        key={int.id}
                                        href={`/admin/intervention/${int.id}`}
                                        className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-gray-50/70 transition-colors"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                                <ClipboardList className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-bold text-sm text-gray-900 truncate">{int.type}</div>
                                                <div className="text-xs text-gray-500">
                                                    {new Date(int.dateIn).toLocaleDateString("fr-FR")} • {int.status}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                                            <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{Number(int.cost || 0).toLocaleString("fr-FR")} F CFA</span>
                                            <ArrowRight className="h-4 w-4 text-gray-300 shrink-0" />
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
