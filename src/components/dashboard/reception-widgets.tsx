"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Car, Users, CheckCircle, Loader } from "reicon-react";
import {
    validateInterventionArrival,
    quickReceptionSearch,
} from "@/app/actions/reception";
import Link from "next/link";
import { FeedbackDialog } from "@/components/modals/feedback-dialogs";

export function ValidateArrivalButton({
    interventionId,
    status,
}: {
    interventionId: string;
    status: string;
}) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (status !== "En attente") {
        return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <CheckCircle className="h-3.5 w-3.5" />
                Pris en charge
            </span>
        );
    }

    const handleValidate = async () => {
        setLoading(true);
        const res = await validateInterventionArrival(interventionId);
        if (res.success) {
            router.refresh();
        } else {
            setErrorMessage(res.error || "Erreur lors de la validation de l'arrivée");
        }
        setLoading(false);
    };

    return (
        <>
            <Button
                onClick={handleValidate}
                disabled={loading}
                className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
                {loading ? (
                    <Loader className="h-3.5 w-3.5 animate-spin" />
                ) : (
                    "Valider Arrivée"
                )}
            </Button>

            <FeedbackDialog
                isOpen={!!errorMessage}
                onClose={() => setErrorMessage(null)}
                title="Validation impossible"
                message={errorMessage}
                variant="error"
            />
        </>
    );
}

export function ReceptionQuickSearch() {
    const [clientQuery, setClientQuery] = useState("");
    const [plateQuery, setPlateQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [results, setResults] = useState<{
        clients: Array<{ id: string; name: string; phone: string }>;
        vehicles: Array<{
            id: string;
            label: string;
            plate: string;
            ownerName: string;
        }>;
    }>({ clients: [], vehicles: [] });

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!clientQuery.trim() && !plateQuery.trim()) return;
        setLoading(true);
        const res = await quickReceptionSearch(clientQuery, plateQuery);
        if (res.success && res.data) {
            setResults(res.data);
        }
        setSearched(true);
        setLoading(false);
    };

    return (
        <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
            <h3 className="text-base font-bold text-gray-900 mb-3">
                Recherche rapide
            </h3>
            <form onSubmit={handleSearch} className="space-y-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        value={clientQuery}
                        onChange={(e) => setClientQuery(e.target.value)}
                        placeholder="Nom ou téléphone client..."
                        className="pl-9 h-10 bg-gray-50 border-gray-200 rounded-xl text-sm"
                    />
                </div>
                <div className="relative">
                    <Car className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        value={plateQuery}
                        onChange={(e) => setPlateQuery(e.target.value)}
                        placeholder="Immatriculation (ex: AB-123-CD)"
                        className="pl-9 h-10 bg-gray-50 border-gray-200 rounded-xl text-sm uppercase"
                    />
                </div>
                <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary hover:bg-primary/90 text-white h-10 rounded-xl font-semibold text-xs cursor-pointer"
                >
                    {loading ? "Recherche..." : "Rechercher"}
                </Button>
            </form>

            {searched && (
                <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
                    {results.clients.length === 0 && results.vehicles.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-2">
                            Aucun résultat trouvé.
                        </p>
                    ) : (
                        <>
                            {results.clients.map((c) => (
                                <Link
                                    key={c.id}
                                    href="/reception/client"
                                    className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-50 transition-colors"
                                >
                                    <Users className="h-4 w-4 text-blue-500 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 truncate">
                                            {c.name}
                                        </p>
                                        <p className="text-[11px] text-gray-500">{c.phone}</p>
                                    </div>
                                </Link>
                            ))}
                            {results.vehicles.map((v) => (
                                <Link
                                    key={v.id}
                                    href="/reception/vehicule"
                                    className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-50 transition-colors"
                                >
                                    <Car className="h-4 w-4 text-primary shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 truncate">
                                            {v.label} ({v.plate})
                                        </p>
                                        <p className="text-[11px] text-gray-500">
                                            Prop. {v.ownerName}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
