"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logout, CloseCircle } from "reicon-react";
import { Button } from "@/components/ui/button";
import { NavSection } from "@/types";
import { logout, fetchSession, AuthUser } from "@/lib/auth-client";
import { useState, useEffect } from "react";

interface SidebarProps {
    items?: NavSection[];
    title?: string;
    mobileOpen?: boolean;
    onClose?: () => void;
}

export function Sidebar({ items = [], mobileOpen = false, onClose }: SidebarProps) {
    const pathname = usePathname();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {
        fetchSession().then(setUser);
    }, []);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
    };

    const navContent = (
        <aside className="flex h-full w-64 flex-col bg-white border-r border-gray-200/80">
            {/* Header — fixed height, never scrolls */}
            <div className="h-14 flex items-center justify-between px-4 border-b border-gray-100 shrink-0">
                <Link href="/" onClick={onClose} className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center p-0.5">
                        <Image src="/logo.png" alt="Logo RV 69" width={24} height={24} className="h-full w-full object-contain" priority />
                    </div>
                    <span className="text-lg font-black tracking-tight text-gray-900">
                        RV <span className="text-primary">69</span>
                    </span>
                </Link>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fermer le menu"
                        className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                    >
                        <CloseCircle className="h-5 w-5" />
                    </button>
                )}
            </div>

            {/* Nav — scrollable area */}
            <div className="flex-1 overflow-y-auto px-3 py-3 sidebar-scroll">
                <nav className="space-y-3">
                    {items.map((section, i) => (
                        <div key={i} className="space-y-0.5">
                            <h3 className="px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                                {section.title}
                            </h3>
                            <div className="space-y-0.5">
                                {section.items.map((item) => {
                                    const rootPaths = ["/admin", "/reception", "/secretaire", "/atelier"];
                                    const allHrefs = items.flatMap((s) => s.items.map((i) => i.href));
                                    const hasMoreSpecificMatch = allHrefs.some(
                                        (h) =>
                                            h !== item.href &&
                                            h.startsWith(item.href + "/") &&
                                            (pathname === h || pathname.startsWith(h + "/"))
                                    );
                                    const isActive =
                                        pathname === item.href ||
                                        (!rootPaths.includes(item.href) &&
                                            !hasMoreSpecificMatch &&
                                            pathname.startsWith(item.href + "/"));
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={onClose}
                                            className={cn(
                                                "group flex items-center gap-3 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all duration-150",
                                                isActive
                                                    ? "bg-primary/10 text-primary font-semibold"
                                                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    "h-[18px] w-[18px] shrink-0 transition-colors",
                                                    isActive ? "text-primary" : "text-gray-400 group-hover:text-gray-700"
                                                )}
                                            />
                                            <span className="truncate">{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>
            </div>

            {/* User card — fixed at bottom, never scrolls */}
            <div className="px-3 py-2 border-t border-gray-100 shrink-0">
                <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase shrink-0">
                        {user?.name?.charAt(0) || "R"}
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                            {user?.name || "Chargement..."}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                            {user?.email || ""}
                        </p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        title={loggingOut ? "Déconnexion..." : "Déconnexion"}
                        className="h-8 w-8 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                    >
                        <Logout className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </aside>
    );

    return (
        <>
            {/* Desktop persistent sidebar */}
            <div className="hidden lg:block h-screen shrink-0">{navContent}</div>

            {/* Mobile slide-over drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
                        onClick={onClose}
                    />
                    <div className="relative z-10 h-full animate-in slide-in-from-left duration-200">
                        {navContent}
                    </div>
                </div>
            )}
        </>
    );
}
