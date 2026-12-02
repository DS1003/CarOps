"use client";

import { useState, useMemo } from "react";
import {
    Car,
    CheckCircle,
    Printer,
    ArrowLeft,
    Loader,
    Banknote,
    FileText,
    Plus,
    Minus,
    Trash,
    Edit,
    ShieldCheck,
    Clock,
    AlertTriangle,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { PaymentMethodSelector } from "@/components/ui/payment-method-selector";
import { AddProductDialog } from "@/components/interventions/add-product-dialog";
import { RepairOrderPreviewModal } from "@/components/repair-order/repair-order-preview-modal";
import { VehicleInspectionDiagrams } from "@/components/repair-order/vehicle-inspection-diagrams";
import { ActionConfirmDialog, FeedbackDialog } from "@/components/modals/feedback-dialogs";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
    updateIntervention,
    updateInterventionProduct,
    removeInterventionProduct,
    saveRepairOrder,
} from "@/app/actions/interventions";
import { createInvoice, finalizeInvoice, updateInvoiceStatus } from "@/app/actions/invoices";
import { generateInvoicePdf } from "@/lib/pdf-invoice";
import {
    SerializedProduct,
    formatQuantityWithUnit,
    getConditionBadgeClass,
    getConditionLabel,
    getMovementTypeLabel,
    getUnitSymbol,
    isDecimalUnit,
    parseDecimalInput,
    roundMoney,
    roundQty,
} from "@/lib/inventory";
import {
    EQUIPMENT_STATES,
    FUEL_LEVELS,
    GENERAL_CONDITIONS,
    SerializedRepairOrder,
    buildDefaultEquipmentInspection,
    buildDefaultRequestedWorks,
    normalizeFuelLevel,
    splitFullName,
} from "@/lib/repair-order";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
    "Terminé": "bg-emerald-50 text-emerald-700 border-emerald-200",
    "En cours": "bg-blue-50 text-blue-700 border-blue-200",
    "En attente": "bg-amber-50 text-amber-700 border-amber-200",
    "Facturée": "bg-purple-50 text-purple-700 border-purple-200",
};

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function InterventionDetailView({
    intervention: initialIntervention,
    catalogProducts = [],
    userRole = "ADMIN",
}: {
    intervention: any;
    catalogProducts?: SerializedProduct[];
    userRole?: string;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const basePrefix = useMemo(() => {
        if (pathname?.startsWith("/reception")) return "/reception";
        if (pathname?.startsWith("/secretaire")) return "/secretaire";
        if (pathname?.startsWith("/atelier")) return "/atelier";
        return "/admin";
    }, [pathname]);

    const [intervention, setIntervention] = useState<any>(initialIntervention);
    const [updating, setUpdating] = useState(false);
    const [busyItemId, setBusyItemId] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    // Product add / edit / remove modals
    const [addProductOpen, setAddProductOpen] = useState(false);
    const [editingLine, setEditingLine] = useState<any | null>(null);
    const [removingLine, setRemovingLine] = useState<any | null>(null);
    const [confirmFinalizeOpen, setConfirmFinalizeOpen] = useState(false);
    const [feedbackModalError, setFeedbackModalError] = useState<string | null>(null);
    const [editQtyInput, setEditQtyInput] = useState("");
    const [editPriceInput, setEditPriceInput] = useState("");

    // Billing / Payment Modal
    const [billModalOpen, setBillModalOpen] = useState(false);
    const [billAmount, setBillAmount] = useState<string>(String(initialIntervention.cost || 0));
    const [billMode, setBillMode] = useState<"Payée" | "En attente">("Payée");
    const [payMethod, setPayMethod] = useState("Espèces");
    const [payDate, setPayDate] = useState(() => getDefaultDateTimeLocal());
    const [submittingBill, setSubmittingBill] = useState(false);

    // Repair Order preview & constat edit modals
    const [roPreviewOpen, setRoPreviewOpen] = useState(
        searchParams?.get("or") === "preview" && Boolean(initialIntervention.repairOrder)
    );
    const [roEditOpen, setRoEditOpen] = useState(false);
    const [savingRo, setSavingRo] = useState(false);
    const [roDraft, setRoDraft] = useState(() => {
        const ro: SerializedRepairOrder | null = initialIntervention.repairOrder || null;
        const split = splitFullName(initialIntervention.client?.name);
        return {
            receivedAt: (ro?.receivedAt || initialIntervention.dateIn || new Date().toISOString()).slice(0, 16),
            clientLastName: ro?.clientLastName || split.lastName,
            clientFirstName: ro?.clientFirstName || split.firstName,
            clientPhone: ro?.clientPhone || initialIntervention.client?.phone || "",
            clientAddress:
                ro?.clientAddress ||
                [initialIntervention.client?.address, initialIntervention.client?.city]
                    .filter(Boolean)
                    .join(", "),
            vehicleBrand: ro?.vehicleBrand || initialIntervention.vehicle?.brand || "",
            vehicleModel: ro?.vehicleModel || initialIntervention.vehicle?.model || "",
            vehiclePlate: ro?.vehiclePlate || initialIntervention.vehicle?.plate || "",
            vehicleVin: ro?.vehicleVin || initialIntervention.vehicle?.vin || "",
            vehicleMileage: ro?.vehicleMileage ?? initialIntervention.vehicle?.mileage ?? 0,
            vehicleFirstRegDate: ro?.vehicleFirstRegDate ? ro.vehicleFirstRegDate.slice(0, 10) : "",
            technicalControlValidUntil: ro?.technicalControlValidUntil
                ? ro.technicalControlValidUntil.slice(0, 10)
                : "",
            insuranceValidUntil: ro?.insuranceValidUntil ? ro.insuranceValidUntil.slice(0, 10) : "",
            generalCondition: (ro?.generalCondition || "Propre") as "Propre" | "Sale" | "Très sale",
            fuelLevel: normalizeFuelLevel(ro?.fuelLevel || initialIntervention.fuelLevel),
            equipmentInspection: ro?.equipmentInspection || buildDefaultEquipmentInspection(),
            requestedWorks: ro?.requestedWorks || buildDefaultRequestedWorks(),
            observations: ro?.observations || initialIntervention.symptoms || "",
            annotations: ro?.annotations || [],
        };
    });

    const status = intervention.status;
    const invoice = intervention.invoice || null;
    const repairOrder: SerializedRepairOrder | null = intervention.repairOrder || null;
    const client = intervention.client;
    const vehicle = intervention.vehicle;
    const code =
        invoice?.customId ||
        intervention.customId ||
        `INT-${intervention.id.slice(0, 6).toUpperCase()}`;
    const paymentStatus = invoice?.status || "Non facturée";

    const isInvoiceLocked = Boolean(
        invoice && (invoice.status === "Payée" || invoice.status === "Annulée" || invoice.isFinalized)
    );
    const canEditPrice = userRole === "ADMIN" || userRole === "SECRETAIRE";
    const canManageBilling = userRole === "ADMIN" || userRole === "SECRETAIRE" || userRole === "RECEPTION";

    const servicesList: string[] = Array.isArray(intervention.services)
        ? intervention.services
        : intervention.type
            ? [intervention.type]
            : [];

    const itemLines: any[] = Array.isArray(intervention.items) && intervention.items.length > 0
        ? intervention.items
        : Array.isArray(intervention.products)
            ? intervention.products.map((p: any, idx: number) => ({
                id: p.itemId || `legacy-${idx}`,
                isLegacy: !p.itemId,
                productName: p.name,
                productReference: p.reference || null,
                condition: p.condition || "NEUF",
                unit: p.unit || "Unité",
                quantity: Number(p.quantity) || 1,
                unitPrice: Number(p.price) || 0,
                totalPrice: roundMoney((Number(p.price) || 0) * (Number(p.quantity) || 1)),
            }))
            : [];

    const productsSubtotal = roundMoney(
        itemLines.reduce((sum, it) => sum + Number(it.totalPrice ?? it.unitPrice * it.quantity), 0)
    );
    const totalCost = roundMoney(Number(invoice?.amount ?? intervention.cost ?? 0));
    const paidAmount = roundMoney(Number(invoice?.paidAmount ?? (invoice?.status === "Payée" ? totalCost : 0)));
    const remainingAmount = Math.max(0, roundMoney(totalCost - paidAmount));

    const handleStatusChange = async (newStatus: string) => {
        setUpdating(true);
        const payload: any = { status: newStatus };
        if (newStatus === "Terminé") {
            payload.dateOut = new Date().toISOString();
        }
        const res = await updateIntervention(intervention.id, payload);
        if (res.success && res.data) {
            setIntervention((prev: any) => ({ ...prev, status: newStatus, dateOut: res.data.dateOut }));
            router.refresh();
        } else {
            setFeedbackModalError(res.error || "Erreur lors de la mise à jour");
        }
        setUpdating(false);
    };

    const handleStepItemQty = async (line: any, direction: 1 | -1) => {
        if (line.isLegacy || isInvoiceLocked) return;
        const step = isDecimalUnit(line.unit) ? 0.5 : 1;
        const nextQty = roundQty(line.quantity + direction * step);
        if (nextQty <= 0) return;
        setBusyItemId(line.id);
        setActionError(null);
        const res = await updateInterventionProduct({ itemId: line.id, quantity: nextQty });
        setBusyItemId(null);
        if (!res.success) {
            setActionError(res.error || "Impossible de modifier la quantité.");
            return;
        }
        if (res.data) setIntervention(res.data);
        router.refresh();
    };

    const handleOpenEditLine = (line: any) => {
        if (line.isLegacy || isInvoiceLocked) return;
        setEditingLine(line);
        setEditQtyInput(String(line.quantity).replace(".", ","));
        setEditPriceInput(String(line.unitPrice));
        setActionError(null);
    };

    const handleSaveEditLine = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingLine) return;
        const parsedQty = parseDecimalInput(editQtyInput);
        if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
            setActionError("La quantité doit être strictement positive.");
            return;
        }
        const parsedPrice = canEditPrice ? parseDecimalInput(editPriceInput) : editingLine.unitPrice;
        if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
            setActionError("Le prix unitaire ne peut pas être négatif.");
            return;
        }
        setBusyItemId(editingLine.id);
        const res = await updateInterventionProduct({
            itemId: editingLine.id,
            quantity: roundQty(parsedQty),
            unitPrice: canEditPrice ? roundMoney(parsedPrice) : undefined,
        });
        setBusyItemId(null);
        if (!res.success) {
            setActionError(res.error || "Erreur de mise à jour.");
            return;
        }
        if (res.data) setIntervention(res.data);
        setEditingLine(null);
        router.refresh();
    };

        const handleRemoveLine = (line: any) => {
            if (line.isLegacy || isInvoiceLocked) return;
            if (!confirm(`Retirer "${line.productName}" et restituer ${formatQuantityWithUnit(line.quantity, line.unit)} en stock ?`)) {
                return;
            }
            setBusyItemId(line.id);
            setRemovingLine(line);
        };

        const handleConfirmRemoveLine = async () => {
            if (!removingLine) return;
            const target = removingLine;
            setBusyItemId(target.id);
            setActionError(null);
            const res = await removeInterventionProduct(line.id);
            const res = await removeInterventionProduct(target.id);
            setBusyItemId(null);
            setRemovingLine(null);
            if (!res.success) {
                setActionError(res.error || "Erreur lors de la suppression.");
                return;
            }
            if (res.data) setIntervention(res.data);
            router.refresh();
        };

        const handleSaveRepairOrder = async (openPreviewAfter = false) => {
            setSavingRo(true);
            const res = await saveRepairOrder(intervention.id, {
                receivedAt: roDraft.receivedAt ? new Date(roDraft.receivedAt).toISOString() : undefined,
                clientLastName: roDraft.clientLastName || null,
                clientFirstName: roDraft.clientFirstName || null,
                clientPhone: roDraft.clientPhone || null,
                clientAddress: roDraft.clientAddress || null,
                vehicleBrand: roDraft.vehicleBrand || null,
                vehicleModel: roDraft.vehicleModel || null,
                vehiclePlate: roDraft.vehiclePlate || null,
                vehicleVin: roDraft.vehicleVin || null,
                vehicleMileage: Number(roDraft.vehicleMileage) || 0,
                vehicleFirstRegDate: roDraft.vehicleFirstRegDate || null,
                technicalControlValidUntil: roDraft.technicalControlValidUntil || null,
                insuranceValidUntil: roDraft.insuranceValidUntil || null,
                generalCondition: roDraft.generalCondition,
                fuelLevel: roDraft.fuelLevel,
                equipmentInspection: roDraft.equipmentInspection,
                requestedWorks: roDraft.requestedWorks,
                observations: roDraft.observations,
                annotations: roDraft.annotations,
            });
            setSavingRo(false);
            if (!res.success) {
                alert(res.error || "Erreur lors de l'enregistrement du constat.");
                setFeedbackModalError(res.error || "Erreur lors de l'enregistrement du constat.");
                return;
            }
            setIntervention((prev: any) => ({ ...prev, repairOrder: res.data }));
            setRoEditOpen(false);
            if (openPreviewAfter) setRoPreviewOpen(true);
            router.refresh();
        };

        const handleFinalizeInvoice = async () => {
            const handleFinalizeInvoice = () => {
                if (!invoice || invoice.isFinalized) return;
                if (!confirm("Finaliser cette facture ? L'ajout ou la modification de produits sur cette intervention sera ensuite verrouillé.")) {
                    return;
                }
                setConfirmFinalizeOpen(true);
            };

            const handleConfirmFinalizeInvoice = async () => {
                if (!invoice || invoice.isFinalized) return;
                setUpdating(true);
                const res = await finalizeInvoice(invoice.id);
                setUpdating(false);
                setConfirmFinalizeOpen(false);
                if (res.success && res.data) {
                    setIntervention((prev: any) => ({ ...prev, invoice: res.data }));
                    router.refresh();
                } else {
                    alert(res.error || "Erreur");
                    setFeedbackModalError(res.error || "Erreur lors de la finalisation de la facture.");
                }
            };

            const handleConfirmBillOrPay = async () => {
                setSubmittingBill(true);
                if (!invoice) {
                    const amt = Math.max(0, Number(billAmount) || 0);
                    const res = await createInvoice({
                        interventionId: intervention.id,
                        amount: amt,
                        status: billMode,
                        method: billMode === "Payée" ? payMethod : null,
                        date: payDate,
                    });
                    setSubmittingBill(false);
                    if (res.success && res.data) {
                        setIntervention((prev: any) => ({ ...prev, invoice: res.data, status: "Facturée" }));
                        setBillModalOpen(false);
                        router.refresh();
                    } else {
                        alert(res.error || "Erreur lors de la facturation");
                        setFeedbackModalError(res.error || "Erreur lors de la facturation");
                    }
                } else {
                    const res = await updateInvoiceStatus(invoice.id, "Payée", {
                        method: payMethod,
                        date: payDate,
                    });
                    setSubmittingBill(false);
                    if (res.success && res.data) {
                        setIntervention((prev: any) => ({ ...prev, invoice: res.data, status: "Facturée" }));
                        setBillModalOpen(false);
                        router.refresh();
                    } else {
                        alert(res.error || "Erreur lors de l'encaissement");
                        setFeedbackModalError(res.error || "Erreur lors de l'encaissement");
                    }
                }
            };

            const handlePrintInvoice = async () => {
                const snapshotLines = Array.isArray(invoice?.itemsSnapshot) ? invoice.itemsSnapshot : null;
                const lines = snapshotLines
                    ? snapshotLines.map((l: any) => ({
                        description: l.description,
                        category: l.category || "Article",
                        condition: l.condition || null,
                        unit: l.unit || null,
                        quantity: Number(l.quantity) || 1,
                        unitPriceHT: Number(l.unitPriceHT ?? Number(l.unitPrice || 0) / 1.2),
                    }))
                    : [
                        ...servicesList.map((s) => ({
                            description: s,
                            category: "Prestation",
                            condition: null,
                            unit: "Prestation",
                            quantity: 1,
                            unitPriceHT: 0,
                        })),
                        ...itemLines.map((p) => ({
                            description: p.productName,
                            category: "Pièce / Produit",
                            condition: getConditionLabel(p.condition),
                            unit: p.unit || "Unité",
                            quantity: Number(p.quantity),
                            unitPriceHT: Number(p.unitPrice) / 1.2,
                        })),
                    ];

                await generateInvoicePdf({
                    documentTitle: invoice
                        ? paymentStatus === "Payée"
                            ? "FACTURE ACQUITTÉE"
                            : "FACTURE CLIENT"
                        : "DEVIS / RÉCAPITULATIF INTERVENTION",
                    documentNumber: code,
                    issueDate: invoice?.date || intervention.dateIn,
                    interventionStatus: status,
                    paymentStatus,
                    paymentMethod: invoice?.method || null,
                    client: {
                        name: client.name,
                        phone: client.phone,
                        email: client.email,
                        address: client.address,
                        city: client.city,
                    },
                    vehicle: {
                        brand: vehicle.brand,
                        model: vehicle.model,
                        plate: vehicle.plate,
                        year: vehicle.year,
                        mileage: vehicle.mileage,
                    },
                    lines,
                    totalAmount: totalCost,
                    notes: intervention.symptoms,
                });
            };

            return (
                <div className="space-y-6 pb-16 max-w-[1400px] mx-auto">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <Link href={`${basePrefix}/intervention`}>
                                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-gray-200">
                                    <ArrowLeft className="h-4 w-4" />
                                </Button>
                            </Link>
                            <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                                        Intervention {code}
                                    </h1>
                                    <span
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold border ${STATUS_STYLE[status] || "bg-gray-50 text-gray-700 border-gray-200"
                                            }`}
                                    >
                                        {status}
                                    </span>
                                    <span
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold border ${paymentStatus === "Payée"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : paymentStatus === "En attente"
                                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                                : paymentStatus === "En retard"
                                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                                    : "bg-gray-100 text-gray-600 border-gray-200"
                                            }`}
                                    >
                                        Paiement : {paymentStatus}
                                        {invoice?.method && paymentStatus === "Payée" ? ` (${invoice.method})` : ""}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    Créée le{" "}
                                    {new Date(intervention.dateIn).toLocaleString("fr-FR", {
                                        dateStyle: "short",
                                        timeStyle: "short",
                                    })}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                onClick={handlePrintInvoice}
                                className="h-10 px-4 rounded-xl border-gray-200 gap-2 font-semibold"
                            >
                                <Printer className="h-4 w-4" /> Facture PDF
                            </Button>
                            {status === "En attente" && (
                                <Button
                                    disabled={updating}
                                    onClick={() => handleStatusChange("En cours")}
                                    className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2"
                                >
                                    {updating ? <Loader className="h-4 w-4 animate-spin" /> : "Démarrer"}
                                </Button>
                            )}
                            {status !== "Terminé" && status !== "Facturée" && (
                                <Button
                                    disabled={updating}
                                    onClick={() => handleStatusChange("Terminé")}
                                    className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2"
                                >
                                    {updating ? (
                                        <Loader className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <>
                                            <CheckCircle className="h-4 w-4" /> Terminer
                                        </>
                                    )}
                                </Button>
                            )}
                            {canManageBilling && !invoice && (status === "Terminé" || status === "En cours" || status === "En attente") && (
                                <Button
                                    type="button"
                                    onClick={() => {
                                        setBillAmount(String(totalCost));
                                        setBillMode("Payée");
                                        setBillModalOpen(true);
                                    }}
                                    className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 cursor-pointer"
                                >
                                    <FileText className="h-4 w-4" /> Facturer / Encaisser
                                </Button>
                            )}
                            {canManageBilling && invoice && !invoice.isFinalized && invoice.status !== "Payée" && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={updating}
                                    onClick={handleFinalizeInvoice}
                                    className="h-10 px-4 rounded-xl border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold gap-2 cursor-pointer"
                                >
                                    Finaliser facture
                                </Button>
                            )}
                            {canManageBilling && invoice && invoice.status !== "Payée" && invoice.status !== "Annulée" && (
                                <Button
                                    type="button"
                                    onClick={() => setBillModalOpen(true)}
                                    className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 cursor-pointer"
                                >
                                    <Banknote className="h-4 w-4" /> Encaisser ({remainingAmount.toLocaleString("fr-FR")} F CFA)
                                </Button>
                            )}
                        </div>
                    </div>

                    {actionError && (
                        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                <span>{actionError}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActionError(null)}
                                className="text-rose-800 underline text-[11px] cursor-pointer"
                            >
                                Fermer
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Column */}
                        <div className="space-y-6">
                            {/* Ordre de Réparation Card */}
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-3">
                                        <div className="h-11 w-11 rounded-xl bg-gray-900 text-white flex items-center justify-center shrink-0">
                                            <ShieldCheck className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                                Bon de service
                                            </div>
                                            <h3 className="text-base font-bold text-gray-900">
                                                Ordre de réparation
                                            </h3>
                                        </div>
                                    </div>
                                    {repairOrder && (
                                        <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-900 text-xs font-mono font-bold">
                                            {repairOrder.orderNumber}
                                        </span>
                                    )}
                                </div>

                                {repairOrder ? (
                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                                            <span className="text-gray-500">État / Carburant</span>
                                            <span className="font-semibold text-gray-900">
                                                {repairOrder.generalCondition} • {repairOrder.fuelLevel || "—"}
                                            </span>
                                        </div>
                                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                                            <span className="text-gray-500">Anomalies visuelles</span>
                                            <span className="font-semibold text-gray-900">
                                                {repairOrder.annotations.length} point(s)
                                            </span>
                                        </div>
                                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                                            <span className="text-gray-500">Impression &amp; Révision</span>
                                            <span className="font-semibold text-gray-900">
                                                {repairOrder.printCount > 0
                                                    ? `Imprimé (${repairOrder.printCount}×) • v${repairOrder.version}`
                                                    : `Non imprimé • v${repairOrder.version}`}
                                            </span>
                                        </div>
                                        <div className="flex justify-between py-1.5">
                                            <span className="text-gray-500">Signatures</span>
                                            <span className="font-semibold text-gray-900">
                                                {[
                                                    repairOrder.signedByClient && "Client",
                                                    repairOrder.signedByDriver && "Chauffeur",
                                                    repairOrder.signedByRepairer && "Réparateur",
                                                ]
                                                    .filter(Boolean)
                                                    .join(", ") || "En attente manuscrite"}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-100">
                                        Aucun bon de service généré pour ce dossier historique. Créez le constat de réception pour générer son numéro officiel.
                                    </p>
                                )}

                                <div className="flex flex-col sm:flex-row lg:flex-col gap-2 pt-1">
                                    {repairOrder && (
                                        <Button
                                            type="button"
                                            onClick={() => setRoPreviewOpen(true)}
                                            className="w-full h-10 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-xs gap-2"
                                        >
                                            <Printer className="h-4 w-4" />
                                            Prévisualiser / Imprimer A4
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setRoEditOpen(true)}
                                        className="w-full h-10 rounded-xl border-gray-200 font-semibold text-xs gap-2"
                                    >
                                        <Edit className="h-3.5 w-3.5" />
                                        {repairOrder ? "Consulter / Modifier le constat" : "Générer l'ordre de réparation"}
                                    </Button>
                                </div>
                            </div>

                            {/* Client Card */}
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                                <div className="flex items-center gap-3.5 mb-5">
                                    <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-base font-bold shrink-0">
                                        {client.name[0]}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Client</div>
                                        <h3 className="text-base font-bold text-gray-900 truncate">{client.name}</h3>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex justify-between text-sm py-2.5 border-b border-gray-100">
                                        <span className="text-gray-500 font-medium">Téléphone</span>
                                        <span className="text-gray-900 font-semibold">{client.phone}</span>
                                    </div>
                                    {basePrefix !== "/atelier" && (
                                        <Link href={`${basePrefix}/client`} className="block pt-1">
                                            <Button variant="outline" className="w-full h-10 rounded-xl font-semibold text-xs">
                                                Répertoire client
                                            </Button>
                                        </Link>
                                    )}
                                </div>
                            </div>

                            {/* Vehicle Card */}
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                                <div className="flex items-center gap-3.5 mb-5">
                                    <div className="h-12 w-12 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                                        <Car className="h-6 w-6" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Véhicule</div>
                                        <h3 className="text-base font-bold text-gray-900 truncate">
                                            {vehicle.brand} {vehicle.model}
                                        </h3>
                                        <div className="text-xs font-bold text-primary mt-0.5">{vehicle.plate}</div>
                                    </div>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between py-2 border-b border-gray-100">
                                        <span className="text-gray-500 font-medium">Année</span>
                                        <span className="text-gray-900 font-semibold">{vehicle.year}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b border-gray-100">
                                        <span className="text-gray-500 font-medium">Kilométrage</span>
                                        <span className="text-gray-900 font-semibold">{vehicle.mileage?.toLocaleString("fr-FR")} km</span>
                                    </div>
                                    {vehicle.vin && (
                                        <div className="flex justify-between py-2">
                                            <span className="text-gray-500 font-medium">N° VIN</span>
                                            <span className="text-gray-900 font-mono text-xs font-semibold">{vehicle.vin}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                                    Symptômes &amp; Observations Initiales
                                </h3>
                                <p className="text-sm text-gray-900 font-medium leading-relaxed bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                                    &ldquo;{intervention.symptoms}&rdquo;
                                </p>
                            </div>

                            {/* Services & Produits (avec + Ajouter un produit) */}
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
                                <div className="px-5 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-base font-bold text-gray-900">
                                            Services &amp; Pièces / Consommables
                                        </h2>
                                        <p className="text-xs text-gray-500">
                                            {isInvoiceLocked
                                                ? "Facture verrouillée après finalisation ou encaissement."
                                                : "Vous pouvez ajouter ou ajuster les pièces et consommables jusqu'à la finalisation de la facture."}
                                        </p>
                                    </div>
                                    {!isInvoiceLocked && (
                                        <Button
                                            type="button"
                                            onClick={() => setAddProductOpen(true)}
                                            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold gap-2 shadow-xs cursor-pointer"
                                        >
                                            <Plus className="h-4 w-4" /> Ajouter un produit
                                        </Button>
                                    )}
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="bg-gray-50/70 border-b border-gray-100">
                                                <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                    Désignation
                                                </th>
                                                <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                    État / Type
                                                </th>
                                                <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                    Quantité
                                                </th>
                                                <th className="px-5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                    Total
                                                </th>
                                                {!isInvoiceLocked && <th className="px-3 py-3.5 w-20" />}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 text-sm">
                                            {servicesList.length === 0 && itemLines.length === 0 ? (
                                                <tr>
                                                    <td colSpan={isInvoiceLocked ? 4 : 5} className="px-6 py-8 text-center text-gray-400 italic">
                                                        Aucun article détaillé pour le moment.
                                                    </td>
                                                </tr>
                                            ) : (
                                                <>
                                                    {servicesList.map((s, idx) => (
                                                        <tr key={`s-${idx}`}>
                                                            <td className="px-5 py-3.5 font-medium text-gray-900">
                                                                {s}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-center">
                                                                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-700">
                                                                    Prestation
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3.5 text-center text-gray-500">1</td>
                                                            <td className="px-5 py-3.5 text-right text-gray-500">Inclus</td>
                                                            {!isInvoiceLocked && <td />}
                                                        </tr>
                                                    ))}

                                                    {itemLines.map((line: any) => {
                                                        const lineBusy = busyItemId === line.id;
                                                        return (
                                                            <tr key={line.id}>
                                                                <td className="px-5 py-3.5">
                                                                    <div className="font-semibold text-gray-900">
                                                                        {line.productName}
                                                                    </div>
                                                                    <div className="text-xs text-gray-500">
                                                                        {line.productReference ? `${line.productReference} • ` : ""}
                                                                        {Number(line.unitPrice).toLocaleString("fr-FR")} F CFA / {getUnitSymbol(line.unit)}
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3.5 text-center">
                                                                    <span
                                                                        className={cn(
                                                                            "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                                                                            getConditionBadgeClass(line.condition)
                                                                        )}
                                                                    >
                                                                        {getConditionLabel(line.condition)}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3.5 text-center">
                                                                    {!line.isLegacy && !isInvoiceLocked ? (
                                                                        <div className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-1.5 py-1">
                                                                            <button
                                                                                type="button"
                                                                                disabled={lineBusy}
                                                                                onClick={() => handleStepItemQty(line, -1)}
                                                                                className="h-7 w-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer disabled:opacity-40"
                                                                            >
                                                                                <Minus className="h-3 w-3" />
                                                                            </button>
                                                                            <span className="font-bold text-xs px-1.5 tabular-nums whitespace-nowrap">
                                                                                {formatQuantityWithUnit(line.quantity, line.unit)}
                                                                            </span>
                                                                            <button
                                                                                type="button"
                                                                                disabled={lineBusy}
                                                                                onClick={() => handleStepItemQty(line, 1)}
                                                                                className="h-7 w-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer disabled:opacity-40"
                                                                            >
                                                                                <Plus className="h-3 w-3" />
                                                                            </button>
                                                                        </div>
                                                                    ) : (
                                                                        <span className="font-semibold text-gray-800 tabular-nums">
                                                                            {formatQuantityWithUnit(line.quantity, line.unit)}
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-5 py-3.5 text-right font-bold text-gray-900 tabular-nums whitespace-nowrap">
                                                                    {Number(line.totalPrice).toLocaleString("fr-FR")} F CFA
                                                                </td>
                                                                {!isInvoiceLocked && (
                                                                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                                                                        {!line.isLegacy && (
                                                                            <div className="inline-flex items-center gap-1">
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={lineBusy}
                                                                                    onClick={() => handleOpenEditLine(line)}
                                                                                    aria-label="Modifier la ligne"
                                                                                    className="h-8 w-8 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 flex items-center justify-center cursor-pointer"
                                                                                >
                                                                                    <Edit className="h-3.5 w-3.5" />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={lineBusy}
                                                                                    onClick={() => handleRemoveLine(line)}
                                                                                    aria-label="Supprimer la ligne"
                                                                                    className="h-8 w-8 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                                                                >
                                                                                    <Trash className="h-3.5 w-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                )}
                                                            </tr>
                                                        );
                                                    })}
                                                </>
                                            )}
                                        </tbody>
                                        <tfoot>
                                            {productsSubtotal > 0 && (
                                                <tr className="bg-gray-50 border-t border-gray-200 text-xs">
                                                    <td colSpan={isInvoiceLocked ? 3 : 4} className="px-5 py-2.5 font-semibold text-gray-600">
                                                        Sous-total pièces &amp; consommables
                                                    </td>
                                                    <td className="px-5 py-2.5 text-right font-bold text-gray-900 tabular-nums">
                                                        {productsSubtotal.toLocaleString("fr-FR")} F CFA
                                                    </td>
                                                </tr>
                                            )}
                                            <tr className="bg-gray-900 text-white">
                                                <td colSpan={isInvoiceLocked ? 3 : 4} className="px-5 py-4 text-xs font-bold uppercase tracking-wider">
                                                    {invoice ? "Montant total facture" : "Total dossier estimé"}
                                                    {invoice && paidAmount > 0 && remainingAmount > 0 && (
                                                        <span className="ml-2 text-amber-300 font-semibold normal-case">
                                                            (Payé : {paidAmount.toLocaleString("fr-FR")} F CFA • Reste dû : {remainingAmount.toLocaleString("fr-FR")} F CFA)
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4 text-right text-xl font-bold tabular-nums whitespace-nowrap">
                                                    {totalCost.toLocaleString("fr-FR")} F CFA
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>

                            {/* Mouvements de stock associés */}
                            {Array.isArray(intervention.stockMovements) && intervention.stockMovements.length > 0 && (
                                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-gray-400" />
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                            Mouvements de stock imputés ({intervention.stockMovements.length})
                                        </h3>
                                    </div>
                                    <div className="divide-y divide-gray-100 text-xs">
                                        {intervention.stockMovements.map((mv: any) => (
                                            <div key={mv.id} className="py-2.5 flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <span className="font-bold text-gray-900">{getMovementTypeLabel(mv.type)}</span>
                                                    <span className="text-gray-500"> — {mv.reason || "—"}</span>
                                                    <div className="text-[11px] text-gray-400">
                                                        Par {mv.userName || "Système"} •{" "}
                                                        {new Date(mv.createdAt).toLocaleString("fr-FR", {
                                                            dateStyle: "short",
                                                            timeStyle: "short",
                                                        })}
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div className={mv.quantity > 0 ? "font-bold text-emerald-600" : "font-bold text-rose-600"}>
                                                        {mv.quantity > 0 ? "+" : ""}
                                                        {formatQuantityWithUnit(mv.quantity, mv.unit)}
                                                    </div>
                                                    <div className="text-[11px] text-gray-400">
                                                        {formatQuantityWithUnit(mv.stockBefore, mv.unit)} → {formatQuantityWithUnit(mv.stockAfter, mv.unit)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Chronologie & Historique */}
                            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-4">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                                    Chronologie &amp; Historique
                                </h3>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                                        <span className="text-gray-600 font-medium">Entrée véhicule / Ouverture</span>
                                        <span className="font-semibold text-gray-900 tabular-nums">
                                            {new Date(intervention.dateIn).toLocaleString("fr-FR", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </span>
                                    </div>
                                    {intervention.dateOut && (
                                        <div className="flex items-center justify-between py-2 border-b border-gray-100">
                                            <span className="text-gray-600 font-medium">Fin des travaux</span>
                                            <span className="font-semibold text-gray-900 tabular-nums">
                                                {new Date(intervention.dateOut).toLocaleString("fr-FR", {
                                                    dateStyle: "short",
                                                    timeStyle: "short",
                                                })}
                                            </span>
                                        </div>
                                    )}
                                    {invoice && (
                                        <div className="flex items-center justify-between py-2">
                                            <span className="text-gray-600 font-medium">
                                                Facture {invoice.customId || ""} ({invoice.status}
                                                {invoice.method ? ` • ${invoice.method}` : ""})
                                            </span>
                                            <span className="font-semibold text-gray-900 tabular-nums">
                                                {new Date(invoice.date).toLocaleString("fr-FR", {
                                                    dateStyle: "short",
                                                    timeStyle: "short",
                                                })}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Add Product Modal */}
                    <AddProductDialog
                        isOpen={addProductOpen}
                        onClose={() => setAddProductOpen(false)}
                        interventionId={intervention.id}
                        products={catalogProducts}
                        onProductAdded={(updated) => {
                            if (updated) setIntervention(updated);
                            router.refresh();
                        }}
                    />

                    {/* Edit Intervention Product Line Modal */}
                    <Dialog
                        isOpen={!!editingLine}
                        onClose={() => setEditingLine(null)}
                        title="Modifier la ligne de produit"
                        description={editingLine ? `${editingLine.productName} (${getConditionLabel(editingLine.condition)})` : ""}
                    >
                        {editingLine && (
                            <form onSubmit={handleSaveEditLine} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">
                                        Quantité ({editingLine.unit}) *
                                    </label>
                                    <Input
                                        type="text"
                                        inputMode={isDecimalUnit(editingLine.unit) ? "decimal" : "numeric"}
                                        value={editQtyInput}
                                        onChange={(e) => setEditQtyInput(e.target.value)}
                                        className="h-11 rounded-xl font-bold text-sm"
                                    />
                                </div>

                                {canEditPrice && (
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">
                                            Prix unitaire (F CFA)
                                        </label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={editPriceInput}
                                            onChange={(e) => setEditPriceInput(e.target.value)}
                                            className="h-11 rounded-xl font-bold text-sm"
                                        />
                                    </div>
                                )}

                                <DialogFooter>
                                    <Button type="button" variant="ghost" onClick={() => setEditingLine(null)} className="h-10 rounded-xl">
                                        Annuler
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={busyItemId === editingLine.id}
                                        className="h-10 px-5 bg-gray-900 hover:bg-black text-white rounded-xl font-semibold"
                                    >
                                        Valider
                                    </Button>
                                </DialogFooter>
                            </form>
                        )}
                    </Dialog>

                    {/* Preview A4 Repair Order Modal */}
                    {repairOrder && (
                        <RepairOrderPreviewModal
                            isOpen={roPreviewOpen}
                            onClose={() => setRoPreviewOpen(false)}
                            repairOrder={repairOrder}
                            interventionCode={intervention.customId || code}
                            onUpdated={(nextRo) => setIntervention((prev: any) => ({ ...prev, repairOrder: nextRo }))}
                        />
                    )}

                    {/* Edit / Generate Repair Order Constat Modal */}
                    <Dialog
                        isOpen={roEditOpen}
                        onClose={() => !savingRo && setRoEditOpen(false)}
                        title={repairOrder ? `Constat Réception — ${repairOrder.orderNumber}` : "Générer l'Ordre de Réparation"}
                        description={
                            repairOrder && (repairOrder.printedAt || repairOrder.signedByClient || repairOrder.signedByDriver || repairOrder.signedByRepairer)
                                ? `Document déjà imprimé/signé : l'enregistrement conservera la version v${repairOrder.version} dans l'historique.`
                                : "Complétez les données techniques, le constat carrosserie et les contrôles."
                        }
                        className="max-w-4xl"
                    >
                        <div className="space-y-6">
                            {/* 1. Données techniques & validités */}
                            <div className="p-4 rounded-2xl bg-gray-50/70 border border-gray-200/70 space-y-3">
                                <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                    Informations de réception
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">Date &amp; heure réception</label>
                                        <Input
                                            type="datetime-local"
                                            value={roDraft.receivedAt}
                                            onChange={(e) => setRoDraft({ ...roDraft, receivedAt: e.target.value })}
                                            className="h-10 rounded-xl text-xs bg-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">N° VIN / Série</label>
                                        <Input
                                            value={roDraft.vehicleVin}
                                            onChange={(e) => setRoDraft({ ...roDraft, vehicleVin: e.target.value.toUpperCase() })}
                                            placeholder="Ex: VF1RFA00..."
                                            className="h-10 rounded-xl text-xs font-mono bg-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">Kilométrage</label>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={roDraft.vehicleMileage}
                                            onChange={(e) => setRoDraft({ ...roDraft, vehicleMileage: parseInt(e.target.value) || 0 })}
                                            className="h-10 rounded-xl text-xs bg-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">Date 1ère MEC</label>
                                        <Input
                                            type="date"
                                            value={roDraft.vehicleFirstRegDate}
                                            onChange={(e) => setRoDraft({ ...roDraft, vehicleFirstRegDate: e.target.value })}
                                            className="h-10 rounded-xl text-xs bg-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">Validité contrôle technique</label>
                                        <Input
                                            type="date"
                                            value={roDraft.technicalControlValidUntil}
                                            onChange={(e) => setRoDraft({ ...roDraft, technicalControlValidUntil: e.target.value })}
                                            className="h-10 rounded-xl text-xs bg-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-600">Validité assurance</label>
                                        <Input
                                            type="date"
                                            value={roDraft.insuranceValidUntil}
                                            onChange={(e) => setRoDraft({ ...roDraft, insuranceValidUntil: e.target.value })}
                                            className="h-10 rounded-xl text-xs bg-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 2. État général & Carburant */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">État général à la réception</label>
                                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 rounded-xl">
                                        {GENERAL_CONDITIONS.map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setRoDraft({ ...roDraft, generalCondition: opt })}
                                                className={cn(
                                                    "py-2.5 rounded-lg text-xs font-semibold cursor-pointer transition-all",
                                                    roDraft.generalCondition === opt
                                                        ? "bg-gray-900 text-white shadow-xs"
                                                        : "text-gray-600 hover:text-gray-900"
                                                )}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-600">Niveau carburant</label>
                                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-gray-100 rounded-xl">
                                        {FUEL_LEVELS.map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setRoDraft({ ...roDraft, fuelLevel: opt })}
                                                className={cn(
                                                    "py-2.5 rounded-lg text-xs font-semibold cursor-pointer transition-all",
                                                    roDraft.fuelLevel === opt
                                                        ? "bg-primary text-white shadow-xs"
                                                        : "text-gray-600 hover:text-gray-900"
                                                )}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* 3. Inspection visuelle (4 vues) */}
                            <div className="space-y-2.5 pt-2 border-t border-gray-100">
                                <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                    Inspection visuelle (4 vues)
                                </div>
                                <VehicleInspectionDiagrams
                                    annotations={roDraft.annotations}
                                    onChange={(next) => setRoDraft({ ...roDraft, annotations: next })}
                                />
                            </div>

                            {/* 4. Équipements */}
                            <div className="space-y-2.5 pt-2 border-t border-gray-100">
                                <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                    Équipements
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {roDraft.equipmentInspection.map((eq, idx) => (
                                        <div
                                            key={eq.key}
                                            className="p-3 rounded-xl border border-gray-200 bg-gray-50/40 flex flex-wrap items-center justify-between gap-2"
                                        >
                                            <span className="text-xs font-bold text-gray-900 min-w-0 truncate">
                                                {eq.label}
                                            </span>
                                            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg shrink-0">
                                                {EQUIPMENT_STATES.map((st) => (
                                                    <button
                                                        key={st}
                                                        type="button"
                                                        onClick={() =>
                                                            setRoDraft((prev) => ({
                                                                ...prev,
                                                                equipmentInspection: prev.equipmentInspection.map((item, i) =>
                                                                    i === idx ? { ...item, status: st } : item
                                                                ),
                                                            }))
                                                        }
                                                        className={cn(
                                                            "px-2.5 py-1.5 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap transition-all",
                                                            eq.status === st
                                                                ? st === "Bon"
                                                                    ? "bg-emerald-600 text-white shadow-xs"
                                                                    : st === "Moyen"
                                                                        ? "bg-amber-500 text-white shadow-xs"
                                                                        : "bg-rose-600 text-white shadow-xs"
                                                                : "text-gray-600 hover:text-gray-900"
                                                        )}
                                                    >
                                                        {st}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* 5. Travaux à contrôler */}
                            <div className="space-y-2.5 pt-2 border-t border-gray-100">
                                <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                    Travaux et points à contrôler
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {roDraft.requestedWorks.map((wrk, idx) => (
                                        <label
                                            key={wrk.key}
                                            className={cn(
                                                "p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all text-xs",
                                                wrk.checked
                                                    ? "border-primary bg-primary/5 font-bold text-gray-900"
                                                    : "border-gray-200 bg-gray-50/40 font-medium text-gray-700"
                                            )}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={wrk.checked}
                                                onChange={(e) =>
                                                    setRoDraft((prev) => ({
                                                        ...prev,
                                                        requestedWorks: prev.requestedWorks.map((item, i) =>
                                                            i === idx ? { ...item, checked: e.target.checked } : item
                                                        ),
                                                    }))
                                                }
                                                className="h-4 w-4 accent-primary rounded shrink-0"
                                            />
                                            <span className="truncate">{wrk.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* 6. Observations */}
                            <div className="space-y-1.5 pt-2 border-t border-gray-100">
                                <label className="text-xs font-semibold text-gray-600">Observations</label>
                                <textarea
                                    value={roDraft.observations}
                                    onChange={(e) => setRoDraft({ ...roDraft, observations: e.target.value })}
                                    placeholder="Observations constatées à la réception..."
                                    className="w-full min-h-[85px] rounded-xl border border-gray-200 p-3 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="ghost" disabled={savingRo} onClick={() => setRoEditOpen(false)} className="h-10 rounded-xl">
                                Annuler
                            </Button>
                            <Button
                                type="button"
                                disabled={savingRo}
                                onClick={() => handleSaveRepairOrder(true)}
                                className="h-10 px-5 bg-gray-900 hover:bg-black text-white rounded-xl font-semibold gap-2"
                            >
                                {savingRo && <Loader className="h-4 w-4 animate-spin" />}
                                Enregistrer &amp; Prévisualiser A4
                            </Button>
                        </DialogFooter>
                    </Dialog>

                    {/* Facturation / Encaissement Modal */}
                    <Dialog
                        isOpen={billModalOpen}
                        onClose={() => !submittingBill && setBillModalOpen(false)}
                        title={invoice ? "Encaisser la facture" : "Facturer l'intervention"}
                        description={`${code} — ${client.name} (${vehicle.brand} ${vehicle.model})`}
                    >
                        <div className="space-y-4">
                            {!invoice ? (
                                <>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Montant TTC (F CFA)</label>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={billAmount}
                                            onChange={(e) => setBillAmount(e.target.value)}
                                            className="h-11 rounded-xl bg-gray-50/70 border-gray-200 font-bold"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-gray-600">Action</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setBillMode("Payée")}
                                                className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${billMode === "Payée"
                                                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                                                    : "bg-gray-50 border-gray-200 text-gray-600"
                                                    }`}
                                            >
                                                Facturer &amp; Encaisser
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setBillMode("En attente")}
                                                className={`h-10 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${billMode === "En attente"
                                                    ? "bg-amber-50 border-amber-400 text-amber-800"
                                                    : "bg-gray-50 border-gray-200 text-gray-600"
                                                    }`}
                                            >
                                                Émettre (En attente)
                                            </button>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-emerald-700">Reste à encaisser</span>
                                    <span className="text-xl font-bold text-emerald-900 tabular-nums">
                                        {remainingAmount.toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                            )}

                            {(invoice || billMode === "Payée") && (
                                <>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-gray-600">Mode de règlement</label>
                                        <PaymentMethodSelector value={payMethod} onChange={setPayMethod} columns={2} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Date et heure</label>
                                        <Input
                                            type="datetime-local"
                                            value={payDate}
                                            onChange={(e) => setPayDate(e.target.value)}
                                            className="h-10 rounded-xl bg-gray-50/70 border-gray-200"
                                        />
                                    </div>
                                </>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={submittingBill}
                                    onClick={() => setBillModalOpen(false)}
                                    className="h-10 rounded-xl"
                                >
                                    Annuler
                                </Button>
                                <Button
                                    type="button"
                                    disabled={submittingBill}
                                    onClick={handleConfirmBillOrPay}
                                    className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                                >
                                    {submittingBill ? (
                                        <Loader className="h-4 w-4 animate-spin" />
                                    ) : invoice || billMode === "Payée" ? (
                                        "Valider l'encaissement"
                                    ) : (
                                        "Émettre la facture"
                                    )}
                                </Button>
                            </div>
                        </div>
                    </Dialog>

                    {/* Confirmation retrait ligne produit */}
                    <ActionConfirmDialog
                        isOpen={!!removingLine}
                        onClose={() => setRemovingLine(null)}
                        onConfirm={handleConfirmRemoveLine}
                        loading={!!removingLine && busyItemId === removingLine.id}
                        variant="danger"
                        title="Retirer le produit"
                        subtitle="Restitution en stock"
                        description={
                            removingLine
                                ? `Retirer "${removingLine.productName}" et restituer ${formatQuantityWithUnit(removingLine.quantity, removingLine.unit)} en stock ?`
                                : ""
                        }
                        confirmLabel="Retirer et restituer"
                    />

                    {/* Confirmation finalisation facture */}
                    <ActionConfirmDialog
                        isOpen={confirmFinalizeOpen}
                        onClose={() => setConfirmFinalizeOpen(false)}
                        onConfirm={handleConfirmFinalizeInvoice}
                        loading={updating}
                        variant="warning"
                        title="Finaliser la facture"
                        subtitle="Verrouillage comptable"
                        description="Finaliser cette facture ? L'ajout ou la modification de produits sur cette intervention sera ensuite définitivement verrouillé."
                        confirmLabel="Finaliser et verrouiller"
                    />

                    {/* Erreurs / notifications */}
                    <FeedbackDialog
                        isOpen={!!feedbackModalError}
                        onClose={() => setFeedbackModalError(null)}
                        title="Information"
                        message={feedbackModalError}
                        variant="error"
                    />
                </div>
            );
        }
