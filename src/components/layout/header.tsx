"use client";

import {
    Search,
    Bell,
    ChevronDown,
    Logout,
    User,
    Settings as SettingsIcon,
    Menu,
    AlertTriangle,
    ClipboardList,
    Car,
    Users,
    CloseCircle,
    Globe,
} from "reicon-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { fetchSession, logout, AuthUser } from "@/lib/auth-client";
import { globalSearch, getNotifications } from "@/app/actions/dashboard";
import { useRouter } from "next/navigation";

interface HeaderProps {
    appName?: string;
    role?: string;
    onMenuClick?: () => void;
}

interface SearchResults {
    clients: Array<{ id: string; title: string; subtitle: string; href: string }>;
    vehicles: Array<{ id: string; title: string; subtitle: string; href: string }>;
    interventions: Array<{ id: string; title: string; subtitle: string; href: string }>;
}

interface NotificationItem {
    id: string;
    title: string;
    detail: string;
    type: "alert" | "info";
    href: string;
}

export function Header({ role: roleProp, onMenuClick }: HeaderProps) {
    const router = useRouter();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [showDropdown, setShowDropdown] = useState(false);

    // Global search state
    const [searchQuery, setSearchQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<SearchResults>({
        clients: [],
        vehicles: [],
        interventions: [],
    });
    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Notifications & dropdown refs
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const notifRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchSession().then(setUser);
        getNotifications().then((res) => {
            if (res.success && res.data) setNotifications(res.data);
        });
    }, []);

    // Keyboard shortcuts: Ctrl+K / Cmd+K to focus search, Escape to close overlays
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === "Escape") {
                setSearchOpen(false);
                setNotifOpen(false);
                setShowDropdown(false);
                setMobileSearchOpen(false);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (value.trim().length < 2) {
            setResults({ clients: [], vehicles: [], interventions: [] });
            setSearchOpen(false);
            return;
        }

        setSearchOpen(true);
        setSearching(true);
        searchTimeout.current = setTimeout(async () => {
            const res = await globalSearch(value);
            if (res.success && res.data) {
                setResults(res.data);
            }
            setSearching(false);
        }, 250);
    };

    const clearSearch = () => {
        setSearchQuery("");
        setResults({ clients: [], vehicles: [], interventions: [] });
        setSearchOpen(false);
        searchInputRef.current?.focus();
    };

    const hasResults =
        results.clients.length > 0 ||
        results.vehicles.length > 0 ||
        results.interventions.length > 0;

    const displayRole = roleProp || user?.roleLabel || "Chargement...";
    const displayName = user?.name || "Utilisateur";
    const displayEmail = user?.email || "";
    const basePath =
        user?.role === "RECEPTION"
            ? "/reception"
            : user?.role === "SECRETAIRE"
            ? "/secretaire"
            : user?.role === "ATELIER"
            ? "/atelier"
            : "/admin";

    const renderSearchResults = () => (
        <div className="absolute left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/80 py-2 z-50 max-h-80 overflow-y-auto">
            {searching ? (
                <div className="px-4 py-3 text-xs text-gray-400">Recherche en cours...</div>
            ) : !hasResults ? (
                <div className="px-4 py-3 text-xs text-gray-400">
                    Aucun résultat pour &laquo; {searchQuery} &raquo;
                </div>
            ) : (
                <div className="divide-y divide-gray-100">
                    {results.clients.length > 0 && (
                        <div className="py-1">
                            <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Clients
                            </p>
                            {results.clients.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onMouseDown={() => {
                                        setMobileSearchOpen(false);
                                        router.push(c.href);
                                    }}
                                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-gray-50 text-left cursor-pointer"
                                >
                                    <Users className="h-4 w-4 text-blue-500 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 truncate">{c.title}</p>
                                        <p className="text-[11px] text-gray-500 truncate">{c.subtitle}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                    {results.vehicles.length > 0 && (
                        <div className="py-1">
                            <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Véhicules
                            </p>
                            {results.vehicles.map((v) => (
                                <button
                                    key={v.id}
                                    type="button"
                                    onMouseDown={() => {
                                        setMobileSearchOpen(false);
                                        router.push(v.href);
                                    }}
                                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-gray-50 text-left cursor-pointer"
                                >
                                    <Car className="h-4 w-4 text-primary shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 truncate">{v.title}</p>
                                        <p className="text-[11px] text-gray-500 font-mono truncate">{v.subtitle}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                    {results.interventions.length > 0 && (
                        <div className="py-1">
                            <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Interventions
                            </p>
                            {results.interventions.map((i) => (
                                <button
                                    key={i.id}
                                    type="button"
                                    onMouseDown={() => {
                                        setMobileSearchOpen(false);
                                        router.push(i.href);
                                    }}
                                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-gray-50 text-left cursor-pointer"
                                >
                                    <ClipboardList className="h-4 w-4 text-amber-500 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 truncate">{i.title}</p>
                                        <p className="text-[11px] text-gray-500 truncate">{i.subtitle}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <header className="bg-white/90 backdrop-blur-xl border-b border-gray-200/70 sticky top-0 z-40 shrink-0">
            <div className="px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
                <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                    <button
                        type="button"
                        onClick={onMenuClick}
                        aria-label="Ouvrir le menu"
                        className="lg:hidden text-gray-600 h-11 w-11 flex items-center justify-center rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer shrink-0"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="flex items-center gap-2 lg:hidden shrink-0">
                        <span className="text-base font-black tracking-tight text-gray-900">
                            RV <span className="text-primary">69</span>
                        </span>
                    </div>

                    {/* Desktop & Tablet Portrait Global Search with Ctrl+K hint */}
                    <div className="hidden md:block relative w-full max-w-sm lg:max-w-md">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            ref={searchInputRef}
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            onFocus={() => {
                                if (searchQuery.trim().length >= 2) setSearchOpen(true);
                            }}
                            onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
                            placeholder="Rechercher client, plaque, dossier..."
                            className="pl-10 pr-16 h-10 w-full bg-gray-100/75 border-transparent rounded-xl text-sm focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-primary/10 transition-all"
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={clearSearch}
                                aria-label="Effacer la recherche"
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                <CloseCircle className="h-4 w-4" />
                            </button>
                        ) : (
                            <kbd className="pointer-events-none hidden lg:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 bg-white border border-gray-200 rounded-md shadow-2xs">
                                Ctrl K
                            </kbd>
                        )}

                        {searchOpen && renderSearchResults()}
                    </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
                    {/* Mobile search button */}
                    <button
                        type="button"
                        onClick={() => setMobileSearchOpen((p) => !p)}
                        aria-label="Rechercher"
                        className="md:hidden h-11 w-11 flex items-center justify-center rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100/80 active:bg-gray-200 transition-colors cursor-pointer"
                    >
                        <Search className="h-5 w-5" />
                    </button>

                    {/* Quick Vitrine link */}
                    <Link
                        href="/vitrine"
                        target="_blank"
                        title="Voir le site vitrine public"
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 h-10 rounded-xl text-xs font-medium text-gray-600 hover:text-primary hover:bg-primary/5 border border-gray-200/70 transition-colors"
                    >
                        <Globe className="h-3.5 w-3.5" />
                        <span className="hidden xl:inline">Site vitrine</span>
                    </Link>

                    {/* Dynamic Notifications */}
                    <div className="relative" ref={notifRef}>
                        <button
                            type="button"
                            onClick={() => setNotifOpen((prev) => !prev)}
                            aria-label="Notifications"
                            className="h-11 w-11 sm:h-10 sm:w-10 flex items-center justify-center rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100/80 active:bg-gray-200 transition-colors relative cursor-pointer"
                        >
                            <Bell className="h-5 w-5" />
                            {notifications.length > 0 && (
                                <span className="absolute top-2.5 right-2.5 h-2 w-2 bg-primary rounded-full ring-2 ring-white" />
                            )}
                        </button>

                        {notifOpen && (
                            <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-auto sm:mt-2 sm:w-80 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/80 py-2 z-50">
                                <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                                    <span className="text-xs font-bold text-gray-900">Notifications</span>
                                    <span className="text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                                        {notifications.length}
                                    </span>
                                </div>
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-6 text-center text-xs text-gray-400">
                                        Aucune alerte en cours.
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                                        {notifications.map((n) => (
                                            <button
                                                key={n.id}
                                                type="button"
                                                onMouseDown={() => {
                                                    setNotifOpen(false);
                                                    router.push(n.href);
                                                }}
                                                className="w-full px-4 py-2.5 flex items-start gap-2.5 hover:bg-gray-50 text-left transition-colors cursor-pointer"
                                            >
                                                <AlertTriangle
                                                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                                                        n.type === "alert" ? "text-primary" : "text-amber-500"
                                                    }`}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-gray-900">{n.title}</p>
                                                    <p className="text-[11px] text-gray-500 truncate mt-0.5">{n.detail}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* User Menu */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setShowDropdown((prev) => !prev)}
                            className="flex items-center gap-2.5 bg-gray-50 hover:bg-gray-100/80 rounded-xl px-2.5 py-1.5 transition-all cursor-pointer border border-gray-200/60"
                        >
                            <div className="relative">
                                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                                    {displayName.charAt(0)}
                                </div>
                                <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
                            </div>
                            <div className="hidden sm:block text-left">
                                <p className="text-xs font-semibold text-gray-900 leading-none">
                                    {displayName}
                                </p>
                                <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                                    {displayRole}
                                </p>
                            </div>
                            <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                        </button>

                        {showDropdown && (
                            <div className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/80 py-1.5 z-50">
                                <div className="px-3.5 py-2 mb-1 border-b border-gray-100">
                                    <p className="text-[10px] font-semibold uppercase text-gray-400 tracking-wider">
                                        Compte connecté
                                    </p>
                                    <p className="text-xs font-semibold text-gray-900 mt-0.5 truncate">
                                        {displayEmail}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDropdown(false);
                                        router.push(`${basePath}/profile`);
                                    }}
                                    className="flex items-center w-full px-3.5 py-2 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 gap-2.5 transition-colors cursor-pointer"
                                >
                                    <User className="h-4 w-4 text-gray-400" />
                                    Mon Profil
                                </button>
                                <Link
                                    href="/vitrine"
                                    target="_blank"
                                    onClick={() => setShowDropdown(false)}
                                    className="flex items-center w-full px-3.5 py-2 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 gap-2.5 transition-colors sm:hidden"
                                >
                                    <Globe className="h-4 w-4 text-gray-400" />
                                    Site vitrine
                                </Link>
                                {user?.role === "ADMIN" && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDropdown(false);
                                            router.push("/admin/preferences");
                                        }}
                                        className="flex items-center w-full px-3.5 py-2 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 gap-2.5 transition-colors cursor-pointer"
                                    >
                                        <SettingsIcon className="h-4 w-4 text-gray-400" />
                                        Réglages
                                    </button>
                                )}
                                <div className="my-1 border-t border-gray-100" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDropdown(false);
                                        logout();
                                    }}
                                    className="flex items-center w-full px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 gap-2.5 transition-colors cursor-pointer"
                                >
                                    <Logout className="h-4 w-4" />
                                    Déconnexion
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Expandable Mobile Search Bar */}
            {mobileSearchOpen && (
                <div className="md:hidden px-4 pb-3 border-t border-gray-100 pt-2.5 bg-white">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            autoFocus
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Rechercher client, plaque, dossier..."
                            className="pl-10 pr-9 h-10 w-full bg-gray-100/80 border-transparent rounded-xl text-sm focus:bg-white focus:border-gray-200"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                aria-label="Effacer"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                            >
                                <CloseCircle className="h-4 w-4" />
                            </button>
                        )}
                        {searchOpen && renderSearchResults()}
                    </div>
                </div>
            )}
        </header>
    );
}
