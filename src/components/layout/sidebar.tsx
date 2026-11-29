"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logout, CloseCircle, ChevronLeft, ChevronRight } from "reicon-react";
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

const COLLAPSE_KEY = "rv69_sidebar_collapsed";

export function Sidebar({ items = [], mobileOpen = false, onClose }: SidebarProps) {
    const pathname = usePathname();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);
    // null = auto (rail on tablet landscape 1024-1279px, expanded on desktop >=1280px)
    const [collapsedPref, setCollapsedPref] = useState<boolean | null>(null);
    const [isCompactViewport, setIsCompactViewport] = useState(false);

    useEffect(() => {
        fetchSession().then(setUser);
        try {
            const saved = localStorage.getItem(COLLAPSE_KEY);
            if (saved === "true") setCollapsedPref(true);
            else if (saved === "false") setCollapsedPref(false);
        } catch {
            // ignore storage errors
        }

        const mq = window.matchMedia("(min-width: 1024px) and (max-width: 1279px)");
        const update = () => setIsCompactViewport(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);

    // Close drawer with Escape on mobile & tablet portrait
    useEffect(() => {
        if (!mobileOpen || !onClose) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [mobileOpen, onClose]);

    const effectiveCollapsed =
        collapsedPref !== null ? collapsedPref : isCompactViewport;

    const toggleCollapse = () => {
        const next = !effectiveCollapsed;
        setCollapsedPref(next);
        try {
            localStorage.setItem(COLLAPSE_KEY, String(next));
        } catch {
            // ignore
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
    };

    const renderNavContent = (isCollapsed: boolean, isDrawer = false) => (
        <aside
            className={cn(
                "flex h-full flex-col bg-white border-r border-gray-200/80 transition-all duration-200 ease-out",
                isDrawer ? "w-[280px] max-w-[85vw]" : isCollapsed ? "w-[76px]" : "w-64"
            )}
        >
            {/* Header — fixed height, never scrolls */}
            <div
                className={cn(
                    "h-16 flex items-center border-b border-gray-100 shrink-0",
                    isCollapsed ? "justify-center px-2" : "justify-between px-4"
                )}
            >
                <Link
                    href="/"
                    onClick={onClose}
                    className="flex items-center gap-2.5 min-w-0"
                    title="RV 69"
                >
                    <div className="h-8 w-8 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-1 shrink-0 shadow-xs">
                        <Image
                            src="/logo.png"
                            alt="Logo RV 69"
                            width={24}
                            height={24}
                            className="h-full w-full object-contain"
                            priority
                        />
                    </div>
                    {!isCollapsed && (
                        <span className="text-lg font-black tracking-tight text-gray-900 truncate">
                            RV <span className="text-primary">69</span>
                        </span>
                    )}
                </Link>

                {isDrawer && onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fermer le menu"
                        className="lg:hidden h-10 w-10 flex items-center justify-center rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
                    >
                        <CloseCircle className="h-5 w-5" />
                    </button>
                )}

                {/* Desktop & Tablet Landscape collapse toggle */}
                {!isDrawer && !isCollapsed && (
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        aria-label="Réduire le menu"
                        title="Réduire le menu"
                        className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                )}
            </div>

            {!isDrawer && isCollapsed && (
                <div className="hidden lg:flex justify-center pt-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        aria-label="Déployer le menu"
                        title="Déployer le menu"
                        className="h-9 w-11 flex items-center justify-center rounded-xl text-gray-400 hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* Nav — scrollable area */}
            <div className={cn("flex-1 overflow-y-auto py-3 sidebar-scroll", isCollapsed ? "px-2" : "px-3")}>
                <nav className="space-y-3" aria-label="Navigation principale">
                    {items.map((section, i) => (
                        <div key={i} className="space-y-0.5">
                            {!isCollapsed ? (
                                <h3 className="px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                                    {section.title}
                                </h3>
                            ) : (
                                i > 0 && <div className="my-2 mx-2 border-t border-gray-100" />
                            )}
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
                                            title={isCollapsed ? item.label : undefined}
                                            aria-label={item.label}
                                            aria-current={isActive ? "page" : undefined}
                                            className={cn(
                                                "group relative flex items-center rounded-xl text-[13px] font-medium transition-all duration-150",
                                                isCollapsed
                                                    ? "justify-center px-2 min-h-[44px]"
                                                    : isDrawer
                                                    ? "gap-3 px-3.5 min-h-[44px] py-2"
                                                    : "gap-3 px-3 py-2 xl:py-1.5",
                                                isActive
                                                    ? "bg-primary/10 text-primary font-semibold"
                                                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 active:bg-gray-100"
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    "h-[18px] w-[18px] shrink-0 transition-colors",
                                                    isActive ? "text-primary" : "text-gray-400 group-hover:text-gray-700"
                                                )}
                                            />
                                            {!isCollapsed && <span className="truncate">{item.label}</span>}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>
            </div>

            {/* User card — fixed at bottom, never scrolls */}
            <div className={cn("border-t border-gray-100 shrink-0", isCollapsed ? "p-2" : "px-3 py-2.5")}>
                {isCollapsed ? (
                    <div className="flex flex-col items-center gap-2">
                        <div
                            title={user?.name || "Utilisateur"}
                            className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase"
                        >
                            {user?.name?.charAt(0) || "R"}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            aria-label="Déconnexion"
                            title={loggingOut ? "Déconnexion..." : "Déconnexion"}
                            className="h-10 w-10 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                        >
                            <Logout className="h-4 w-4" />
                        </Button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2.5 bg-gray-50/80 border border-gray-200/50 rounded-xl px-2.5 py-2">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase shrink-0">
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
                            aria-label="Déconnexion"
                            title={loggingOut ? "Déconnexion..." : "Déconnexion"}
                            className="h-9 w-9 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                        >
                            <Logout className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </div>
        </aside>
    );

    return (
        <>
            {/* Tablet Landscape (rail/collapsible) & Desktop persistent sidebar */}
            <div className="hidden lg:block h-dvh shrink-0">{renderNavContent(effectiveCollapsed, false)}</div>

            {/* Mobile & Tablet Portrait slide-over drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Menu de navigation">
                    <div
                        className="fixed inset-0 bg-gray-900/45 backdrop-blur-xs animate-in fade-in duration-150"
                        onClick={onClose}
                    />
                    <div className="relative z-10 h-dvh animate-in slide-in-from-left duration-200">
                        {renderNavContent(false, true)}
                    </div>
                </div>
            )}
        </>
    );
}
