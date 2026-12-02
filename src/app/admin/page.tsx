export const dynamic = "force-dynamic";

import Link from "next/link";
import { getDashboardStats, DashboardPeriod } from "@/app/actions/dashboard";
import { StatCard } from "@/components/dashboard/stat-card";
import { RecentInterventions } from "@/components/dashboard/recent-interventions";
import { BarChart } from "@/components/dashboard/bar-chart";
import { DonutChart } from "@/components/dashboard/donut-chart";
import { DashboardActions } from "@/components/dashboard/dashboard-actions";
import { PaymentMethodLogo, PaymentMethodBadge } from "@/components/ui/payment-method-selector";
import { formatQuantityWithUnit } from "@/lib/inventory";
import {
    Settings2,
    FileText,
    Banknote,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle,
} from "reicon-react";

const VALID_PERIODS: DashboardPeriod[] = [
    "today",
    "week",
    "month",
    "quarter",
    "year",
    "all",
];

export default async function AdminDashboard({
    searchParams,
}: {
    searchParams: Promise<{ period?: string }>;
}) {
    const resolvedParams = await searchParams;
    const rawPeriod = resolvedParams?.period as DashboardPeriod | undefined;
    const period: DashboardPeriod =
        rawPeriod && VALID_PERIODS.includes(rawPeriod) ? rawPeriod : "month";

    const statsResult = await getDashboardStats(period);

    if (!statsResult.success || !statsResult.data) {
        return (
            <div className="p-6 bg-white rounded-2xl border border-gray-200 text-sm text-gray-600">
                Erreur de chargement des statistiques.
            </div>
        );
    }

    const {
        stats,
        operationalStats,
        paymentMethodsBreakdown,
        recentPayments,
        lowStockProducts,
        recentInterventions,
        donutData,
        barChartData,
    } = statsResult.data;

    const iconNameMap: Record<string, string> = {
        "Clients Actifs": "users",
        "Véhicules": "car",
        "Opérations Globales": "wrench",
        "Chiffre d'Affaires": "trending",
    };

    const colorMap: Record<string, string> = {
        "Clients Actifs": "text-blue-500",
        "Véhicules": "text-purple-500",
        "Opérations Globales": "text-amber-500",
        "Chiffre d'Affaires": "text-emerald-500",
    };

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                        Tableau de Bord
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Données en temps réel de votre garage (base de données synchronisée).
                    </p>
                </div>
                <DashboardActions period={period} data={{ stats, recentInterventions }} />
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 auto-rows-fr">
                {stats.map((stat: any) => (
                    <StatCard
                        key={stat.label}
                        data={{
                            ...stat,
                            iconName: iconNameMap[stat.label],
                            color: colorMap[stat.label],
                            trendType: stat.trendType as "up" | "down",
                        }}
                    />
                ))}
            </div>

            {/* Live Operational Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <Link
                    href="/admin/intervention"
                    className="bg-white p-4 rounded-2xl border border-gray-200/80 hover:border-blue-300 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3.5 transition-all"
                >
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Settings2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-500">Atelier actif</div>
                        <div className="text-sm font-bold text-gray-900 truncate">
                            {operationalStats.inProgressCount} en cours • {operationalStats.waitingCount} en attente
                        </div>
                    </div>
                </Link>

                <Link
                    href="/admin/facture"
                    className="bg-white p-4 rounded-2xl border border-gray-200/80 hover:border-amber-300 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3.5 transition-all"
                >
                    <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-500">À facturer</div>
                        <div className="text-sm font-bold text-gray-900 truncate">
                            {operationalStats.unbilledCount} dossier(s) • {operationalStats.unbilledAmount.toLocaleString("fr-FR")} F CFA
                        </div>
                    </div>
                </Link>

                <Link
                    href="/admin/facture"
                    className="bg-white p-4 rounded-2xl border border-gray-200/80 hover:border-emerald-300 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3.5 transition-all"
                >
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Banknote className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-500">Factures en attente</div>
                        <div className="text-sm font-bold text-gray-900 truncate">
                            {operationalStats.pendingInvoicesCount} • {operationalStats.pendingInvoicesAmount.toLocaleString("fr-FR")} F CFA
                        </div>
                    </div>
                </Link>

                <Link
                    href="/admin/produit"
                    className="bg-white p-4 rounded-2xl border border-gray-200/80 hover:border-rose-300 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] flex items-center gap-3.5 transition-all"
                >
                    <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-500">Alertes Stock</div>
                        <div className="text-sm font-bold text-gray-900 truncate">
                            {operationalStats.lowStockCount} produit(s) critique(s)
                        </div>
                    </div>
                </Link>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 min-w-0 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-4 sm:p-6">
                    <BarChart data={barChartData} />
                </div>

                <div className="min-w-0 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-4 sm:p-6 flex flex-col justify-between">
                    <div className="mb-2">
                        <h3 className="text-base sm:text-lg font-bold text-gray-900">
                            Répartition Services
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Par type d&apos;intervention
                        </p>
                    </div>
                    {donutData.length > 0 ? (
                        <DonutChart data={donutData} />
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-sm text-gray-400 py-12">
                            Pas assez de données
                        </div>
                    )}
                </div>
            </div>

            {/* Live DB Panels: Payments Breakdown, Recent Payments & Critical Stock */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {/* Payment Methods Breakdown */}
                <div className="min-w-0 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-gray-900">Moyens de Paiement</h3>
                            <p className="text-xs text-gray-500">Répartition des encaissements réels</p>
                        </div>
                        <Link href="/admin/paiement" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5 shrink-0 whitespace-nowrap">
                            Détails <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {paymentMethodsBreakdown.length === 0 ? (
                        <p className="text-xs text-gray-400 py-6 text-center">Aucun encaissement enregistré.</p>
                    ) : (
                        <div className="space-y-3">
                            {paymentMethodsBreakdown.map((item) => (
                                <div key={item.method} className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="inline-flex items-center gap-2 font-semibold text-gray-800 min-w-0">
                                            <PaymentMethodLogo method={item.method} className="h-5 w-5 shrink-0" />
                                            <span className="truncate">{item.method}</span>
                                            <span className="text-gray-400 font-normal shrink-0">({item.count})</span>
                                        </span>
                                        <span className="font-bold text-gray-900 tabular-nums whitespace-nowrap shrink-0">
                                            {item.amount.toLocaleString("fr-FR")} F CFA ({item.percentage}%)
                                        </span>
                                    </div>
                                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 rounded-full"
                                            style={{ width: `${item.percentage}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent Paid Invoices */}
                <div className="min-w-0 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-gray-900">Derniers Encaissements</h3>
                            <p className="text-xs text-gray-500">Historique récent horodaté</p>
                        </div>
                        <Link href="/admin/paiement" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5 shrink-0 whitespace-nowrap">
                            Voir tout <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {recentPayments.length === 0 ? (
                        <p className="text-xs text-gray-400 py-6 text-center">Aucun encaissement récent.</p>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {recentPayments.map((pay) => (
                                <div key={pay.id} className="py-2.5 first:pt-0.5 last:pb-0.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="text-xs font-bold text-gray-900 whitespace-nowrap shrink-0">
                                                {pay.customId}
                                            </span>
                                            <span className="text-gray-300 shrink-0">•</span>
                                            <span className="text-xs font-semibold text-gray-700 truncate">
                                                {pay.clientName}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                                            +{pay.amount.toLocaleString("fr-FR")} F CFA
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] text-gray-400 whitespace-nowrap">
                                            {new Date(pay.date).toLocaleString("fr-FR", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </span>
                                        <PaymentMethodBadge method={pay.method} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Critical Stock Alerts */}
                <div className="md:col-span-2 xl:col-span-1 min-w-0 bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] border border-gray-200/80 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-gray-900">Stock Critique</h3>
                            <p className="text-xs text-gray-500">Produits à réapprovisionner</p>
                        </div>
                        <Link href="/admin/produit" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5 shrink-0 whitespace-nowrap">
                            Stock <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {lowStockProducts.length === 0 ? (
                        <div className="py-6 text-center space-y-1.5">
                            <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto" />
                            <p className="text-xs font-semibold text-gray-700">Tous les stocks sont bons</p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {lowStockProducts.map((p) => (
                                <div key={p.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-rose-50/50 border border-rose-100">
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-gray-900 truncate">{p.name}</div>
                                        <div className="text-[11px] text-gray-500">{p.category}</div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold shrink-0 tabular-nums">
                                        {formatQuantityWithUnit(p.stock, p.unit)} / {formatQuantityWithUnit(p.minStock, p.unit)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Interventions */}
            <RecentInterventions interventions={recentInterventions} />
        </div>
    );
}
