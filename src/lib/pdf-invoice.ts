import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { DEFAULT_CURRENCY_SYMBOL, formatMoney } from "@/lib/currency";
import { formatQuantityWithUnit } from "@/lib/inventory";

export interface PdfInvoiceLine {
    description: string;
    category: string;
    condition?: string | null;
    unit?: string | null;
    quantity: number;
    unitPriceHT: number;
}

export interface PdfInvoiceInput {
    documentTitle?: string;
    documentNumber: string;
    issueDate: string;
    interventionStatus?: string;
    paymentStatus: "Payée" | "En attente" | "En retard" | "Non facturée" | string;
    paymentMethod?: string | null;
    client: {
        name: string;
        phone?: string | null;
        email?: string | null;
        address?: string | null;
        city?: string | null;
    };
    vehicle?: {
        brand: string;
        model: string;
        plate: string;
        year?: number | null;
        mileage?: number | null;
    } | null;
    lines: PdfInvoiceLine[];
    totalAmount: number;
    notes?: string | null;
}

interface GaragePrefs {
    garageName: string;
    ninea: string;
    rccm: string;
    address: string;
    phone: string;
    email: string;
    currency: string;
    invoiceFooterNote?: string;
    vatRate?: number;
}

export function getGaragePrefs(): GaragePrefs {
    const defaults: GaragePrefs = {
        garageName: "RV 69 Premium Garage",
        ninea: "006543212 2V2",
        rccm: "SN.DKR.2023.B.14820",
        address: "Zone Industrielle - Km 4,5 Bd du Centenaire, Dakar",
        phone: "+221 33 824 69 69",
        email: "contact@rv69garage.sn",
        currency: DEFAULT_CURRENCY_SYMBOL,
        invoiceFooterNote: "Facture établie conformément à la réglementation fiscale sénégalaise (DGID) et aux normes de l'OHADA. Pénalités de retard au taux légal en vigueur. Escompte : néant.",
        vatRate: 18,
    };
    if (typeof window === "undefined") return defaults;
    try {
        const raw = localStorage.getItem("rv69_preferences");
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        const ninea = parsed.ninea || (parsed.siret && parsed.siret !== "123 456 789 00010" ? parsed.siret : defaults.ninea);
        const rccm = parsed.rccm || (parsed.vatNumber && parsed.vatNumber !== "FR 12 345678910" ? parsed.vatNumber : defaults.rccm);
        const address = parsed.address && !parsed.address.includes("Lyon") ? parsed.address : defaults.address;
        const phone = parsed.phone && !parsed.phone.includes("04 78") ? parsed.phone : defaults.phone;
        const email = parsed.email && !parsed.email.includes(".fr") ? parsed.email : defaults.email;
        const invoiceFooterNote = parsed.invoiceFooterNote && !parsed.invoiceFooterNote.includes("26 240")
            ? parsed.invoiceFooterNote
            : defaults.invoiceFooterNote;

        return {
            garageName: parsed.garageName || defaults.garageName,
            ninea,
            rccm,
            address,
            phone,
            email,
            currency: DEFAULT_CURRENCY_SYMBOL,
            invoiceFooterNote,
            vatRate: typeof parsed.vatRate === "number" ? parsed.vatRate : defaults.vatRate,
        };
    } catch {
        return defaults;
    }
}

export async function loadLogoDataUrl(): Promise<string | null> {
    if (typeof window === "undefined") return null;
    try {
        const res = await fetch("/logo.png");
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

function formatNumber(n: number): string {
    return n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
}

function getPaymentStatusLabel(status: string): string {
    switch (status) {
        case "Payée":
            return "PAYÉE";
        case "En attente":
            return "EN ATTENTE DE PAIEMENT";
        case "En retard":
            return "EN RETARD DE PAIEMENT";
        default:
            return "NON FACTURÉE";
    }
}

export async function generateInvoicePdf(input: PdfInvoiceInput): Promise<void> {
    const doc = new jsPDF();
    const prefs = getGaragePrefs();
    const logoDataUrl = await loadLogoDataUrl();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;

    // 1. Minimalist Clean Header (White background, B&W print friendly)
    let textStartX = margin;
    if (logoDataUrl) {
        try {
            doc.setDrawColor(229, 231, 235);
            doc.setLineWidth(0.3);
            doc.roundedRect(margin, 12, 20, 20, 2, 2, "S");
            doc.addImage(logoDataUrl, "PNG", margin + 1.5, 13.5, 17, 17);
            textStartX = margin + 25;
        } catch {
            // Fallback without image
        }
    }

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("RV 69", textStartX, 19);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    doc.text(prefs.garageName, textStartX, 24.5);
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    doc.text("VENTE • ACHAT • ENTRETIEN AUTO & MOTOS", textStartX, 29.5);

    // Right Header: Document Title & Metadata
    const docTitle = input.documentTitle || "FACTURE CLIENT";
    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(docTitle, pageWidth - margin, 17.5, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    doc.text(`N° : ${input.documentNumber}`, pageWidth - margin, 23.5, { align: "right" });
    doc.text(
        `Émise le : ${new Date(input.issueDate).toLocaleString("fr-FR", {
            dateStyle: "short",
            timeStyle: "short",
        })}`,
        pageWidth - margin,
        28.5,
        { align: "right" }
    );
    if (input.interventionStatus) {
        doc.text(
            `Intervention : ${input.interventionStatus}`,
            pageWidth - margin,
            33.5,
            { align: "right" }
        );
    }

    // Crisp minimalist divider
    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.7);
    doc.line(margin, 38, pageWidth - margin, 38);

    // 2. Minimalist Payment Status Bar (Outlined for crisp B&W printing)
    const statusLabel = getPaymentStatusLabel(input.paymentStatus);
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(156, 163, 175);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, 43, contentWidth, 10, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(17, 24, 39);
    doc.text(`STATUT DE PAIEMENT : ${statusLabel}`, margin + 4, 49.2);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(55, 65, 81);
    const rightStatusText = input.paymentMethod
        ? `Mode de règlement : ${input.paymentMethod}`
        : "Échéance : À réception";
    doc.text(rightStatusText, pageWidth - margin - 4, 49.2, { align: "right" });

    // 3. Two-Column Emitter & Client/Vehicle Cards (Clean B&W outline)
    const boxY = 58;
    const boxW = (contentWidth - 6) / 2;
    const boxH = 40;

    // Left: Émetteur
    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, boxY, boxW, boxH, 1.5, 1.5, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    doc.text("ÉMETTEUR", margin + 4.5, boxY + 6.5);
    doc.setDrawColor(229, 231, 235);
    doc.line(margin + 4.5, boxY + 8.5, margin + boxW - 4.5, boxY + 8.5);

    doc.setFontSize(9.5);
    doc.setTextColor(17, 24, 39);
    doc.text(prefs.garageName, margin + 4.5, boxY + 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(55, 65, 81);
    doc.text(prefs.address || "Zone Industrielle - Km 4,5 Bd du Centenaire, Dakar", margin + 4.5, boxY + 19.5);
    doc.text(`NINEA : ${prefs.ninea}`, margin + 4.5, boxY + 24.5);
    doc.text(`RCCM : ${prefs.rccm}`, margin + 4.5, boxY + 29.5);
    doc.text(`Tél : ${prefs.phone} • ${prefs.email}`, margin + 4.5, boxY + 34.5);

    // Right: Client & Véhicule
    const rightX = margin + boxW + 6;
    doc.setDrawColor(209, 213, 219);
    doc.roundedRect(rightX, boxY, boxW, boxH, 1.5, 1.5, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    doc.text("CLIENT & VÉHICULE", rightX + 4.5, boxY + 6.5);
    doc.setDrawColor(229, 231, 235);
    doc.line(rightX + 4.5, boxY + 8.5, rightX + boxW - 4.5, boxY + 8.5);

    doc.setFontSize(9.5);
    doc.setTextColor(17, 24, 39);
    doc.text(input.client.name || "Client", rightX + 4.5, boxY + 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(55, 65, 81);
    const contactLine = [input.client.phone, input.client.email].filter(Boolean).join(" • ");
    if (contactLine) {
        doc.text(contactLine, rightX + 4.5, boxY + 19.5);
    }

    const addrParts: string[] = [];
    if (input.client.address) addrParts.push(input.client.address);
    if (
        input.client.city &&
        (!input.client.address ||
            !input.client.address.toLowerCase().includes(input.client.city.toLowerCase()))
    ) {
        addrParts.push(input.client.city);
    }
    const addrLine = addrParts.join(", ");
    if (addrLine) {
        doc.text(addrLine, rightX + 4.5, boxY + 24.5);
    }

    if (input.vehicle) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(17, 24, 39);
        const vehicleTitle = [
            input.vehicle.brand,
            input.vehicle.model,
            input.vehicle.plate ? `(${input.vehicle.plate})` : "",
        ]
            .filter(Boolean)
            .join(" ");
        doc.text(`Véhicule : ${vehicleTitle}`, rightX + 4.5, boxY + 30.5);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(55, 65, 81);
        const techBits = [
            input.vehicle.year ? `Année ${input.vehicle.year}` : null,
            input.vehicle.mileage != null ? `${formatNumber(input.vehicle.mileage)} km` : null,
        ].filter(Boolean);
        if (techBits.length > 0) {
            doc.text(techBits.join(" • "), rightX + 4.5, boxY + 35.5);
        }
    }

    // 4. Minimalist Items Table (Light header + crisp borders for B&W)
    const rows =
        input.lines.length > 0
            ? input.lines.map((l) => {
                const lineTotal = l.quantity * l.unitPriceHT;
                const qtyLabel = l.unit
                    ? formatQuantityWithUnit(l.quantity, l.unit)
                    : String(Number(l.quantity.toFixed(3)));
                const condLabel =
                    l.condition === "OCCASION"
                        ? "Occasion"
                        : l.condition === "NEUF"
                          ? "Neuf"
                          : l.condition || "-";
                return [
                    l.description,
                    l.category,
                    condLabel,
                    qtyLabel,
                    l.unitPriceHT > 0 ? formatMoney(l.unitPriceHT, prefs.currency) : "Inclus",
                    "20%",
                    lineTotal > 0 ? formatMoney(lineTotal, prefs.currency) : "Inclus",
                ];
            })
            : [
                [
                    "Prestation atelier",
                    "Intervention",
                    "-",
                    "1",
                    formatMoney(input.totalAmount / 1.2, prefs.currency),
                    "20%",
                    formatMoney(input.totalAmount / 1.2, prefs.currency),
                ],
            ];

    autoTable(doc, {
        startY: boxY + boxH + 7,
        head: [["Description", "Type", "État", "Qté", "P.U. HT", "TVA", "Total HT"]],
        body: rows,
        theme: "plain",
        styles: {
            fontSize: 8.2,
            cellPadding: { top: 3.5, bottom: 3.5, left: 2.5, right: 2.5 },
            textColor: [31, 41, 55],
            lineColor: [229, 231, 235],
            lineWidth: { bottom: 0.25 },
        },
        headStyles: {
            fillColor: [243, 244, 246],
            textColor: [17, 24, 39],
            fontStyle: "bold",
            fontSize: 7.8,
            lineColor: [17, 24, 39],
            lineWidth: { top: 0.5, bottom: 0.7 },
        },
        columnStyles: {
            0: { cellWidth: "auto" },
            1: { cellWidth: 22 },
            2: { cellWidth: 18, halign: "center" },
            3: { cellWidth: 18, halign: "center" },
            4: { cellWidth: 24, halign: "right" },
            5: { cellWidth: 13, halign: "center" },
            6: { cellWidth: 26, halign: "right" },
        },
        margin: { left: margin, right: margin },
    });

    const afterTableY = (doc as any).lastAutoTable?.finalY || 150;

    // 5. Minimalist Totals Block (Light B&W friendly)
    const totalTTC = input.totalAmount || 0;
    const totalHT = totalTTC / 1.2;
    const tvaAmount = totalTTC - totalHT;

    const totalsW = 76;
    const totalsX = pageWidth - margin - totalsW;
    const totalsY = Math.min(afterTableY + 8, pageHeight - 66);

    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.35);
    doc.roundedRect(totalsX, totalsY, totalsW, 28, 1.5, 1.5, "S");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    doc.text("Total HT", totalsX + 4.5, totalsY + 6.5);
    doc.setTextColor(17, 24, 39);
    doc.text(formatMoney(totalHT, prefs.currency), pageWidth - margin - 4.5, totalsY + 6.5, {
        align: "right",
    });

    doc.setTextColor(75, 85, 99);
    doc.text("TVA (20 %)", totalsX + 4.5, totalsY + 12.5);
    doc.setTextColor(17, 24, 39);
    doc.text(formatMoney(tvaAmount, prefs.currency), pageWidth - margin - 4.5, totalsY + 12.5, {
        align: "right",
    });

    // Crisp divider + Light highlight for NET À PAYER TTC
    doc.setFillColor(243, 244, 246);
    doc.rect(totalsX + 0.3, totalsY + 16, totalsW - 0.6, 11.7, "F");
    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.6);
    doc.line(totalsX, totalsY + 16, totalsX + totalsW, totalsY + 16);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(17, 24, 39);
    doc.text("NET À PAYER TTC", totalsX + 4.5, totalsY + 23.5);
    doc.setFontSize(10.5);
    doc.text(formatMoney(totalTTC, prefs.currency), pageWidth - margin - 4.5, totalsY + 23.5, {
        align: "right",
    });

    if (input.notes) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(107, 114, 128);
        doc.text("OBSERVATIONS", margin, totalsY + 5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.setTextColor(55, 65, 81);
        const splitNotes = doc.splitTextToSize(input.notes, totalsX - margin - 10);
        doc.text(splitNotes, margin, totalsY + 10.5);
    }

    // 6. Minimalist 2026-Compliant Footer
    const footerTop = pageHeight - 28;
    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.35);
    doc.line(margin, footerTop, pageWidth - margin, footerTop);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(107, 114, 128);
    const footerLegal = prefs.invoiceFooterNote || "Mentions légales : En cas de retard de paiement, pénalité exigible selon la réglementation en vigueur.";
    const splitLegal = doc.splitTextToSize(footerLegal, contentWidth);
    doc.text(splitLegal, pageWidth / 2, footerTop + 4.5, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.3);
    doc.setTextColor(17, 24, 39);
    const garageLine = [
        prefs.garageName,
        prefs.ninea ? `NINEA : ${prefs.ninea}` : null,
        prefs.rccm ? `RCCM : ${prefs.rccm}` : null,
        prefs.phone ? `Tél : ${prefs.phone}` : null,
        prefs.email ? prefs.email : null,
    ].filter(Boolean).join(" • ");
    doc.text(garageLine, pageWidth / 2, footerTop + 14.5, {
        align: "center",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(156, 163, 175);
    doc.text("Document généré électroniquement par RV 69 CarOps — Page 1 / 1", pageWidth / 2, footerTop + 20, {
        align: "center",
    });

    doc.save(`Facture_${input.documentNumber}.pdf`);
}
