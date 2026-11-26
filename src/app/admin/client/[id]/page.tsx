import { getClientById } from "@/app/actions/clients";
import { ClientDetailView } from "@/components/dashboard/client-detail-view";
import { notFound } from "next/navigation";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const clientResult = await getClientById(id);
    const client = clientResult.data;

    if (!client) {
        notFound();
    }

    return <ClientDetailView client={client} />;
}
