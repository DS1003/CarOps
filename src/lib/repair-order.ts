export const FUEL_LEVELS = ["1/4", "1/2", "3/4", "4/4"] as const;
export type FuelLevel = (typeof FUEL_LEVELS)[number];

export const GENERAL_CONDITIONS = ["Propre", "Sale", "Très sale"] as const;
export type GeneralCondition = (typeof GENERAL_CONDITIONS)[number];

export const VEHICLE_VIEWS = [
    { id: "side", label: "Vue latérale" },
    { id: "front", label: "Vue avant" },
    { id: "rear", label: "Vue arrière" },
    { id: "top", label: "Vue supérieure" },
] as const;
export type VehicleViewId = (typeof VEHICLE_VIEWS)[number]["id"];

export const DAMAGE_TYPES = [
    "Rayure",
    "Choc",
    "Bosse",
    "Fissure",
    "Déformation",
    "Dégradation de peinture",
    "Autre anomalie",
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

export const EQUIPMENT_ITEMS = [
    { key: "pneumatiques", label: "Pneumatiques" },
    { key: "pareBrise", label: "Pare-brise" },
    { key: "phares", label: "Phares" },
    { key: "antibrouillards", label: "Antibrouillards" },
    { key: "feuxArriere", label: "Feux arrière" },
    { key: "climatisation", label: "Climatisation" },
    { key: "radio", label: "Radio" },
] as const;

export const EQUIPMENT_STATES = ["Bon", "Moyen", "Mauvais"] as const;
export type EquipmentState = (typeof EQUIPMENT_STATES)[number];

export interface EquipmentInspectionEntry {
    key: string;
    label: string;
    status: EquipmentState;
    note?: string;
}

export const REQUESTED_WORKS_CATALOG = [
    { key: "entretien_simple", label: "Entretien simple" },
    { key: "entretien_complet", label: "Entretien complet" },
    { key: "entretien_climatisation", label: "Entretien climatisation" },
    { key: "geometrie", label: "Géométrie" },
    { key: "tolerie", label: "Tôlerie" },
    { key: "peinture", label: "Peinture" },
    { key: "amortisseurs", label: "Amortisseurs" },
    { key: "disques_frein", label: "Disques de frein" },
    { key: "plaquettes", label: "Plaquettes" },
    { key: "organes", label: "Organes" },
    { key: "embrayage", label: "Embrayage" },
    { key: "divers", label: "Divers" },
] as const;

export interface RequestedWorkEntry {
    key: string;
    label: string;
    checked: boolean;
    details?: string;
}

export interface VehicleAnnotationData {
    id?: string;
    view: VehicleViewId;
    damageType: string;
    posX: number; // 0..100 %
    posY: number; // 0..100 %
    description?: string;
    comment?: string;
}

export interface SerializedRepairOrder {
    id: string;
    orderNumber: string;
    interventionId: string;
    receivedAt: string;
    clientLastName: string | null;
    clientFirstName: string | null;
    clientPhone: string | null;
    clientAddress: string | null;
    vehicleBrand: string | null;
    vehicleModel: string | null;
    vehiclePlate: string | null;
    vehicleVin: string | null;
    vehicleMileage: number | null;
    vehicleFirstRegDate: string | null;
    fuelLevel: string | null;
    technicalControlValidUntil: string | null;
    insuranceValidUntil: string | null;
    generalCondition: string;
    equipmentInspection: EquipmentInspectionEntry[];
    requestedWorks: RequestedWorkEntry[];
    observations: string | null;
    printedAt: string | null;
    printCount: number;
    signedByClient: boolean;
    signedByDriver: boolean;
    signedByRepairer: boolean;
    signedAt: string | null;
    clientSignatureData: string | null;
    version: number;
    revisionHistory: any[];
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
    annotations: VehicleAnnotationData[];
}

export function buildDefaultEquipmentInspection(): EquipmentInspectionEntry[] {
    return EQUIPMENT_ITEMS.map((item) => ({
        key: item.key,
        label: item.label,
        status: "Bon",
        note: "",
    }));
}

export function buildDefaultRequestedWorks(): RequestedWorkEntry[] {
    return REQUESTED_WORKS_CATALOG.map((w) => ({
        key: w.key,
        label: w.label,
        checked: false,
        details: "",
    }));
}

export function normalizeFuelLevel(val?: string | null): FuelLevel {
    if (!val) return "1/2";
    if (val === "1/4" || val === "25%") return "1/4";
    if (val === "1/2" || val === "50%") return "1/2";
    if (val === "3/4" || val === "75%") return "3/4";
    if (val === "4/4" || val === "100%") return "4/4";
    if (val === "0%") return "1/4";
    return "1/2";
}

export function splitFullName(fullName?: string | null): { lastName: string; firstName: string } {
    const trimmed = (fullName || "").trim();
    if (!trimmed) return { lastName: "", firstName: "" };
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return { lastName: parts[0], firstName: "" };
    return {
        firstName: parts.slice(0, -1).join(" "),
        lastName: parts[parts.length - 1],
    };
}

export function serializeRepairOrder(ro: any): SerializedRepairOrder | null {
    if (!ro) return null;
    return {
        id: ro.id,
        orderNumber: ro.orderNumber,
        interventionId: ro.interventionId,
        receivedAt: ro.receivedAt instanceof Date ? ro.receivedAt.toISOString() : String(ro.receivedAt),
        clientLastName: ro.clientLastName ?? null,
        clientFirstName: ro.clientFirstName ?? null,
        clientPhone: ro.clientPhone ?? null,
        clientAddress: ro.clientAddress ?? null,
        vehicleBrand: ro.vehicleBrand ?? null,
        vehicleModel: ro.vehicleModel ?? null,
        vehiclePlate: ro.vehiclePlate ?? null,
        vehicleVin: ro.vehicleVin ?? null,
        vehicleMileage: ro.vehicleMileage ?? null,
        vehicleFirstRegDate:
            ro.vehicleFirstRegDate instanceof Date
                ? ro.vehicleFirstRegDate.toISOString()
                : ro.vehicleFirstRegDate ?? null,
        fuelLevel: ro.fuelLevel ?? null,
        technicalControlValidUntil:
            ro.technicalControlValidUntil instanceof Date
                ? ro.technicalControlValidUntil.toISOString()
                : ro.technicalControlValidUntil ?? null,
        insuranceValidUntil:
            ro.insuranceValidUntil instanceof Date
                ? ro.insuranceValidUntil.toISOString()
                : ro.insuranceValidUntil ?? null,
        generalCondition: ro.generalCondition || "Propre",
        equipmentInspection: Array.isArray(ro.equipmentInspection)
            ? ro.equipmentInspection
            : buildDefaultEquipmentInspection(),
        requestedWorks: Array.isArray(ro.requestedWorks)
            ? ro.requestedWorks
            : buildDefaultRequestedWorks(),
        observations: ro.observations ?? null,
        printedAt: ro.printedAt instanceof Date ? ro.printedAt.toISOString() : ro.printedAt ?? null,
        printCount: ro.printCount ?? 0,
        signedByClient: Boolean(ro.signedByClient),
        signedByDriver: Boolean(ro.signedByDriver),
        signedByRepairer: Boolean(ro.signedByRepairer),
        signedAt: ro.signedAt instanceof Date ? ro.signedAt.toISOString() : ro.signedAt ?? null,
        clientSignatureData: ro.clientSignatureData ?? null,
        version: ro.version ?? 1,
        revisionHistory: Array.isArray(ro.revisionHistory) ? ro.revisionHistory : [],
        createdByName: ro.createdByName ?? null,
        createdAt: ro.createdAt instanceof Date ? ro.createdAt.toISOString() : String(ro.createdAt),
        updatedAt: ro.updatedAt instanceof Date ? ro.updatedAt.toISOString() : String(ro.updatedAt),
        annotations: Array.isArray(ro.annotations)
            ? ro.annotations.map((a: any) => ({
                  id: a.id,
                  view: a.view as VehicleViewId,
                  damageType: a.damageType,
                  posX: Number(a.posX),
                  posY: Number(a.posY),
                  description: a.description ?? "",
                  comment: a.comment ?? "",
              }))
            : [],
    };
}
