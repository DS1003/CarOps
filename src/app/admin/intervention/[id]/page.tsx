export const dynamic = "force-dynamic";

import { getInterventionById } from "@/app/actions/interventions";
import { getProducts } from "@/app/actions/products";
import { getSession } from "@/lib/auth";
import { InterventionDetailView } from "@/components/dashboard/intervention-detail-view";
import { notFound } from "next/navigation";

export default async function InterventionDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [result, productsRes, session] = await Promise.all([
        getInterventionById(id),
        getProducts(),
        getSession(),
    ]);

    if (!result.success || !result.data) {
        return notFound();
    }

    return (
        <InterventionDetailView
            intervention={result.data}
            catalogProducts={productsRes.success && productsRes.data ? productsRes.data : []}
            userRole={session?.user?.role || "ADMIN"}
        />
    );
}
