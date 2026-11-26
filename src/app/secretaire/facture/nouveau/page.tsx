export const dynamic = "force-dynamic";

import { getInterventions } from "@/app/actions/interventions";
import { getProducts } from "@/app/actions/products";
import { getServices } from "@/app/actions/services";
import { NewInvoiceForm } from "@/components/forms/new-invoice-form";

export default async function NewInvoicePage({
    searchParams,
}: {
    searchParams: Promise<{ intervention?: string }>;
}) {
    const params = await searchParams;
    const [interventionsResult, productsResult, servicesResult] = await Promise.all([
        getInterventions(),
        getProducts(),
        getServices(),
    ]);

    const interventions = interventionsResult.success && interventionsResult.data ? interventionsResult.data : [];
    const products = productsResult.success && productsResult.data ? productsResult.data : [];
    const services = servicesResult.success && servicesResult.data ? servicesResult.data : [];

    // Only finished interventions that aren't yet invoiced
    const readyInterventions = interventions.filter(
        (i: any) => i.status === "Terminé" && !i.invoice
    );

    return (
        <div className="max-w-5xl mx-auto">
            <NewInvoiceForm
                interventions={readyInterventions}
                products={products}
                services={services}
                initialInterventionId={params?.intervention || ""}
            />
        </div>
    );
}
