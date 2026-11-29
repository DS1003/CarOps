"use client";

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
} from "recharts";
import { ChartDataItem } from "@/data/dashboard";

interface DonutChartProps {
    data: ChartDataItem[];
}

function CustomDonutTooltip({
    active,
    payload,
}: {
    active?: boolean;
    payload?: Array<{ name: string; value: number }>;
}) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-gray-900 text-white px-3 py-1.5 rounded-lg shadow-lg text-xs font-medium">
            <span>{payload[0].name} : </span>
            <span className="font-bold">{payload[0].value}</span>
        </div>
    );
}

export function DonutChart({ data }: DonutChartProps) {
    const total = data.reduce((acc, curr) => acc + curr.value, 0);

    return (
        <div className="w-full flex flex-col min-w-0">
            <div className="relative h-[200px] sm:h-[220px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius="56%"
                            outerRadius="82%"
                            paddingAngle={3}
                            cornerRadius={6}
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomDonutTooltip />} />
                    </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-gray-900 tabular-nums">
                        {total}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        Total
                    </span>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-2">
                {data.map((item, i) => (
                    <div
                        key={i}
                        className="flex items-center justify-between gap-2 rounded-xl bg-gray-50/80 px-3 py-2 border border-gray-100 min-w-0"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                            />
                            <span className="text-xs font-medium text-gray-600 truncate">
                                {item.name}
                            </span>
                        </div>
                        <span className="text-xs font-bold text-gray-900 tabular-nums shrink-0">
                            {item.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
