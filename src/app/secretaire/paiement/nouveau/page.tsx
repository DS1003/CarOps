export const dynamic = "force-dynamic";

import { getInvoices } from "@/app/actions/invoices";
import { getInterventions } from "@/app/actions/interventions";
import { NewPaymentForm } from "@/components/forms/new-payment-form";

export default async function NewPaymentPage({
    searchParams,
}: {
    searchParams: Promise<{ invoice?: string; intervention?: string }>;
}) {
    const params = await searchParams;
    const [invoicesRes, interventionsRes] = await Promise.all([
        getInvoices(),
        getInterventions(),
    ]);

    const invoices = invoicesRes.success && invoicesRes.data ? invoicesRes.data : [];
    const interventions =
        interventionsRes.success && interventionsRes.data ? interventionsRes.data : [];

    // Pending and overdue invoices can be collected
    const pendingInvoices = invoices.filter(
        (inv: any) => inv.status === "En attente" || inv.status === "En retard"
    );

    // Recent paid invoices for history
    const recentPayments = invoices
        .filter((inv: any) => inv.status === "Payée")
        .slice(0, 10);

    // Finished interventions that don't have an invoice yet
    const unbilledInterventions = interventions.filter(
        (i: any) => i.status === "Terminé" && !i.invoice
    );

    return (
        <div className="max-w-[1400px] mx-auto">
            <NewPaymentForm
                invoices={pendingInvoices}
                unbilledInterventions={unbilledInterventions}
                recentPayments={recentPayments}
                initialInvoiceId={params?.invoice || ""}
                initialInterventionId={params?.intervention || ""}
            />
        </div>
    );
}
