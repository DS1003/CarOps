export type ProductConditionValue = "NEUF" | "OCCASION";

export type StockMovementTypeValue =
    | "INITIAL"
    | "RESTOCK"
    | "CONSUMPTION"
    | "SALE"
    | "ADJUSTMENT"
    | "RETURN"
    | "CORRECTION";

export interface UnitDefinition {
    value: string;
    label: string;
    symbol: string;
    allowDecimal: boolean;
    step: number;
}

export const UNIT_DEFINITIONS: UnitDefinition[] = [
    { value: "Unité", label: "Unité (U)", symbol: "U", allowDecimal: false, step: 1 },
    { value: "Litre", label: "Litre (L)", symbol: "L", allowDecimal: true, step: 0.5 },
    { value: "Millilitre", label: "Millilitre (mL)", symbol: "mL", allowDecimal: true, step: 50 },
    { value: "Kilogramme", label: "Kilogramme (kg)", symbol: "kg", allowDecimal: true, step: 0.25 },
    { value: "Gramme", label: "Gramme (g)", symbol: "g", allowDecimal: true, step: 10 },
    { value: "Mètre", label: "Mètre (m)", symbol: "m", allowDecimal: true, step: 0.5 },
    { value: "Paire", label: "Paire (paire)", symbol: "paire", allowDecimal: false, step: 1 },
    // Unités historiques conservées pour compatibilité
    { value: "Pièce", label: "Pièce", symbol: "pce", allowDecimal: false, step: 1 },
    { value: "Bidon", label: "Bidon", symbol: "bidon", allowDecimal: false, step: 1 },
    { value: "Jeu", label: "Jeu", symbol: "jeu", allowDecimal: false, step: 1 },
];

const DECIMAL_UNIT_KEYS = new Set([
    "litre",
    "litres",
    "l",
    "millilitre",
    "millilitres",
    "ml",
    "kilogramme",
    "kilogrammes",
    "kg",
    "gramme",
    "grammes",
    "g",
    "mètre",
    "metre",
    "mètres",
    "metres",
    "m",
]);

export function isDecimalUnit(unit?: string | null, allowDecimalFlag?: boolean): boolean {
    if (allowDecimalFlag) return true;
    if (!unit) return false;
    return DECIMAL_UNIT_KEYS.has(unit.trim().toLowerCase());
}

export function getUnitDefinition(unit?: string | null): UnitDefinition {
    if (!unit) return UNIT_DEFINITIONS[0];
    const normalized = unit.trim().toLowerCase();
    const match = UNIT_DEFINITIONS.find(
        (u) =>
            u.value.toLowerCase() === normalized ||
            u.symbol.toLowerCase() === normalized
    );
    if (match) return match;
    const allowDec = DECIMAL_UNIT_KEYS.has(normalized);
    return {
        value: unit,
        label: unit,
        symbol: unit,
        allowDecimal: allowDec,
        step: allowDec ? 0.5 : 1,
    };
}

export function getUnitSymbol(unit?: string | null): string {
    return getUnitDefinition(unit).symbol;
}

export function roundQty(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function roundMoney(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parseDecimalInput(raw: string | number | null | undefined): number {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
    if (raw === null || raw === undefined) return NaN;
    const cleaned = String(raw).trim().replace(/\s+/g, "").replace(",", ".");
    if (!cleaned) return NaN;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : NaN;
}

export function formatQuantityNumber(qty: number): string {
    const rounded = roundQty(qty);
    return rounded.toLocaleString("fr-FR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
    });
}

export function formatQuantityWithUnit(qty: number, unit?: string | null): string {
    const symbol = getUnitSymbol(unit);
    return `${formatQuantityNumber(qty)} ${symbol}`;
}

export function getConditionLabel(condition?: string | null): "Neuf" | "Occasion" {
    return condition === "OCCASION" || condition === "Occasion" ? "Occasion" : "Neuf";
}

export function getConditionBadgeClass(condition?: string | null): string {
    return getConditionLabel(condition) === "Occasion"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200";
}

export const STOCK_MOVEMENT_LABELS: Record<StockMovementTypeValue, string> = {
    INITIAL: "Stock initial",
    RESTOCK: "Réapprovisionnement",
    CONSUMPTION: "Consommation",
    SALE: "Vente",
    ADJUSTMENT: "Ajustement",
    RETURN: "Retour",
    CORRECTION: "Correction",
};

export function getMovementTypeLabel(type: string): string {
    return STOCK_MOVEMENT_LABELS[type as StockMovementTypeValue] || type;
}

export interface SerializedStockMovement {
    id: string;
    productId: string;
    type: StockMovementTypeValue;
    quantity: number;
    unit: string;
    stockBefore: number;
    stockAfter: number;
    reason: string | null;
    interventionId: string | null;
    interventionCustomId?: string | null;
    userId: string | null;
    userName: string | null;
    createdAt: string;
}

export interface SerializedProduct {
    id: string;
    reference: string | null;
    name: string;
    category: string;
    description: string | null;
    condition: ProductConditionValue;
    price: number;
    purchasePrice: number;
    stock: number;
    minStock: number;
    unit: string;
    containerCapacity: number | null;
    allowDecimal: boolean;
    totalConsumed?: number;
    createdAt: string;
    updatedAt: string;
}

export function serializeProduct(p: any, totalConsumed?: number): SerializedProduct {
    const unit = p.unit || "Unité";
    return {
        id: p.id,
        reference: p.reference ?? null,
        name: p.name,
        category: p.category,
        description: p.description ?? null,
        condition: (p.condition === "OCCASION" ? "OCCASION" : "NEUF") as ProductConditionValue,
        price: Number(p.price ?? 0),
        purchasePrice: Number(p.purchasePrice ?? 0),
        stock: roundQty(Number(p.stock ?? 0)),
        minStock: roundQty(Number(p.minStock ?? 0)),
        unit,
        containerCapacity: p.containerCapacity != null ? roundQty(Number(p.containerCapacity)) : null,
        allowDecimal: Boolean(p.allowDecimal || isDecimalUnit(unit)),
        totalConsumed: totalConsumed !== undefined ? roundQty(totalConsumed) : undefined,
        createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt || ""),
        updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : String(p.updatedAt || ""),
    };
}

export function serializeStockMovement(m: any): SerializedStockMovement {
    return {
        id: m.id,
        productId: m.productId,
        type: m.type as StockMovementTypeValue,
        quantity: roundQty(Number(m.quantity ?? 0)),
        unit: m.unit,
        stockBefore: roundQty(Number(m.stockBefore ?? 0)),
        stockAfter: roundQty(Number(m.stockAfter ?? 0)),
        reason: m.reason ?? null,
        interventionId: m.interventionId ?? null,
        interventionCustomId: m.intervention?.customId ?? null,
        userId: m.userId ?? null,
        userName: m.userName ?? null,
        createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : String(m.createdAt || ""),
    };
}
