"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { RECEPTION_NAVIGATION } from "@/data/navigation";
import { ReactNode, useState } from "react";

export default function ReceptionLayout({ children }: { children: ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="flex h-dvh bg-[#F7F8FA] text-foreground overflow-hidden">
            <Sidebar
                items={RECEPTION_NAVIGATION}
                title="RV 69 Réception"
                mobileOpen={mobileOpen}
                onClose={() => setMobileOpen(false)}
            />
            <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
                <Header appName="RV 69" role="Réceptionniste" onMenuClick={() => setMobileOpen(true)} />
                <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 xl:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
