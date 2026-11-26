export const dynamic = "force-dynamic";

import { getInvoices } from "@/app/actions/invoices";
import { PaymentList } from "@/components/dashboard/payment-list";

export default async function PaiementsPage() {
    const result = await getInvoices();
    const paidInvoices = result.success && result.data
        ? result.data.filter((i: any) => i.status === "Payée")
        : [];

    return <PaymentList initialPayments={paidInvoices} />;
}
