"use client";

import {
    ArrowUp,
    ArrowDown,
    Users,
    Car,
    Settings2,
    ChartTrend,
    ClipboardList,
    Banknote,
    AlertTriangle,
    FileText,
} from "reicon-react";
import { Stat } from "@/types";

interface StatCardProps {
    data: Stat;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
    users: Users,
    car: Car,
    wrench: Settings2,
    trending: ChartTrend,
    clipboard: ClipboardList,
    banknote: Banknote,
    alert: AlertTriangle,
    "file-text": FileText,
};

export function StatCard({ data }: StatCardProps) {
    const isPositive = data.trend && data.trend.startsWith("+");
    const Icon = data.iconName
        ? ICON_MAP[data.iconName] || ChartTrend
        : data.icon || ChartTrend;

    return (
        <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.08)] hover:border-gray-300/80 transition-all duration-200 h-full flex flex-col justify-between group">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-gray-500 truncate">
                        {data.label}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mt-2 tabular-nums">
                        {data.value}
                    </p>
                </div>

                <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                    <Icon className="h-5 w-5" />
                </div>
            </div>

            {data.trend && (
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${
                            isPositive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                        }`}
                    >
                        {isPositive ? (
                            <ArrowUp className="h-3 w-3" />
                        ) : (
                            <ArrowDown className="h-3 w-3" />
                        )}
                        {data.trend}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">
                        vs mois dernier
                    </span>
                </div>
            )}
        </div>
    );
}
