export const dynamic = "force-dynamic";

import { AgendaClient } from "@/components/dashboard/agenda-client";

export default function SecretaireAgendaPage() {
    return (
        <div className="bg-gray-50/30 min-h-screen">
            <AgendaClient />
        </div>
    );
}
