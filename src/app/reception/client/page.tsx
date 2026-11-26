export const dynamic = "force-dynamic";

import { getClients } from "@/app/actions/clients";
import { ClientList } from "@/components/dashboard/client-list";

export default async function ReceptionClientsPage() {
    const result = await getClients();
    const clients = result.success && result.data ? result.data : [];

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
            <ClientList initialClients={clients} />
        </div>
    );
}
