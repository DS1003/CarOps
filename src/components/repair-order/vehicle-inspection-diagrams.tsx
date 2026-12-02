"use client";

import { useState, useRef } from "react";
import {
    DAMAGE_TYPES,
    VEHICLE_VIEWS,
    VehicleAnnotationData,
    VehicleViewId,
} from "@/lib/repair-order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash, Plus, Edit } from "reicon-react";
import { cn } from "@/lib/utils";

/**
 * Technical car blueprints drawn on a unified 240x120 viewBox so normalized
 * coordinates (posX 0..100, posY 0..100) align identically in interactive UI,
 * HTML A4 print preview, and PDF export.
 */
export function VehicleBlueprintSvg({
    view,
    className = "w-full h-auto",
}: {
    view: VehicleViewId;
    className?: string;
}) {
    if (view === "side") {
        return (
            <svg viewBox="0 0 240 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {/* Ground baseline */}
                <line x1="12" y1="96" x2="228" y2="96" strokeOpacity="0.25" strokeDasharray="3 3" strokeWidth="1" />
                {/* Main side body silhouette */}
                <path d="M24 76 L26 60 Q28 52 44 50 L74 47 L96 29 Q104 24 128 24 L156 25 Q172 26 184 44 L208 49 Q218 52 219 64 L219 77 Q219 82 211 82 L198 82 A17 17 0 0 0 164 82 L84 82 A17 17 0 0 0 50 82 L31 82 Q24 82 24 76 Z" />
                {/* Cabin windows */}
                <path d="M82 47 L101 31 Q106 28 124 28 L127 28 L127 47 Z" strokeWidth="1.2" />
                <path d="M133 28 L153 29 Q164 30 174 46 L133 47 Z" strokeWidth="1.2" />
                {/* Door seam & handles */}
                <line x1="129" y1="47" x2="128" y2="81" strokeWidth="1" strokeOpacity="0.65" />
                <line x1="80" y1="47" x2="82" y2="79" strokeWidth="1" strokeOpacity="0.5" />
                <line x1="176" y1="47" x2="173" y2="75" strokeWidth="1" strokeOpacity="0.5" />
                <line x1="108" y1="54" x2="118" y2="54" strokeWidth="1.4" />
                <line x1="150" y1="54" x2="160" y2="54" strokeWidth="1.4" />
                {/* Headlight & taillight */}
                <path d="M25 58 L35 58 L33 65 L25 65" strokeWidth="1.1" />
                <path d="M218 56 L207 56 L209 64 L218 64" strokeWidth="1.1" />
                {/* Side mirror */}
                <ellipse cx="91" cy="48" rx="4.5" ry="2.8" fill="white" strokeWidth="1.2" />
                {/* Front & Rear Wheels */}
                <circle cx="67" cy="82" r="14.5" fill="white" strokeWidth="1.8" />
                <circle cx="67" cy="82" r="8" strokeWidth="1.1" />
                <circle cx="181" cy="82" r="14.5" fill="white" strokeWidth="1.8" />
                <circle cx="181" cy="82" r="8" strokeWidth="1.1" />
            </svg>
        );
    }

    if (view === "front") {
        return (
            <svg viewBox="0 0 240 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <line x1="30" y1="102" x2="210" y2="102" strokeOpacity="0.25" strokeDasharray="3 3" strokeWidth="1" />
                {/* Left & Right Mirrors */}
                <path d="M54 45 L42 42 L42 50 L53 51" strokeWidth="1.2" />
                <path d="M186 45 L198 42 L198 50 L187 51" strokeWidth="1.2" />
                {/* Wheels */}
                <rect x="54" y="80" width="18" height="22" rx="3" fill="white" strokeWidth="1.6" />
                <rect x="168" y="80" width="18" height="22" rx="3" fill="white" strokeWidth="1.6" />
                {/* Cabin & Body */}
                <path d="M53 56 L66 26 Q72 18 120 18 Q168 18 174 26 L187 56 Q192 62 192 78 L192 86 Q192 92 184 92 L56 92 Q48 92 48 86 L48 78 Q48 62 53 56 Z" fill="white" />
                {/* Windshield */}
                <path d="M62 50 L72 25 Q77 22 120 22 Q163 22 168 25 L178 50 Z" strokeWidth="1.2" />
                {/* Hood lines */}
                <path d="M64 53 Q120 49 176 53" strokeWidth="1" strokeOpacity="0.6" />
                {/* Headlights */}
                <path d="M54 62 L76 64 L73 72 L53 71 Z" strokeWidth="1.3" />
                <path d="M186 62 L164 64 L167 72 L187 71 Z" strokeWidth="1.3" />
                {/* Grille & Plate */}
                <rect x="92" y="61" width="56" height="14" rx="4" strokeWidth="1.3" />
                <line x1="94" y1="68" x2="146" y2="68" strokeWidth="1" strokeOpacity="0.5" />
                <rect x="103" y="79" width="34" height="7" rx="1.5" strokeWidth="1.1" />
                {/* Fog lights */}
                <circle cx="66" cy="83" r="3.5" strokeWidth="1.1" />
                <circle cx="174" cy="83" r="3.5" strokeWidth="1.1" />
            </svg>
        );
    }

    if (view === "rear") {
        return (
            <svg viewBox="0 0 240 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <line x1="30" y1="102" x2="210" y2="102" strokeOpacity="0.25" strokeDasharray="3 3" strokeWidth="1" />
                {/* Mirrors */}
                <path d="M54 45 L42 42 L42 50 L53 51" strokeWidth="1.2" />
                <path d="M186 45 L198 42 L198 50 L187 51" strokeWidth="1.2" />
                {/* Wheels */}
                <rect x="54" y="80" width="18" height="22" rx="3" fill="white" strokeWidth="1.6" />
                <rect x="168" y="80" width="18" height="22" rx="3" fill="white" strokeWidth="1.6" />
                {/* Body */}
                <path d="M53 55 L68 25 Q74 18 120 18 Q166 18 172 25 L187 55 Q192 62 192 78 L192 86 Q192 92 184 92 L56 92 Q48 92 48 86 L48 78 Q48 62 53 55 Z" fill="white" />
                {/* Rear window */}
                <path d="M67 48 L75 26 Q80 23 120 23 Q160 23 165 26 L173 48 Z" strokeWidth="1.2" />
                {/* Tail lights */}
                <path d="M53 57 L82 59 L79 69 L52 68 Z" strokeWidth="1.3" />
                <path d="M187 57 L158 59 L161 69 L188 68 Z" strokeWidth="1.3" />
                {/* Trunk & Plate */}
                <path d="M62 76 L178 76" strokeWidth="1" strokeOpacity="0.6" />
                <rect x="101" y="62" width="38" height="9" rx="1.5" strokeWidth="1.1" />
                {/* Exhaust tips */}
                <ellipse cx="70" cy="90" rx="5" ry="2.2" strokeWidth="1.1" />
                <ellipse cx="170" cy="90" rx="5" ry="2.2" strokeWidth="1.1" />
            </svg>
        );
    }

    // "top" (Vue supérieure)
    return (
        <svg viewBox="0 0 240 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {/* Outer vehicle contour (horizontal orientation: front left -> rear right) */}
            <path d="M22 40 Q22 25 46 23 L194 23 Q218 25 218 42 L218 78 Q218 95 194 97 L46 97 Q22 95 22 80 Z" />
            {/* Side Mirrors */}
            <path d="M72 23 L70 14 L80 15 L80 23" strokeWidth="1.2" />
            <path d="M72 97 L70 106 L80 105 L80 97" strokeWidth="1.2" />
            {/* Hood creases */}
            <path d="M30 34 Q52 36 68 38" strokeWidth="1" strokeOpacity="0.55" />
            <path d="M30 86 Q52 84 68 82" strokeWidth="1" strokeOpacity="0.55" />
            {/* Front Windshield */}
            <path d="M68 32 Q76 60 68 88 L95 85 Q100 60 95 35 Z" strokeWidth="1.2" />
            {/* Roof panel */}
            <rect x="97" y="34" width="66" height="52" rx="4" strokeWidth="1.1" strokeOpacity="0.8" />
            {/* Rear Windshield */}
            <path d="M165 34 L190 31 Q196 60 190 89 L165 86 Z" strokeWidth="1.2" />
            {/* Wheel arches indicators */}
            <line x1="42" y1="23" x2="62" y2="23" strokeWidth="2.5" />
            <line x1="176" y1="23" x2="196" y2="23" strokeWidth="2.5" />
            <line x1="42" y1="97" x2="62" y2="97" strokeWidth="2.5" />
            <line x1="176" y1="97" x2="196" y2="97" strokeWidth="2.5" />
            {/* Front direction label */}
            <text x="45" y="63" fontSize="8" fill="currentColor" stroke="none" opacity="0.45" textAnchor="middle" fontWeight="700">AV</text>
            <text x="204" y="63" fontSize="8" fill="currentColor" stroke="none" opacity="0.45" textAnchor="middle" fontWeight="700">AR</text>
        </svg>
    );
}

interface VehicleInspectionDiagramsProps {
    annotations: VehicleAnnotationData[];
    onChange: (next: VehicleAnnotationData[]) => void;
    readOnly?: boolean;
}

export function VehicleInspectionDiagrams({
    annotations,
    onChange,
    readOnly = false,
}: VehicleInspectionDiagramsProps) {
    const [activeView, setActiveView] = useState<VehicleViewId>("side");
    const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
    const [draftMarker, setDraftMarker] = useState<VehicleAnnotationData | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const viewAnnotations = annotations
        .map((ann, globalIndex) => ({ ...ann, globalIndex }))
        .filter((a) => a.view === activeView);

    const handleDiagramClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (readOnly) return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0 || rect.height === 0) return;

        const posX = Math.max(2, Math.min(98, Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10));
        const posY = Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10));

        setSelectedIdx(null);
        setDraftMarker({
            view: activeView,
            damageType: "Rayure",
            posX,
            posY,
            description: "",
            comment: "",
        });
    };

    const handleSaveMarker = () => {
        if (!draftMarker) return;
        if (selectedIdx !== null) {
            const next = annotations.map((item, idx) => (idx === selectedIdx ? draftMarker : item));
            onChange(next);
        } else {
            onChange([...annotations, draftMarker]);
        }
        setDraftMarker(null);
        setSelectedIdx(null);
    };

    const handleEditExisting = (globalIndex: number, e: React.MouseEvent) => {
        e.stopPropagation();
        const target = annotations[globalIndex];
        if (!target) return;
        setActiveView(target.view);
        setSelectedIdx(globalIndex);
        setDraftMarker({ ...target });
    };

    const handleDelete = (globalIndex: number, e?: React.MouseEvent) => {
        e?.stopPropagation();
        onChange(annotations.filter((_, i) => i !== globalIndex));
        if (selectedIdx === globalIndex) {
            setDraftMarker(null);
            setSelectedIdx(null);
        }
    };

    return (
        <div className="space-y-4">
            {/* View selector tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5 bg-gray-100 p-1 rounded-xl">
                    {VEHICLE_VIEWS.map((v) => {
                        const count = annotations.filter((a) => a.view === v.id).length;
                        return (
                            <button
                                key={v.id}
                                type="button"
                                onClick={() => setActiveView(v.id)}
                                className={cn(
                                    "px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
                                    activeView === v.id
                                        ? "bg-white text-gray-900 shadow-xs"
                                        : "text-gray-600 hover:text-gray-900"
                                )}
                            >
                                <span>{v.label}</span>
                                {count > 0 && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary text-white">
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
                {!readOnly && (
                    <span className="text-[11px] font-medium text-gray-500">
                        Cliquez ou touchez une zone du véhicule pour signaler une anomalie
                    </span>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Interactive blueprint canvas */}
                <div className="lg:col-span-7">
                    <div
                        ref={containerRef}
                        onClick={handleDiagramClick}
                        className={cn(
                            "relative w-full aspect-[2/1] bg-gray-50/70 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center p-3 select-none overflow-hidden",
                            !readOnly && "cursor-crosshair hover:border-gray-300"
                        )}
                    >
                        <VehicleBlueprintSvg
                            view={activeView}
                            className="w-full h-full text-gray-700 pointer-events-none"
                        />

                        {/* Existing markers for current view */}
                        {viewAnnotations.map((m) => {
                            const isSelected = selectedIdx === m.globalIndex;
                            return (
                                <button
                                    key={`${m.view}-${m.globalIndex}`}
                                    type="button"
                                    onClick={(e) => {
                                        if (!readOnly) handleEditExisting(m.globalIndex, e);
                                    }}
                                    title={`${m.damageType}${m.description ? ` — ${m.description}` : ""}`}
                                    style={{ left: `${m.posX}%`, top: `${m.posY}%` }}
                                    className={cn(
                                        "absolute -translate-x-1/2 -translate-y-1/2 h-7 w-7 rounded-full font-bold text-[11px] flex items-center justify-center border-2 border-white shadow-md transition-transform cursor-pointer",
                                        isSelected
                                            ? "bg-gray-900 text-white scale-115 ring-2 ring-primary"
                                            : "bg-primary text-white hover:scale-110"
                                    )}
                                >
                                    {m.globalIndex + 1}
                                </button>
                            );
                        })}

                        {/* Draft placement pin */}
                        {draftMarker && selectedIdx === null && draftMarker.view === activeView && (
                            <div
                                style={{ left: `${draftMarker.posX}%`, top: `${draftMarker.posY}%` }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-amber-500 text-white border-2 border-white shadow-md flex items-center justify-center animate-pulse pointer-events-none"
                            >
                                <Plus className="h-3.5 w-3.5" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Marker editor / summary panel */}
                <div className="lg:col-span-5 space-y-3">
                    {draftMarker && !readOnly ? (
                        <div className="bg-white rounded-2xl border border-primary/30 shadow-xs p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-900">
                                    {selectedIdx !== null
                                        ? `Modifier l'anomalie #${selectedIdx + 1}`
                                        : "Nouvelle anomalie détectée"}
                                </span>
                                <span className="text-[11px] text-gray-400 font-mono">
                                    X:{draftMarker.posX.toFixed(0)}% Y:{draftMarker.posY.toFixed(0)}%
                                </span>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-gray-600">Type d&apos;anomalie *</label>
                                <select
                                    value={draftMarker.damageType}
                                    onChange={(e) => setDraftMarker({ ...draftMarker, damageType: e.target.value })}
                                    className="w-full h-10 rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-semibold text-gray-900"
                                >
                                    {DAMAGE_TYPES.map((dt) => (
                                        <option key={dt} value={dt}>
                                            {dt}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-gray-600">Zone / Description</label>
                                <Input
                                    value={draftMarker.description || ""}
                                    onChange={(e) => setDraftMarker({ ...draftMarker, description: e.target.value })}
                                    placeholder="Ex: Portière avant droite"
                                    className="h-9 text-xs rounded-xl bg-gray-50 border-gray-200"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-gray-600">Commentaire (facultatif)</label>
                                <Input
                                    value={draftMarker.comment || ""}
                                    onChange={(e) => setDraftMarker({ ...draftMarker, comment: e.target.value })}
                                    placeholder="Précisions complémentaires..."
                                    className="h-9 text-xs rounded-xl bg-gray-50 border-gray-200"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                                {selectedIdx !== null && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => handleDelete(selectedIdx)}
                                        className="h-9 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl mr-auto"
                                    >
                                        <Trash className="h-3.5 w-3.5 mr-1" /> Supprimer
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setDraftMarker(null);
                                        setSelectedIdx(null);
                                    }}
                                    className="h-9 px-3 text-xs font-semibold rounded-xl"
                                >
                                    Annuler
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleSaveMarker}
                                    className="h-9 px-4 text-xs font-semibold bg-gray-900 hover:bg-black text-white rounded-xl"
                                >
                                    Enregistrer
                                </Button>
                            </div>
                        </div>
                    ) : null}

                    {/* Annotations list across all 4 views */}
                    <div className="bg-gray-50/70 rounded-2xl border border-gray-200/80 p-3.5 space-y-2 max-h-[260px] overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                Points signalés ({annotations.length})
                            </span>
                        </div>
                        {annotations.length === 0 ? (
                            <p className="text-xs text-gray-400 py-4 text-center">
                                Aucune anomalie visuellement marquée.
                            </p>
                        ) : (
                            <div className="space-y-1.5">
                                {annotations.map((ann, idx) => {
                                    const viewLabel =
                                        VEHICLE_VIEWS.find((v) => v.id === ann.view)?.label || ann.view;
                                    return (
                                        <div
                                            key={`${ann.view}-${idx}`}
                                            className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-gray-200/70 text-xs"
                                        >
                                            <div className="flex items-start gap-2.5 min-w-0">
                                                <span className="h-5 w-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                                    {idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-gray-900 truncate">
                                                        {ann.damageType}
                                                        {ann.description ? ` — ${ann.description}` : ""}
                                                    </div>
                                                    <div className="text-[11px] text-gray-500 truncate">
                                                        {viewLabel}
                                                        {ann.comment ? ` • ${ann.comment}` : ""}
                                                    </div>
                                                </div>
                                            </div>
                                            {!readOnly && (
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleEditExisting(idx, e)}
                                                        aria-label="Modifier l'annotation"
                                                        className="p-1.5 text-gray-400 hover:text-gray-800 rounded-lg hover:bg-gray-100 cursor-pointer"
                                                    >
                                                        <Edit className="h-3.5 w-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDelete(idx, e)}
                                                        aria-label="Supprimer l'annotation"
                                                        className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                                                    >
                                                        <Trash className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
