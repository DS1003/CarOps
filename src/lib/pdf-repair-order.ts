import jsPDF from "jspdf";
import { getGaragePrefs, loadLogoDataUrl } from "@/lib/pdf-invoice";
import {
    EQUIPMENT_ITEMS,
    FUEL_LEVELS,
    GENERAL_CONDITIONS,
    REQUESTED_WORKS_CATALOG,
    SerializedRepairOrder,
    VEHICLE_VIEWS,
    VehicleViewId,
} from "@/lib/repair-order";

function getViewSvgMarkup(view: VehicleViewId): string {
    const common =
        'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="480" height="240" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

    if (view === "side") {
        return `<svg ${common}>
            <line x1="12" y1="96" x2="228" y2="96" stroke-opacity="0.3" stroke-dasharray="3 3" stroke-width="1"/>
            <path d="M24 76 L26 60 Q28 52 44 50 L74 47 L96 29 Q104 24 128 24 L156 25 Q172 26 184 44 L208 49 Q218 52 219 64 L219 77 Q219 82 211 82 L198 82 A17 17 0 0 0 164 82 L84 82 A17 17 0 0 0 50 82 L31 82 Q24 82 24 76 Z" fill="#ffffff"/>
            <path d="M82 47 L101 31 Q106 28 124 28 L127 28 L127 47 Z" stroke-width="1.2"/>
            <path d="M133 28 L153 29 Q164 30 174 46 L133 47 Z" stroke-width="1.2"/>
            <line x1="129" y1="47" x2="128" y2="81" stroke-width="1" stroke-opacity="0.65"/>
            <line x1="80" y1="47" x2="82" y2="79" stroke-width="1" stroke-opacity="0.5"/>
            <line x1="176" y1="47" x2="173" y2="75" stroke-width="1" stroke-opacity="0.5"/>
            <circle cx="67" cy="82" r="14.5" fill="#ffffff" stroke-width="1.8"/>
            <circle cx="67" cy="82" r="8" stroke-width="1.1"/>
            <circle cx="181" cy="82" r="14.5" fill="#ffffff" stroke-width="1.8"/>
            <circle cx="181" cy="82" r="8" stroke-width="1.1"/>
        </svg>`;
    }
    if (view === "front") {
        return `<svg ${common}>
            <line x1="30" y1="102" x2="210" y2="102" stroke-opacity="0.3" stroke-dasharray="3 3" stroke-width="1"/>
            <path d="M54 45 L42 42 L42 50 L53 51" stroke-width="1.2"/>
            <path d="M186 45 L198 42 L198 50 L187 51" stroke-width="1.2"/>
            <rect x="54" y="80" width="18" height="22" rx="3" fill="#ffffff" stroke-width="1.6"/>
            <rect x="168" y="80" width="18" height="22" rx="3" fill="#ffffff" stroke-width="1.6"/>
            <path d="M53 56 L66 26 Q72 18 120 18 Q168 18 174 26 L187 56 Q192 62 192 78 L192 86 Q192 92 184 92 L56 92 Q48 92 48 86 L48 78 Q48 62 53 56 Z" fill="#ffffff"/>
            <path d="M62 50 L72 25 Q77 22 120 22 Q163 22 168 25 L178 50 Z" stroke-width="1.2"/>
            <path d="M54 62 L76 64 L73 72 L53 71 Z" stroke-width="1.3"/>
            <path d="M186 62 L164 64 L167 72 L187 71 Z" stroke-width="1.3"/>
            <rect x="92" y="61" width="56" height="14" rx="4" stroke-width="1.3"/>
            <rect x="103" y="79" width="34" height="7" rx="1.5" stroke-width="1.1"/>
        </svg>`;
    }
    if (view === "rear") {
        return `<svg ${common}>
            <line x1="30" y1="102" x2="210" y2="102" stroke-opacity="0.3" stroke-dasharray="3 3" stroke-width="1"/>
            <path d="M54 45 L42 42 L42 50 L53 51" stroke-width="1.2"/>
            <path d="M186 45 L198 42 L198 50 L187 51" stroke-width="1.2"/>
            <rect x="54" y="80" width="18" height="22" rx="3" fill="#ffffff" stroke-width="1.6"/>
            <rect x="168" y="80" width="18" height="22" rx="3" fill="#ffffff" stroke-width="1.6"/>
            <path d="M53 55 L68 25 Q74 18 120 18 Q166 18 172 25 L187 55 Q192 62 192 78 L192 86 Q192 92 184 92 L56 92 Q48 92 48 86 L48 78 Q48 62 53 55 Z" fill="#ffffff"/>
            <path d="M67 48 L75 26 Q80 23 120 23 Q160 23 165 26 L173 48 Z" stroke-width="1.2"/>
            <path d="M53 57 L82 59 L79 69 L52 68 Z" stroke-width="1.3"/>
            <path d="M187 57 L158 59 L161 69 L188 68 Z" stroke-width="1.3"/>
            <rect x="101" y="62" width="38" height="9" rx="1.5" stroke-width="1.1"/>
        </svg>`;
    }
    return `<svg ${common}>
        <path d="M22 40 Q22 25 46 23 L194 23 Q218 25 218 42 L218 78 Q218 95 194 97 L46 97 Q22 95 22 80 Z" fill="#ffffff"/>
        <path d="M72 23 L70 14 L80 15 L80 23" stroke-width="1.2"/>
        <path d="M72 97 L70 106 L80 105 L80 97" stroke-width="1.2"/>
        <path d="M68 32 Q76 60 68 88 L95 85 Q100 60 95 35 Z" stroke-width="1.2"/>
        <rect x="97" y="34" width="66" height="52" rx="4" stroke-width="1.1"/>
        <path d="M165 34 L190 31 Q196 60 190 89 L165 86 Z" stroke-width="1.2"/>
    </svg>`;
}

async function rasterizeSvgToPng(svgMarkup: string): Promise<string | null> {
    if (typeof window === "undefined") return null;
    try {
        const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const dataUrl = await new Promise<string | null>((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement("canvas");
                canvas.width = 480;
                canvas.height = 240;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    URL.revokeObjectURL(url);
                    resolve(null);
                    return;
                }
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                URL.revokeObjectURL(url);
                resolve(canvas.toDataURL("image/png"));
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
            img.src = url;
        });
        return dataUrl;
    } catch {
        return null;
    }
}

function fmtDate(val?: string | null): string {
    if (!val) return "—";
    try {
        return new Date(val).toLocaleDateString("fr-FR");
    } catch {
        return "—";
    }
}

export async function generateRepairOrderPdf(
    repairOrder: SerializedRepairOrder,
    interventionCode?: string | null
): Promise<void> {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const prefs = getGaragePrefs();
    const logoDataUrl = await loadLogoDataUrl();
    const pageWidth = doc.internal.pageSize.getWidth(); // 210
    const pageHeight = doc.internal.pageSize.getHeight(); // 297
    const margin = 11;
    const contentWidth = pageWidth - margin * 2; // 188

    // ─── 1. En-tête A4 noir & blanc ──────────────────────────────────────
    let titleStartX = margin;
    if (logoDataUrl) {
        try {
            doc.setDrawColor(180, 180, 180);
            doc.setLineWidth(0.3);
            doc.rect(margin, 9, 16, 16);
            doc.addImage(logoDataUrl, "PNG", margin + 1, 10, 14, 14);
            titleStartX = margin + 19;
        } catch {
            // fallback sans logo
        }
    }

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(prefs.garageName, titleStartX, 13.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(55, 65, 81);
    doc.text(prefs.address, titleStartX, 18);
    doc.text(`Tél : ${prefs.phone}  •  ${prefs.email}`, titleStartX, 22);

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("ORDRE DE RÉPARATION", pageWidth - margin, 14, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`N° ${repairOrder.orderNumber}`, pageWidth - margin, 19.5, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(75, 85, 99);
    const metaRight = [
        interventionCode ? `Dossier : ${interventionCode}` : null,
        `Créé le : ${fmtDate(repairOrder.createdAt)}`,
        repairOrder.version > 1 ? `Révision v${repairOrder.version}` : null,
    ]
        .filter(Boolean)
        .join(" • ");
    doc.text(metaRight, pageWidth - margin, 24, { align: "right" });

    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.65);
    doc.line(margin, 27.5, pageWidth - margin, 27.5);

    // ─── 2. Blocs Client & Réception Véhicule ────────────────────────────
    let y = 30.5;
    const leftW = 68;
    const rightW = contentWidth - leftW - 4;
    const infoH = 38;

    // Client
    doc.setDrawColor(156, 163, 175);
    doc.setLineWidth(0.35);
    doc.rect(margin, y, leftW, infoH);
    doc.setFillColor(243, 244, 246);
    doc.rect(margin, y, leftW, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(17, 24, 39);
    doc.text("INFORMATIONS CLIENT", margin + 2.5, y + 3.8);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("Nom :", margin + 2.5, y + 10.5);
    doc.setFont("helvetica", "normal");
    doc.text(repairOrder.clientLastName || "—", margin + 18, y + 10.5);

    doc.setFont("helvetica", "bold");
    doc.text("Prénom(s) :", margin + 2.5, y + 16);
    doc.setFont("helvetica", "normal");
    doc.text(repairOrder.clientFirstName || "—", margin + 20, y + 16);

    doc.setFont("helvetica", "bold");
    doc.text("Tél. :", margin + 2.5, y + 21.5);
    doc.setFont("helvetica", "normal");
    doc.text(repairOrder.clientPhone || "—", margin + 18, y + 21.5);

    doc.setFont("helvetica", "bold");
    doc.text("Adresse :", margin + 2.5, y + 27);
    doc.setFont("helvetica", "normal");
    const addrLines = doc.splitTextToSize(repairOrder.clientAddress || "—", leftW - 21);
    doc.text(addrLines.slice(0, 2), margin + 18, y + 27);

    // Véhicule
    const vx = margin + leftW + 4;
    doc.setDrawColor(156, 163, 175);
    doc.rect(vx, y, rightW, infoH);
    doc.setFillColor(243, 244, 246);
    doc.rect(vx, y, rightW, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("RÉCEPTION DU VÉHICULE", vx + 2.5, y + 3.8);

    const col1X = vx + 2.5;
    const col2X = vx + rightW / 2 + 1;
    const receivedTime = new Date(repairOrder.receivedAt).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    const vRows: Array<[string, string, string, string]> = [
        ["Date / Heure :", `${fmtDate(repairOrder.receivedAt)} à ${receivedTime}`, "Immat. :", repairOrder.vehiclePlate || "—"],
        ["Marque :", repairOrder.vehicleBrand || "—", "Modèle :", repairOrder.vehicleModel || "—"],
        ["N° VIN / Série :", repairOrder.vehicleVin || "—", "Kilométrage :", repairOrder.vehicleMileage != null ? `${repairOrder.vehicleMileage.toLocaleString("fr-FR")} km` : "—"],
        ["1ère MEC :", fmtDate(repairOrder.vehicleFirstRegDate), "Validité CT :", fmtDate(repairOrder.technicalControlValidUntil)],
        ["Assurance val. :", fmtDate(repairOrder.insuranceValidUntil), "État général :", repairOrder.generalCondition || "Propre"],
    ];

    let vy = y + 10.5;
    doc.setFontSize(7.5);
    for (const [l1, v1, l2, v2] of vRows) {
        doc.setFont("helvetica", "bold");
        doc.text(l1, col1X, vy);
        doc.setFont("helvetica", "normal");
        doc.text(String(v1).slice(0, 22), col1X + 22, vy);

        doc.setFont("helvetica", "bold");
        doc.text(l2, col2X, vy);
        doc.setFont("helvetica", "normal");
        doc.text(String(v2).slice(0, 22), col2X + 20, vy);
        vy += 5.2;
    }

    // Barre niveau carburant + état général
    y += infoH + 3;
    doc.setDrawColor(156, 163, 175);
    doc.rect(margin, y, contentWidth, 9);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("NIVEAU DE CARBURANT :", margin + 3, y + 5.7);

    let fx = margin + 40;
    for (const lvl of FUEL_LEVELS) {
        const active = repairOrder.fuelLevel === lvl;
        doc.setFillColor(active ? 17 : 255, active ? 24 : 255, active ? 39 : 255);
        doc.rect(fx, y + 2.4, 3.8, 3.8, active ? "FD" : "S");
        doc.setFont("helvetica", active ? "bold" : "normal");
        doc.text(lvl, fx + 5.2, y + 5.7);
        fx += 16;
    }

    doc.setFont("helvetica", "bold");
    doc.text("ÉTAT GÉNÉRAL :", margin + 109, y + 5.7);
    let cx = margin + 135;
    for (const cond of GENERAL_CONDITIONS) {
        const active = repairOrder.generalCondition === cond;
        doc.setFillColor(active ? 17 : 255, active ? 24 : 255, active ? 39 : 255);
        doc.rect(cx, y + 2.4, 3.5, 3.5, active ? "FD" : "S");
        doc.setFont("helvetica", active ? "bold" : "normal");
        doc.text(cond, cx + 4.8, y + 5.7);
        cx += cond.length > 6 ? 20 : 16;
    }

    // ─── 3. Inspection Visuelle (4 schémas + marqueurs numérotés) ─────────
    y += 12;
    doc.setFillColor(243, 244, 246);
    doc.setDrawColor(156, 163, 175);
    doc.rect(margin, y, contentWidth, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(17, 24, 39);
    doc.text(
        `CONTRÔLE VISUEL CARROSSERIE (${repairOrder.annotations.length} anomalie(s) signalée(s))`,
        margin + 2.5,
        y + 3.8
    );

    y += 6.5;
    const diagGap = 3;
    const diagW = (contentWidth - diagGap * 3) / 4; // ~44.75mm
    const diagH = diagW / 2; // 2:1 -> ~22.3mm

    const viewImages = await Promise.all(
        VEHICLE_VIEWS.map(async (v) => ({
            view: v,
            png: await rasterizeSvgToPng(getViewSvgMarkup(v.id)),
        }))
    );

    viewImages.forEach((item, idx) => {
        const dx = margin + idx * (diagW + diagGap);
        doc.setDrawColor(209, 213, 219);
        doc.rect(dx, y, diagW, diagH + 5);

        if (item.png) {
            doc.addImage(item.png, "PNG", dx + 0.5, y + 0.5, diagW - 1, diagH - 1);
        }

        // Légende de vue
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.setTextColor(55, 65, 81);
        doc.text(item.view.label.toUpperCase(), dx + diagW / 2, y + diagH + 3.5, { align: "center" });

        // Marqueurs positionnés exactement aux coordonnées normalisées
        repairOrder.annotations.forEach((ann, globalIdx) => {
            if (ann.view !== item.view.id) return;
            const mx = dx + 0.5 + (ann.posX / 100) * (diagW - 1);
            const my = y + 0.5 + (ann.posY / 100) * (diagH - 1);
            doc.setFillColor(17, 24, 39);
            doc.circle(mx, my, 2.2, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6);
            doc.text(String(globalIdx + 1), mx, my + 0.8, { align: "center" });
        });
    });

    y += diagH + 6.5;
    if (repairOrder.annotations.length > 0) {
        doc.setTextColor(31, 41, 55);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        const legend = repairOrder.annotations
            .slice(0, 8)
            .map((a, i) => {
                const vLabel = VEHICLE_VIEWS.find((v) => v.id === a.view)?.label || a.view;
                return `#${i + 1} [${vLabel}] ${a.damageType}${a.description ? ` : ${a.description}` : ""}${a.comment ? ` (${a.comment})` : ""}`;
            })
            .join("  |  ");
        const wrappedLegend = doc.splitTextToSize(legend, contentWidth - 4);
        doc.text(wrappedLegend.slice(0, 2), margin + 1, y + 2.5);
        y += wrappedLegend.slice(0, 2).length * 3.5 + 2;
    }

    // ─── 4. Grille Équipements (gauche) & Travaux à contrôler (droite) ────
    const midY = y + 1;
    const eqW = 92;
    const wrkW = contentWidth - eqW - 4;
    const eqX = margin;
    const wrkX = margin + eqW + 4;

    // Tableau Équipements
    doc.setFillColor(243, 244, 246);
    doc.setDrawColor(156, 163, 175);
    doc.rect(eqX, midY, eqW, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(17, 24, 39);
    doc.text("INSPECTION DES ÉQUIPEMENTS", eqX + 2.5, midY + 3.8);
    doc.text("BON", eqX + 54, midY + 3.8, { align: "center" });
    doc.text("MOY.", eqX + 67, midY + 3.8, { align: "center" });
    doc.text("MAUV.", eqX + 82, midY + 3.8, { align: "center" });

    let ey = midY + 5.5;
    const rowH = 6.3;
    const eqEntries = repairOrder.equipmentInspection || [];
    for (const baseEq of EQUIPMENT_ITEMS) {
        const entry = eqEntries.find((e) => e.key === baseEq.key || e.label === baseEq.label);
        const st = entry?.status || "Bon";
        doc.setDrawColor(209, 213, 219);
        doc.rect(eqX, ey, eqW, rowH);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.3);
        doc.setTextColor(17, 24, 39);
        doc.text(baseEq.label + (entry?.note ? ` (${entry.note.slice(0, 14)})` : ""), eqX + 2, ey + 4.3);

        (["Bon", "Moyen", "Mauvais"] as const).forEach((sVal, sIdx) => {
            const bx = eqX + 52.3 + sIdx * 13.5;
            const checked = st === sVal;
            doc.setDrawColor(75, 85, 99);
            doc.setFillColor(checked ? 17 : 255, checked ? 24 : 255, checked ? 39 : 255);
            doc.rect(bx, ey + 1.4, 3.4, 3.4, checked ? "FD" : "S");
        });
        ey += rowH;
    }

    // Tableau Travaux à contrôler (12 éléments en 2 colonnes)
    doc.setFillColor(243, 244, 246);
    doc.setDrawColor(156, 163, 175);
    doc.rect(wrkX, midY, wrkW, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(17, 24, 39);
    doc.text("TRAVAUX ET ÉLÉMENTS À CONTRÔLER (HORS FACTURE)", wrkX + 2.5, midY + 3.8);

    const wrkBoxH = rowH * EQUIPMENT_ITEMS.length;
    doc.setDrawColor(209, 213, 219);
    doc.rect(wrkX, midY + 5.5, wrkW, wrkBoxH);

    const worksList = repairOrder.requestedWorks || [];
    const halfCount = Math.ceil(REQUESTED_WORKS_CATALOG.length / 2);
    REQUESTED_WORKS_CATALOG.forEach((item, idx) => {
        const matched = worksList.find((w) => w.key === item.key || w.label === item.label);
        const checked = Boolean(matched?.checked);
        const colIdx = idx < halfCount ? 0 : 1;
        const rIdx = idx % halfCount;
        const ix = wrkX + 2.5 + colIdx * (wrkW / 2 - 1);
        const iy = midY + 9 + rIdx * 6.8;

        doc.setDrawColor(75, 85, 99);
        doc.setFillColor(checked ? 17 : 255, checked ? 24 : 255, checked ? 39 : 255);
        doc.rect(ix, iy - 2.6, 3.2, 3.2, checked ? "FD" : "S");
        doc.setFont("helvetica", checked ? "bold" : "normal");
        doc.setFontSize(7);
        doc.setTextColor(17, 24, 39);
        const suffix = matched?.details ? ` : ${matched.details.slice(0, 12)}` : "";
        doc.text((item.label + suffix).slice(0, 25), ix + 4.5, iy);
    });

    // ─── 5. Observations ─────────────────────────────────────────────────
    const obsY = Math.max(ey, midY + 5.5 + wrkBoxH) + 3.5;
    const sigHeight = 32;
    const footerReserve = 12;
    const obsH = Math.max(22, pageHeight - footerReserve - sigHeight - obsY - 4);

    doc.setDrawColor(156, 163, 175);
    doc.rect(margin, obsY, contentWidth, obsH);
    doc.setFillColor(243, 244, 246);
    doc.rect(margin, obsY, contentWidth, 5.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(17, 24, 39);
    doc.text("OBSERVATIONS, DEMANDES CLIENT & RÉSERVES", margin + 2.5, obsY + 3.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(31, 41, 55);
    const obsLines = doc.splitTextToSize(
        repairOrder.observations || "Aucune observation particulière mentionnée.",
        contentWidth - 6
    );
    doc.text(obsLines.slice(0, Math.floor((obsH - 8) / 3.8)), margin + 3, obsY + 10);

    // ─── 6. Trois Zones de Signature Manuscrite ──────────────────────────
    const sigY = obsY + obsH + 4;
    const sigGap = 4;
    const sigW = (contentWidth - sigGap * 2) / 3;
    const signers = [
        { label: "SIGNATURE CLIENT", signed: repairOrder.signedByClient },
        { label: "SIGNATURE CHAUFFEUR", signed: repairOrder.signedByDriver },
        { label: "SIGNATURE RÉPARATEUR", signed: repairOrder.signedByRepairer },
    ];

    signers.forEach((s, idx) => {
        const sx = margin + idx * (sigW + sigGap);
        doc.setDrawColor(156, 163, 175);
        doc.rect(sx, sigY, sigW, sigHeight);
        doc.setFillColor(249, 250, 251);
        doc.rect(sx, sigY, sigW, 5.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.3);
        doc.setTextColor(17, 24, 39);
        doc.text(s.label, sx + sigW / 2, sigY + 3.8, { align: "center" });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(107, 114, 128);
        doc.text(
            s.signed ? "Statut : Signé (vérifié)" : "Bon pour accord — Date & signature :",
            sx + 2.5,
            sigY + 9.5
        );
    });

    // ─── Pied de page légal A4 ───────────────────────────────────────────
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(107, 114, 128);
    doc.text(
        `${prefs.garageName} • NINEA : ${prefs.ninea} • RCCM : ${prefs.rccm} • Ordre de Réparation ${repairOrder.orderNumber}`,
        pageWidth / 2,
        pageHeight - 5.5,
        { align: "center" }
    );

    doc.save(`Ordre_Reparation_${repairOrder.orderNumber}.pdf`);
}
