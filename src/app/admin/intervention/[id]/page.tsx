import { getInterventionById } from "@/app/actions/interventions";
import { InterventionDetailView } from "@/components/dashboard/intervention-detail-view";
import { notFound } from "next/navigation";

export default async function InterventionDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const result = await getInterventionById(id);

    if (!result.success || !result.data) {
        return notFound();
    }

    return <InterventionDetailView intervention={result.data} />;
}
