"use client";

import { useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
    EQUIPMENT_ITEMS,
    FUEL_LEVELS,
    GENERAL_CONDITIONS,
    REQUESTED_WORKS_CATALOG,
    SerializedRepairOrder,
    VEHICLE_VIEWS,
} from "@/lib/repair-order";
import { getGaragePrefs } from "@/lib/pdf-invoice";
import { VehicleBlueprintSvg } from "./vehicle-inspection-diagrams";
import { generateRepairOrderPdf } from "@/lib/pdf-repair-order";
import { markRepairOrderPrinted, updateRepairOrderSignatures } from "@/app/actions/interventions";
import { Printer, Download, CheckCircle, Loader } from "reicon-react";
import { useRouter } from "next/navigation";

interface RepairOrderPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    repairOrder: SerializedRepairOrder;
    interventionCode?: string;
    onUpdated?: (ro: SerializedRepairOrder) => void;
}

function fmtDate(val?: string | null) {
    if (!val) return "—";
    try {
        return new Date(val).toLocaleDateString("fr-FR");
    } catch {
        return "—";
    }
}

export function RepairOrderPreviewModal({
    isOpen,
    onClose,
    repairOrder: initialOrder,
    interventionCode,
    onUpdated,
}: RepairOrderPreviewModalProps) {
    const router = useRouter();
    const [order, setOrder] = useState<SerializedRepairOrder>(initialOrder);
    const [busyPdf, setBusyPdf] = useState(false);
    const [busySign, setBusySign] = useState(false);

    useEffect(() => {
        setOrder(initialOrder);
    }, [initialOrder, isOpen]);

    const prefs = getGaragePrefs();

    const handleNativePrint = async () => {
        document.body.classList.add("printing-repair-order");
        const cleanup = () => {
            document.body.classList.remove("printing-repair-order");
            window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);

        // Enregistre l'horodatage d'impression sans bloquer la fenêtre d'impression
        markRepairOrderPrinted(order.id).then((res) => {
            if (res.success && res.data) {
                setOrder(res.data);
                onUpdated?.(res.data);
                router.refresh();
            }
        });

        setTimeout(() => {
            window.print();
            setTimeout(cleanup, 1000);
        }, 60);
    };

    const handleDownloadPdf = async () => {
        setBusyPdf(true);
        try {
            await generateRepairOrderPdf(order, interventionCode);
            const res = await markRepairOrderPrinted(order.id);
            if (res.success && res.data) {
                setOrder(res.data);
                onUpdated?.(res.data);
                router.refresh();
            }
        } finally {
            setBusyPdf(false);
        }
    };

    const toggleSignature = async (
        field: "signedByClient" | "signedByDriver" | "signedByRepairer"
    ) => {
        setBusySign(true);
        const res = await updateRepairOrderSignatures(order.id, {
            [field]: !order[field],
        });
        setBusySign(false);
        if (res.success && res.data) {
            setOrder(res.data);
            onUpdated?.(res.data);
            router.refresh();
        }
    };

    const receivedTime = new Date(order.receivedAt).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={`Prévisualisation — Ordre de Réparation ${order.orderNumber}`}
            description="Format A4 Portrait prêt pour impression ou téléchargement PDF."
            className="max-w-5xl"
        >
            <div className="space-y-4">
                {/* Action Toolbar (hidden on print) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200 print:hidden">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                        <span className="font-semibold text-gray-900">Signatures :</span>
                        {(
                            [
                                { key: "signedByClient", label: "Client" },
                                { key: "signedByDriver", label: "Chauffeur" },
                                { key: "signedByRepairer", label: "Réparateur" },
                            ] as const
                        ).map((s) => (
                            <button
                                key={s.key}
                                type="button"
                                disabled={busySign}
                                onClick={() => toggleSignature(s.key)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                    order[s.key]
                                        ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                            >
                                <CheckCircle className="h-3.5 w-3.5" />
                                {s.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleDownloadPdf}
                            disabled={busyPdf}
                            className="h-10 px-4 rounded-xl border-gray-300 font-semibold text-xs gap-2"
                        >
                            {busyPdf ? (
                                <Loader className="h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            Télécharger PDF
                        </Button>
                        <Button
                            type="button"
                            onClick={handleNativePrint}
                            className="h-10 px-4 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-xs gap-2"
                        >
                            <Printer className="h-4 w-4" />
                            Imprimer (A4)
                        </Button>
                    </div>
                </div>

                {/* Responsive Preview Container wrapping the exact A4 Portrait document */}
                <div className="bg-gray-100 p-2 sm:p-4 rounded-2xl overflow-x-auto border border-gray-200">
                    <div
                        id="repair-order-a4-sheet"
                        className="bg-white text-gray-900 w-[210mm] min-h-[276mm] mx-auto p-[10mm] shadow-md border border-gray-300 text-[11px] leading-snug"
                    >
                        {/* Header */}
                        <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-gray-900">
                            <div className="flex items-center gap-3">
                                <img
                                    src="/logo.png"
                                    alt="Logo garage"
                                    className="h-14 w-14 object-contain border border-gray-300 p-1 bg-white"
                                />
                                <div>
                                    <div className="text-base font-extrabold uppercase tracking-tight text-gray-900">
                                        {prefs.garageName}
                                    </div>
                                    <div className="text-[10px] text-gray-700">{prefs.address}</div>
                                    <div className="text-[10px] text-gray-700">
                                        Tél : {prefs.phone} • {prefs.email}
                                    </div>
                                    <div className="text-[9px] text-gray-500 mt-0.5">
                                        NINEA : {prefs.ninea} • RCCM : {prefs.rccm}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="text-lg font-black tracking-wide text-gray-900">
                                    ORDRE DE RÉPARATION
                                </div>
                                <div className="text-xs font-bold text-gray-900 mt-0.5">
                                    N° {order.orderNumber}
                                </div>
                                <div className="text-[10px] text-gray-600 mt-0.5">
                                    Créé le : {fmtDate(order.createdAt)}
                                    {interventionCode ? ` • Dossier ${interventionCode}` : ""}
                                </div>
                                {order.version > 1 && (
                                    <div className="text-[9px] font-semibold text-gray-600">
                                        Révision v{order.version}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Client + Réception véhicule */}
                        <div className="grid grid-cols-12 gap-3 mt-3 avoid-page-break">
                            <div className="col-span-5 border border-gray-400">
                                <div className="bg-gray-100 border-b border-gray-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                                    Client
                                </div>
                                <div className="p-2.5 space-y-1.5 text-[10.5px]">
                                    <div>
                                        <span className="font-bold">Nom :</span> {order.clientLastName || "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">Prénom(s) :</span>{" "}
                                        {order.clientFirstName || "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">Tél. portable :</span>{" "}
                                        {order.clientPhone || "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">Adresse :</span>{" "}
                                        {order.clientAddress || "—"}
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-7 border border-gray-400">
                                <div className="bg-gray-100 border-b border-gray-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                                    Réception du véhicule
                                </div>
                                <div className="p-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px]">
                                    <div>
                                        <span className="font-bold">Réception :</span> {fmtDate(order.receivedAt)} à{" "}
                                        {receivedTime}
                                    </div>
                                    <div>
                                        <span className="font-bold">Immatriculation :</span>{" "}
                                        <span className="font-mono font-bold">{order.vehiclePlate || "—"}</span>
                                    </div>
                                    <div>
                                        <span className="font-bold">Marque :</span> {order.vehicleBrand || "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">Modèle :</span> {order.vehicleModel || "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">N° VIN :</span>{" "}
                                        <span className="font-mono">{order.vehicleVin || "—"}</span>
                                    </div>
                                    <div>
                                        <span className="font-bold">Kilométrage :</span>{" "}
                                        {order.vehicleMileage != null
                                            ? `${order.vehicleMileage.toLocaleString("fr-FR")} km`
                                            : "—"}
                                    </div>
                                    <div>
                                        <span className="font-bold">1ère MEC :</span>{" "}
                                        {fmtDate(order.vehicleFirstRegDate)}
                                    </div>
                                    <div>
                                        <span className="font-bold">Validité CT :</span>{" "}
                                        {fmtDate(order.technicalControlValidUntil)}
                                    </div>
                                    <div className="col-span-2">
                                        <span className="font-bold">Validité assurance :</span>{" "}
                                        {fmtDate(order.insuranceValidUntil)}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Carburant & État général */}
                        <div className="mt-2.5 border border-gray-400 px-3 py-1.5 flex items-center justify-between gap-4 avoid-page-break">
                            <div className="flex items-center gap-3">
                                <span className="font-bold text-[10px] uppercase">Carburant :</span>
                                <div className="flex items-center gap-3">
                                    {FUEL_LEVELS.map((lvl) => {
                                        const active = order.fuelLevel === lvl;
                                        return (
                                            <span key={lvl} className="inline-flex items-center gap-1 text-[10.5px]">
                                                <span
                                                    className={`inline-block w-3 h-3 border border-gray-800 ${
                                                        active ? "bg-gray-900" : "bg-white"
                                                    }`}
                                                />
                                                <span className={active ? "font-bold underline" : ""}>{lvl}</span>
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="font-bold text-[10px] uppercase">État général :</span>
                                <div className="flex items-center gap-3">
                                    {GENERAL_CONDITIONS.map((cond) => {
                                        const active = order.generalCondition === cond;
                                        return (
                                            <span key={cond} className="inline-flex items-center gap-1 text-[10.5px]">
                                                <span
                                                    className={`inline-block w-3 h-3 border border-gray-800 ${
                                                        active ? "bg-gray-900" : "bg-white"
                                                    }`}
                                                />
                                                <span className={active ? "font-bold underline" : ""}>{cond}</span>
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Schémas 4 vues + marqueurs */}
                        <div className="mt-2.5 border border-gray-400 avoid-page-break">
                            <div className="bg-gray-100 border-b border-gray-400 px-2.5 py-1 flex justify-between items-center text-[10px] font-bold uppercase">
                                <span>Constat visuel de carrosserie (4 vues)</span>
                                <span>{order.annotations.length} anomalie(s)</span>
                            </div>
                            <div className="p-2 grid grid-cols-4 gap-2">
                                {VEHICLE_VIEWS.map((view) => {
                                    const viewMarkers = order.annotations
                                        .map((a, idx) => ({ ...a, num: idx + 1 }))
                                        .filter((a) => a.view === view.id);
                                    return (
                                        <div key={view.id} className="border border-gray-300 p-1">
                                            <div className="relative aspect-[2/1] w-full">
                                                <VehicleBlueprintSvg
                                                    view={view.id}
                                                    className="w-full h-full text-gray-800"
                                                />
                                                {viewMarkers.map((m) => (
                                                    <span
                                                        key={m.num}
                                                        style={{ left: `${m.posX}%`, top: `${m.posY}%` }}
                                                        className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-gray-900 text-white text-[8px] font-bold flex items-center justify-center border border-white"
                                                    >
                                                        {m.num}
                                                    </span>
                                                ))}
                                            </div>
                                            <div className="text-[8.5px] font-bold text-center uppercase text-gray-700 mt-0.5">
                                                {view.label}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            {order.annotations.length > 0 && (
                                <div className="px-2.5 pb-2 pt-1 border-t border-gray-200 text-[9.5px] grid grid-cols-2 gap-x-4 gap-y-0.5">
                                    {order.annotations.map((a, i) => {
                                        const vName = VEHICLE_VIEWS.find((v) => v.id === a.view)?.label || a.view;
                                        return (
                                            <div key={i} className="truncate">
                                                <span className="font-bold">#{i + 1}</span> [{vName}]{" "}
                                                <span className="font-semibold">{a.damageType}</span>
                                                {a.description ? ` — ${a.description}` : ""}
                                                {a.comment ? ` (${a.comment})` : ""}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Grille Équipements + Travaux demandés */}
                        <div className="mt-2.5 grid grid-cols-12 gap-3 avoid-page-break">
                            <div className="col-span-6 border border-gray-400">
                                <table className="w-full text-[10px] border-collapse">
                                    <thead>
                                        <tr className="bg-gray-100 border-b border-gray-400">
                                            <th className="text-left px-2 py-1 font-bold uppercase">Équipements</th>
                                            <th className="text-center px-1.5 py-1 font-bold w-10">Bon</th>
                                            <th className="text-center px-1.5 py-1 font-bold w-10">Moy.</th>
                                            <th className="text-center px-1.5 py-1 font-bold w-11">Mauv.</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {EQUIPMENT_ITEMS.map((item) => {
                                            const entry = order.equipmentInspection.find(
                                                (e) => e.key === item.key || e.label === item.label
                                            );
                                            const st = entry?.status || "Bon";
                                            return (
                                                <tr key={item.key} className="border-b border-gray-200 last:border-0">
                                                    <td className="px-2 py-1 font-medium">
                                                        {item.label}
                                                        {entry?.note ? (
                                                            <span className="text-[9px] text-gray-500">
                                                                {" "}
                                                                ({entry.note})
                                                            </span>
                                                        ) : null}
                                                    </td>
                                                    {(["Bon", "Moyen", "Mauvais"] as const).map((val) => (
                                                        <td key={val} className="text-center py-1">
                                                            <span
                                                                className={`inline-block w-3 h-3 border border-gray-800 ${
                                                                    st === val ? "bg-gray-900" : "bg-white"
                                                                }`}
                                                            />
                                                        </td>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="col-span-6 border border-gray-400">
                                <div className="bg-gray-100 border-b border-gray-400 px-2.5 py-1 text-[10px] font-bold uppercase">
                                    Travaux &amp; points à contrôler
                                </div>
                                <div className="p-2 grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px]">
                                    {REQUESTED_WORKS_CATALOG.map((item) => {
                                        const matched = order.requestedWorks.find(
                                            (w) => w.key === item.key || w.label === item.label
                                        );
                                        const checked = Boolean(matched?.checked);
                                        return (
                                            <div key={item.key} className="flex items-start gap-1.5">
                                                <span
                                                    className={`inline-block w-3 h-3 mt-0.5 border border-gray-800 shrink-0 ${
                                                        checked ? "bg-gray-900" : "bg-white"
                                                    }`}
                                                />
                                                <span className={checked ? "font-bold" : ""}>
                                                    {item.label}
                                                    {matched?.details ? ` : ${matched.details}` : ""}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Observations */}
                        <div className="mt-2.5 border border-gray-400 avoid-page-break">
                            <div className="bg-gray-100 border-b border-gray-400 px-2.5 py-1 text-[10px] font-bold uppercase">
                                Observations, demandes client &amp; réserves
                            </div>
                            <div className="p-2.5 min-h-[62px] text-[10.5px] whitespace-pre-wrap">
                                {order.observations || "Aucune observation particulière mentionnée."}
                            </div>
                        </div>

                        {/* 3 Blocs Signature */}
                        <div className="mt-3 grid grid-cols-3 gap-3 avoid-page-break">
                            {[
                                { label: "CLIENT", signed: order.signedByClient },
                                { label: "CHAUFFEUR", signed: order.signedByDriver },
                                { label: "RÉPARATEUR", signed: order.signedByRepairer },
                            ].map((sig) => (
                                <div key={sig.label} className="border border-gray-400 h-28 flex flex-col">
                                    <div className="bg-gray-100 border-b border-gray-400 py-1 text-center text-[10px] font-bold uppercase">
                                        {sig.label}
                                    </div>
                                    <div className="p-2 flex-1 flex flex-col justify-between text-[9px] text-gray-500">
                                        <span>
                                            {sig.signed
                                                ? "✓ Signature recueillie"
                                                : "Lu et approuvé — Date & signature :"}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="mt-3 pt-1.5 border-t border-gray-300 text-center text-[9px] text-gray-500">
                            {prefs.garageName} • NINEA : {prefs.ninea} • Document officiel de réception atelier ({order.orderNumber})
                        </div>
                    </div>
                </div>
            </div>
        </Dialog>
    );
}
