"use client";

import { useState } from "react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart as RechartsBarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";
import { ChartDataItem } from "@/data/dashboard";
import { ChartBar, ChartLine } from "reicon-react";

interface BarChartProps {
    data: ChartDataItem[];
}

function formatCompactCFA(value: number): string {
    if (value >= 1_000_000) {
        return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
    }
    if (value >= 1_000) {
        return `${Math.round(value / 1_000)}k`;
    }
    return `${value}`;
}

function CustomTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: Array<{ value: number }>;
    label?: string;
}) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-gray-900 text-white px-3.5 py-2 rounded-xl shadow-lg border border-gray-800 text-xs">
            <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">
                {label}
            </p>
            <p className="text-sm font-bold mt-0.5 tabular-nums">
                {Number(payload[0].value).toLocaleString("fr-FR")} F CFA
            </p>
        </div>
    );
}

export function BarChart({ data }: BarChartProps) {
    const [chartType, setChartType] = useState<"area" | "bar">("area");

    const formattedData = data.map((d) => ({
        ...d,
        shortName: d.name.slice(0, 3),
    }));

    return (
        <div className="h-full flex flex-col min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                        Revenus Mensuels
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Évolution des encaissements sur les 6 derniers mois
                    </p>
                </div>

                <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl border border-gray-200/60 shrink-0">
                    <button
                        type="button"
                        onClick={() => setChartType("area")}
                        className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] sm:min-h-[32px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            chartType === "area"
                                ? "bg-white text-gray-900 shadow-xs"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        <ChartLine className="h-3.5 w-3.5" />
                        Courbe
                    </button>
                    <button
                        type="button"
                        onClick={() => setChartType("bar")}
                        className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] sm:min-h-[32px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            chartType === "bar"
                                ? "bg-white text-gray-900 shadow-xs"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        <ChartBar className="h-3.5 w-3.5" />
                        Barres
                    </button>
                </div>
            </div>

            <div className="flex-1 h-[230px] sm:h-[260px] lg:h-[280px] min-w-0 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {chartType === "area" ? (
                        <AreaChart
                            data={formattedData}
                            margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                        >
                            <defs>
                                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#E31B23" stopOpacity={0.22} />
                                    <stop offset="100%" stopColor="#E31B23" stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#F1F5F9"
                            />
                            <XAxis
                                dataKey="shortName"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "#94A3B8", fontSize: 11, fontWeight: 600 }}
                                dy={8}
                            />
                            <YAxis
                                width={46}
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "#94A3B8", fontSize: 11, fontWeight: 500 }}
                                tickFormatter={formatCompactCFA}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#E31B23"
                                strokeWidth={2.5}
                                fill="url(#revenueFill)"
                                activeDot={{ r: 5, fill: "#E31B23", stroke: "#fff", strokeWidth: 2 }}
                            />
                        </AreaChart>
                    ) : (
                        <RechartsBarChart
                            data={formattedData}
                            margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#F1F5F9"
                            />
                            <XAxis
                                dataKey="shortName"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "#94A3B8", fontSize: 11, fontWeight: 600 }}
                                dy={8}
                            />
                            <YAxis
                                width={46}
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "#94A3B8", fontSize: 11, fontWeight: 500 }}
                                tickFormatter={formatCompactCFA}
                            />
                            <Tooltip
                                content={<CustomTooltip />}
                                cursor={{ fill: "rgba(241, 245, 249, 0.7)" }}
                            />
                            <Bar
                                dataKey="value"
                                fill="#E31B23"
                                radius={[8, 8, 0, 0]}
                                maxBarSize={44}
                            />
                        </RechartsBarChart>
                    )}
                </ResponsiveContainer>
            </div>
        </div>
    );
}
