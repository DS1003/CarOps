export const dynamic = "force-dynamic";

import { getSecretariatStats } from "@/app/actions/secretariat";
import { SecretaireDashboardView } from "@/components/dashboard/secretaire-dashboard-view";

export default async function SecretaireDashboard() {
    const result = await getSecretariatStats();

    if (!result.success || !result.data) {
        return (
            <div className="p-6 bg-white rounded-2xl border border-gray-200 text-sm text-gray-600">
                Erreur de chargement de l&apos;espace secrétariat.
            </div>
        );
    }

    return <SecretaireDashboardView data={result.data} />;
}
