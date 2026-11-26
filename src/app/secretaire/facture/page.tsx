export const dynamic = "force-dynamic";

import { getInvoices } from "@/app/actions/invoices";
import { getInterventions } from "@/app/actions/interventions";
import { InvoiceList } from "@/components/dashboard/invoice-list";

export default async function SecretariatInvoicesPage() {
    const [invoicesRes, interventionsRes] = await Promise.all([
        getInvoices(),
        getInterventions(),
    ]);
    const invoices = invoicesRes.success && invoicesRes.data ? invoicesRes.data : [];
    const interventions =
        interventionsRes.success && interventionsRes.data ? interventionsRes.data : [];
    const unbilledInterventions = interventions.filter(
        (i: any) => i.status === "Terminé" && !i.invoice
    );

    return (
        <div className="max-w-[1600px] mx-auto">
            <InvoiceList
                initialInvoices={invoices}
                unbilledInterventions={unbilledInterventions}
                isAdmin={true}
            />
        </div>
    );
}
