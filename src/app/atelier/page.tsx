export const dynamic = "force-dynamic";

import { getInterventions } from "@/app/actions/interventions";
import { InterventionKanban } from "@/components/dashboard/intervention-kanban";

export default async function AtelierPage() {
    const result = await getInterventions();
    const interventions = result.success ? result.data : [];

    return (
        <div className="max-w-[1600px] mx-auto space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                    Espace Mécanicien
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                    Gestion des tâches et suivi des réparations.
                </p>
            </div>
            <InterventionKanban initialInterventions={interventions || []} />
        </div>
    );
}
