"use client";

import { Button } from "@/components/ui/button";
import { Printer } from "reicon-react";
import { generateInvoicePdf } from "@/lib/pdf-invoice";

interface InvoicePrintProps {
    invoice: {
        id: string;
        customId: string;
        clientName: string;
        clientPhone?: string | null;
        clientEmail?: string | null;
        clientAddress?: string | null;
        clientCity?: string | null;
        vehicleLabel?: string;
        vehicleBrand?: string;
        vehicleModel?: string;
        vehiclePlate?: string;
        vehicleYear?: number | null;
        vehicleMileage?: number | null;
        interventionType: string;
        interventionStatus?: string;
        symptoms?: string | null;
        date: string;
        amount: number;
        status?: string;
        method?: string | null;
    };
}

export function InvoicePrintButton({ invoice }: InvoicePrintProps) {
    const handlePrint = async () => {
        await generateInvoicePdf({
            documentTitle: "FACTURE CLIENT",
            documentNumber: invoice.customId,
            issueDate: invoice.date,
            interventionStatus: invoice.interventionStatus,
            paymentStatus: invoice.status || "En attente",
            paymentMethod: invoice.method || null,
            client: {
                name: invoice.clientName,
                phone: invoice.clientPhone,
                email: invoice.clientEmail,
                address: invoice.clientAddress,
                city: invoice.clientCity,
            },
            vehicle: invoice.vehicleBrand
                ? {
                      brand: invoice.vehicleBrand,
                      model: invoice.vehicleModel || "",
                      plate: invoice.vehiclePlate || "",
                      year: invoice.vehicleYear,
                      mileage: invoice.vehicleMileage,
                  }
                : invoice.vehicleLabel
                  ? {
                        brand: invoice.vehicleLabel,
                        model: "",
                        plate: "",
                    }
                  : null,
            lines: [
                {
                    description: invoice.interventionType,
                    category: "Prestation",
                    quantity: 1,
                    unitPriceHT: invoice.amount / 1.2,
                },
            ],
            totalAmount: invoice.amount,
            notes: invoice.symptoms || null,
        });
    };

    return (
        <Button
            type="button"
            onClick={handlePrint}
            variant="ghost"
            size="icon"
            title="Télécharger la facture PDF"
            className="h-8 w-8 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"
        >
            <Printer className="h-4 w-4" />
        </Button>
    );
}
