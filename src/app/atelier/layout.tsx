"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { ATELIER_NAVIGATION } from "@/data/navigation";
import { ReactNode, useState } from "react";

export default function AtelierLayout({ children }: { children: ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="flex h-dvh bg-[#F7F8FA] text-foreground overflow-hidden">
            <Sidebar
                items={ATELIER_NAVIGATION}
                title="RV 69 Atelier"
                mobileOpen={mobileOpen}
                onClose={() => setMobileOpen(false)}
            />
            <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
                <Header appName="RV 69" role="Mécanicien" onMenuClick={() => setMobileOpen(true)} />
                <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 xl:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
