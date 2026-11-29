"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Car,
    Settings2,
    Phone,
    Envelope,
    MapPoint,
    Clock,
    CheckCircle,
    Star,
    ChevronRight,
    ChevronLeft,
    Menu,
    CloseCircle,
    Calendar,
    Sliders,
    ClipboardList,
    Box,
    Users,
} from "reicon-react";
import {
    RotatingText,
    BlurText,
    CountUp,
    SpotlightCard,
    MarqueeLoop,
    FadeIn,
} from "@/components/vitrine/animated-bits";
import { CAR_BRANDS } from "@/components/vitrine/brand-logos";

/* ───────────────────── DATA ───────────────────── */
const HERO_SLIDES = [
    {
        id: 1,
        badge: "GARAGE PREMIUM • DAKAR",
        title: "Entretien & Réparation",
        highlight: "Auto & Moto",
        subtitle:
            "Confiez votre véhicule à nos experts. Vidange express, mécanique générale et suivi transparent avec garantie pièces et main-d'œuvre.",
        ctaPrimary: "Prendre rendez-vous",
        ctaSecondary: "Découvrir nos services",
        image: "/vitrine/hero-mechanic.jpg",
        imageAlt: "Technicien automobile RV 69",
        floatingTag: "Intervention rapide 24/48h",
        floatingSub: "Devis gratuit avant travaux",
    },
    {
        id: 2,
        badge: "TECHNOLOGIE & PRÉCISION",
        title: "Diagnostic Électronique",
        highlight: "Haute Précision",
        subtitle:
            "Valise de diagnostic multimarque dernière génération pour identifier instantanément toute panne moteur, ABS, airbag ou injection.",
        ctaPrimary: "Réserver un diagnostic",
        ctaSecondary: "Voir les prestations",
        image: "/vitrine/hero-diagnostic.jpg",
        imageAlt: "Diagnostic électronique moteur RV 69",
        floatingTag: "Multimarques & Hybrides",
        floatingSub: "Lecture complète des calculateurs",
    },
    {
        id: 3,
        badge: "ATELIER ÉQUIPÉ • ZONE INDUSTRIELLE",
        title: "Un Atelier Moderne",
        highlight: "À Votre Service",
        subtitle:
            "Ponts élévateurs hydrauliques, station de climatisation et outillage certifié pour un entretien conforme aux normes constructeurs.",
        ctaPrimary: "Demander un devis",
        ctaSecondary: "Visiter l'atelier",
        image: "/vitrine/garage-workshop.jpg",
        imageAlt: "Atelier moderne RV 69 à Dakar",
        floatingTag: "NINEA & RCCM Certifié",
        floatingSub: "Pièces d'origine garanties",
    },
];

const SERVICES = [
    {
        icon: Settings2,
        title: "Vidange & Révision",
        desc: "Huile moteur synthétique, remplacement des filtres et contrôle complet de 30 points de sécurité.",
        tag: "Express 45 min",
    },
    {
        icon: Car,
        title: "Freinage & Sécurité",
        desc: "Remplacement plaquettes, disques, étriers et purge du circuit hydraulique pour une conduite sereine.",
        tag: "Pièces certifiées",
    },
    {
        icon: Sliders,
        title: "Diagnostic Électronique",
        desc: "Analyse complète des calculateurs, effacement des défauts et recherche de pannes complexes.",
        tag: "Multimarque",
    },
    {
        icon: Clock,
        title: "Climatisation Auto",
        desc: "Recharge de gaz réfrigérant, détection de fuite, nettoyage antibactérien et compresseur.",
        tag: "Froid optimal",
    },
    {
        icon: ClipboardList,
        title: "Mécanique Générale",
        desc: "Distribution, embrayage, suspension, amortisseurs, direction et réfection moteur complète.",
        tag: "Garantie atelier",
    },
    {
        icon: Box,
        title: "Pneumatiques & Géométrie",
        desc: "Montage, équilibrage de précision, parallélisme et contrôle de pression des pneus.",
        tag: "Toutes tailles",
    },
    {
        icon: CheckCircle,
        title: "Électricité & Batterie",
        desc: "Test et remplacement de batterie, alternateur, démarreur, faisceaux et éclairage LED.",
        tag: "Dépannage rapide",
    },
    {
        icon: Calendar,
        title: "Vente, Achat & Suivi",
        desc: "Accompagnement à l'achat/vente, contrôle technique pré-achat et rappels d'entretien automatiques.",
        tag: "Service RV 69",
    },
];

const WHY_US = [
    {
        num: "01.",
        title: "Transparence totale & Devis gratuit",
        desc: "Aucune intervention n'est lancée sans votre accord. Vous recevez un devis clair et détaillé en F CFA avant les travaux.",
    },
    {
        num: "02.",
        title: "Pièces d'origine & Équipements pro",
        desc: "Nous travaillons uniquement avec des pièces certifiées et des outils de diagnostic de dernière génération.",
    },
    {
        num: "03.",
        title: "Suivi digital & Rappels d'entretien",
        desc: "Historique complet de votre véhicule et rappels automatiques par email pour ne jamais manquer une vidange.",
    },
    {
        num: "04.",
        title: "Garantie atelier sur chaque prestation",
        desc: "Toutes nos réparations sont couvertes par notre garantie pièces et main-d'œuvre pour rouler l'esprit tranquille.",
    },
];

const TICKER_SERVICES = [
    "VIDANGE EXPRESS",
    "DIAGNOSTIC ÉLECTRONIQUE",
    "FREINAGE & SÉCURITÉ",
    "CLIMATISATION AUTO",
    "MÉCANIQUE GÉNÉRALE",
    "ÉLECTRICITÉ & BATTERIE",
    "PNEUMATIQUES & GÉOMÉTRIE",
    "VENTE & ACHAT AUTO/MOTO",
];

/* ───────────────────── NAVBAR ───────────────────── */
function Navbar() {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState("accueil");

    const links = [
        { id: "accueil", label: "Accueil", href: "#accueil" },
        { id: "services", label: "Services", href: "#services" },
        { id: "apropos", label: "À propos", href: "#apropos" },
        { id: "pourquoi", label: "Pourquoi nous", href: "#pourquoi" },
        { id: "contact", label: "Contact", href: "#contact" },
    ];

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 20);
            const scrollPos = window.scrollY + 140;
            const sectionIds = ["accueil", "services", "apropos", "pourquoi", "contact"];
            for (let i = sectionIds.length - 1; i >= 0; i--) {
                const el = document.getElementById(sectionIds[i]);
                if (el && el.offsetTop <= scrollPos) {
                    setActiveSection(sectionIds[i]);
                    break;
                }
            }
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <motion.header
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
                    ? "bg-white/85 backdrop-blur-2xl border-b border-gray-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.05)]"
                    : "bg-white/90 backdrop-blur-xl border-b border-gray-100"
                }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 lg:h-[72px] gap-4">
                    {/* Left: Clean Logo Only */}
                    <Link href="/vitrine" className="flex items-center shrink-0">
                        <motion.div
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.96 }}
                            className="h-12 sm:h-14 w-auto flex items-center"
                        >
                            <Image
                                src="/logo.png"
                                alt="RV 69"
                                width={64}
                                height={56}
                                className="h-full w-auto object-contain"
                                priority
                            />
                        </motion.div>
                    </Link>

                    {/* Center: Ergonomic Pill Navigation with Active Indicator */}
                    <nav className="hidden lg:flex items-center bg-gray-100/85 border border-gray-200/70 rounded-full p-1">
                        {links.map((l) => {
                            const isActive = activeSection === l.id;
                            return (
                                <a
                                    key={l.id}
                                    href={l.href}
                                    onClick={() => setActiveSection(l.id)}
                                    className={`relative px-4 py-1.5 text-[13px] font-semibold rounded-full transition-colors duration-200 ${isActive
                                            ? "text-gray-900"
                                            : "text-gray-500 hover:text-gray-900"
                                        }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="vitrine-nav-pill"
                                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                            className="absolute inset-0 bg-white rounded-full shadow-xs border border-gray-200/60"
                                        />
                                    )}
                                    <span className="relative z-10">{l.label}</span>
                                </a>
                            );
                        })}
                    </nav>

                    {/* Right: Structured Action Cluster */}
                    <div className="hidden lg:flex items-center gap-2.5 shrink-0">
                        <a
                            href="tel:+221338000000"
                            title="Appeler RV 69"
                            className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold text-gray-700 hover:text-primary hover:bg-primary/5 transition-colors"
                        >
                            <span className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                <Phone className="h-3 w-3" />
                            </span>
                            <span>+221 33 800 00 00</span>
                        </a>

                        <div className="hidden xl:block h-5 w-px bg-gray-200" />

                        <Link
                            href="/auth/login"
                            className="px-4 py-2 text-xs font-semibold text-gray-700 hover:text-gray-900 bg-white border border-gray-200/90 rounded-full hover:bg-gray-50 hover:border-gray-300 transition-all"
                        >
                            Espace Pro
                        </Link>

                        <motion.a
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            href="#contact"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-full hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                        >
                            <span>Prendre RDV</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                        </motion.a>
                    </div>

                    {/* Mobile Actions */}
                    <div className="flex lg:hidden items-center gap-2">
                        <a
                            href="#contact"
                            className="px-3.5 py-1.5 bg-primary text-white text-xs font-bold rounded-full shadow-sm shadow-primary/20"
                        >
                            RDV
                        </a>
                        <button
                            type="button"
                            onClick={() => setOpen(!open)}
                            aria-label="Menu"
                            className="p-2 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                        >
                            {open ? <CloseCircle className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22 }}
                        className="lg:hidden overflow-hidden bg-white/95 backdrop-blur-2xl border-t border-gray-100 px-4 pb-6 pt-3 shadow-xl"
                    >
                        <div className="space-y-1">
                            {links.map((l) => {
                                const isActive = activeSection === l.id;
                                return (
                                    <a
                                        key={l.id}
                                        href={l.href}
                                        onClick={() => {
                                            setActiveSection(l.id);
                                            setOpen(false);
                                        }}
                                        className={`flex items-center justify-between px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors ${isActive
                                                ? "bg-primary/10 text-primary"
                                                : "text-gray-700 hover:text-primary hover:bg-gray-50"
                                            }`}
                                    >
                                        <span>{l.label}</span>
                                        <ChevronRight className="h-4 w-4 opacity-50" />
                                    </a>
                                );
                            })}
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-2.5">
                            <a
                                href="tel:+221338000000"
                                className="px-4 py-2.5 text-xs font-bold text-center text-gray-700 bg-gray-100 rounded-xl flex items-center justify-center gap-1.5"
                            >
                                <Phone className="h-3.5 w-3.5 text-primary" />
                                Appeler
                            </a>
                            <Link
                                href="/auth/login"
                                onClick={() => setOpen(false)}
                                className="px-4 py-2.5 text-xs font-semibold text-center text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50"
                            >
                                Espace Pro
                            </Link>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.header>
    );
}

/* ───────────────────── HERO SLIDER (FULL-WIDTH) + OVERLAPPING STATS ───────────────────── */
function HeroSlider() {
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);

    const nextSlide = useCallback(() => {
        setCurrent((prev) => (prev + 1) % HERO_SLIDES.length);
    }, []);

    const prevSlide = useCallback(() => {
        setCurrent((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
    }, []);

    useEffect(() => {
        if (paused) return;
        const timer = setInterval(nextSlide, 6000);
        return () => clearInterval(timer);
    }, [paused, nextSlide]);

    const slide = HERO_SLIDES[current];

    return (
        <section id="accueil" className="relative w-full pt-16 lg:pt-[72px] bg-primary">
            {/* Full-bleed w-full Hero Slider */}
            <div
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                className="relative w-full overflow-hidden bg-zinc-950 min-h-[540px] sm:min-h-[620px] lg:min-h-[690px] flex flex-col justify-between"
            >
                {/* Animated Full-Bleed Background Images */}
                <AnimatePresence mode="sync">
                    <motion.div
                        key={slide.id}
                        initial={{ opacity: 0, scale: 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 z-0"
                    >
                        <Image
                            src={slide.image}
                            alt={slide.imageAlt}
                            fill
                            priority
                            className="object-cover object-center sm:object-right"
                        />
                        {/* Crisp left-to-right readability gradient, keeping right visual bright & clear */}
                        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/95 via-zinc-950/70 to-zinc-950/15" />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-transparent to-zinc-950/20" />
                    </motion.div>
                </AnimatePresence>

                {/* Subtle red atmospheric glow */}
                <div className="absolute -top-24 -left-24 w-[480px] h-[480px] bg-primary/20 rounded-full blur-[130px] pointer-events-none" />

                {/* Main Content Container */}
                <div className="relative z-10 flex-1 flex items-center w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
                    <div className="grid lg:grid-cols-12 gap-8 items-center w-full">
                        <div className="lg:col-span-7">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={slide.id}
                                    initial={{ opacity: 0, y: 18 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -14 }}
                                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                    className="space-y-5 sm:space-y-6"
                                >
                                    <div className="inline-flex items-center gap-2.5 px-3.5 sm:px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
                                        <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                                        <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-white/95">
                                            {slide.badge}
                                        </span>
                                    </div>

                                    <h1 className="text-[clamp(1.85rem,6vw,3.9rem)] font-black text-white leading-[1.06] tracking-tight">
                                        {slide.title}
                                        <span className="block text-primary mt-1">{slide.highlight}</span>
                                    </h1>

                                    <p className="text-sm sm:text-base lg:text-lg text-gray-200 max-w-xl leading-relaxed">
                                        {slide.subtitle}
                                    </p>

                                    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1 sm:pt-2">
                                        <motion.a
                                            whileHover={{ scale: 1.03 }}
                                            whileTap={{ scale: 0.97 }}
                                            href="#contact"
                                            className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 min-h-[48px] py-3.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/30"
                                        >
                                            {slide.ctaPrimary}
                                            <ChevronRight className="h-4 w-4" />
                                        </motion.a>
                                        <motion.a
                                            whileHover={{ scale: 1.03 }}
                                            whileTap={{ scale: 0.97 }}
                                            href="#services"
                                            className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 min-h-[48px] py-3.5 bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold rounded-xl hover:bg-white/20 transition-all"
                                        >
                                            {slide.ctaSecondary}
                                        </motion.a>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* Floating Glassmorphic Info Card (Desktop) */}
                        <div className="hidden lg:flex lg:col-span-5 justify-end items-end self-end">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={slide.id}
                                    initial={{ opacity: 0, x: 20, scale: 0.96 }}
                                    animate={{ opacity: 1, x: 0, scale: 1 }}
                                    exit={{ opacity: 0, x: -12, scale: 0.96 }}
                                    transition={{ duration: 0.45, delay: 0.08 }}
                                    className="bg-zinc-950/45 backdrop-blur-xl border border-white/20 rounded-2xl p-5 max-w-xs text-white shadow-2xl"
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/30">
                                            <CheckCircle className="h-5 w-5 text-white" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold leading-tight">{slide.floatingTag}</p>
                                            <p className="text-xs text-gray-300 mt-0.5">{slide.floatingSub}</p>
                                        </div>
                                    </div>
                                    <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-gray-200">
                                        <span>Dakar • Zone Industrielle</span>
                                        <span className="font-bold text-primary">Ouvert 6j/7</span>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Bottom Slider Navigation Pills + Arrows */}
                <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20 flex items-center justify-between gap-4">
                    {/* Interactive Slide Tabs with animated progress */}
                    <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide">
                        {HERO_SLIDES.map((s, idx) => {
                            const active = idx === current;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setCurrent(idx)}
                                    className={`relative overflow-hidden text-left px-3.5 py-2 rounded-xl backdrop-blur-md border transition-all cursor-pointer shrink-0 ${active
                                            ? "bg-white/15 border-white/30 text-white"
                                            : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10"
                                        }`}
                                >
                                    <div className="flex items-center gap-2 text-xs font-semibold">
                                        <span className={active ? "text-primary font-black" : "text-white/50"}>
                                            0{idx + 1}
                                        </span>
                                        <span className="hidden sm:inline max-w-[140px] truncate">{s.title}</span>
                                    </div>
                                    {active && (
                                        <motion.div
                                            key={`progress-${current}-${paused}`}
                                            initial={{ scaleX: 0 }}
                                            animate={{ scaleX: paused ? 0 : 1 }}
                                            transition={{ duration: 6, ease: "linear" }}
                                            style={{ transformOrigin: "left" }}
                                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Prev / Next Arrows */}
                    <div className="flex items-center gap-2 shrink-0">
                        <motion.button
                            whileTap={{ scale: 0.92 }}
                            type="button"
                            onClick={prevSlide}
                            aria-label="Slide précédent"
                            className="h-11 w-11 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-primary hover:border-primary transition-all cursor-pointer"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.92 }}
                            type="button"
                            onClick={nextSlide}
                            aria-label="Slide suivant"
                            className="h-11 w-11 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-primary hover:border-primary transition-all cursor-pointer"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </motion.button>
                    </div>
                </div>
            </div>

            {/* Overlapping White/Glassmorphic Stats Bar */}
            <div className="relative z-20 -mt-9 sm:-mt-10 pb-8 px-4 sm:px-6 lg:px-8">
                <FadeIn delay={0.15} className="max-w-6xl mx-auto">
                    <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-100 px-4 sm:px-6 py-5 sm:py-6">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-4 divide-y-0 md:divide-x divide-gray-200/80">
                            {[
                                { to: 15, suffix: "+", label: "Ans d'expérience" },
                                { to: 5000, suffix: "+", label: "Véhicules entretenus" },
                                { to: 98, suffix: "%", label: "Clients satisfaits" },
                                { to: 8, suffix: "", label: "Pôles d'expertise" },
                            ].map((stat, idx) => (
                                <div key={idx} className="flex items-center justify-center gap-2.5 sm:gap-3 md:px-3 lg:px-4">
                                    <CountUp
                                        to={stat.to}
                                        suffix={stat.suffix}
                                        className="text-xl sm:text-2xl lg:text-3xl font-black text-primary tracking-tight"
                                    />
                                    <span className="text-[11px] sm:text-xs lg:text-sm font-medium text-gray-600 leading-tight max-w-[105px]">
                                        {stat.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </FadeIn>
            </div>

            {/* Infinite Service Marquee Loop (w-full) */}
            <div className="w-full bg-zinc-950 py-3.5 border-y border-white/10">
                <MarqueeLoop
                    items={TICKER_SERVICES}
                    speed={28}
                    itemClassName="text-xs font-bold uppercase tracking-widest text-white/85"
                />
            </div>
        </section>
    );
}

/* ───────────────────── SERVICES SHOWCASE (RED BAND + SPOTLIGHT GRID) ───────────────────── */
function ServicesSection({ onSelectService }: { onSelectService: (serviceTitle: string) => void }) {
    return (
        <section id="services" className="relative bg-white pb-20">
            <div className="bg-primary pt-12 pb-36 sm:pb-44 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto">
                    <div className="max-w-2xl">
                        <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-white/80 mb-2">
                            NOS PRESTATIONS
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                            <BlurText text="Des services complets pour votre véhicule" />
                        </h2>
                        <div className="h-1 w-14 bg-white/40 rounded-full mt-4" />
                        <p className="text-sm sm:text-base text-white/85 mt-4 leading-relaxed">
                            De l&apos;entretien courant à la réparation complexe, notre atelier prend en charge voitures
                            particulières, 4x4, utilitaires et motos avec la même exigence de qualité.
                        </p>
                    </div>
                </div>
            </div>

            {/* Overlapping 4-Column Spotlight Service Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-28 sm:-mt-32 relative z-10">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {SERVICES.map((service, i) => {
                        const Icon = service.icon;
                        return (
                            <FadeIn key={i} delay={i * 0.05}>
                                <SpotlightCard className="group h-full bg-white/95 backdrop-blur-md rounded-2xl p-6 border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-xl transition-shadow duration-300 flex flex-col justify-between">
                                    <div className="relative z-10">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                                                <Icon className="h-5 w-5" />
                                            </div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                                {service.tag}
                                            </span>
                                        </div>
                                        <h3 className="text-base font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors">
                                            {service.title}
                                        </h3>
                                        <p className="text-xs sm:text-[13px] text-gray-500 leading-relaxed">
                                            {service.desc}
                                        </p>
                                    </div>

                                    <a
                                        href="#contact"
                                        onClick={() => onSelectService(service.title)}
                                        className="relative z-10 mt-5 pt-3 border-t border-gray-100 inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 group-hover:text-primary transition-colors"
                                    >
                                        Réserver ce service
                                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                    </a>
                                </SpotlightCard>
                            </FadeIn>
                        );
                    })}
                </div>
            </div>

            {/* Dark Charcoal Horizontal CTA Banner with RotatingText */}
            <FadeIn className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
                <div className="relative overflow-hidden rounded-2xl bg-zinc-900 px-6 sm:px-10 py-8 sm:py-10 shadow-xl border border-white/10">
                    <div className="absolute right-0 top-0 w-72 h-72 bg-primary/20 rounded-full blur-[90px] pointer-events-none" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                                DEVIS & RENDEZ-VOUS EN LIGNE
                            </span>
                            <h3 className="text-xl sm:text-2xl font-black text-white mt-1 flex flex-wrap items-center gap-x-2">
                                <span>Besoin d&apos;une</span>
                                <RotatingText
                                    texts={[
                                        "vidange express ?",
                                        "révision complète ?",
                                        "recharge clim ?",
                                        "valise diagnostic ?",
                                    ]}
                                    className="text-primary"
                                />
                            </h3>
                            <p className="text-sm text-gray-400 mt-1.5">
                                Estimation transparente en F CFA • Prise en charge rapide à Dakar.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <motion.a
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                href="#contact"
                                className="inline-flex items-center gap-2 px-6 py-3.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/25"
                            >
                                Demander un devis
                                <ChevronRight className="h-4 w-4" />
                            </motion.a>
                            <motion.a
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                href="tel:+221338000000"
                                className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/10 backdrop-blur-md border border-white/15 text-white text-sm font-semibold rounded-xl hover:bg-white/20 transition-all"
                            >
                                <Phone className="h-4 w-4" />
                                Appeler
                            </motion.a>
                        </div>
                    </div>
                </div>
            </FadeIn>
        </section>
    );
}

/* ───────────────────── ABOUT & WHY US (2-COLUMN SPLIT) ───────────────────── */
function AboutAndWhySection() {
    return (
        <section id="apropos" className="bg-gray-50/70 py-20 border-t border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                    <FadeIn direction="right" className="lg:col-span-6 space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-gray-900 tracking-tight">
                                <BlurText text="À propos de RV 69" />
                            </h2>
                            <div className="h-1 w-12 bg-primary rounded-full mt-3" />
                        </div>

                        <p className="text-sm font-bold text-primary uppercase tracking-wide">
                            Votre partenaire mécanique de confiance à Dakar
                        </p>

                        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                            Installé en Zone Industrielle à Dakar, <strong>RV 69</strong> réunit une équipe de
                            mécaniciens, électriciens auto et diagnostiqueurs passionnés. Nous accompagnons les
                            particuliers et les flottes d&apos;entreprises avec des standards élevés de qualité et de
                            ponctualité.
                        </p>

                        <div className="relative overflow-hidden rounded-2xl shadow-lg border border-gray-200/80 aspect-[16/10] group">
                            <Image
                                src="/vitrine/garage-workshop.jpg"
                                alt="Atelier RV 69 Dakar"
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-700"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/70 via-transparent to-transparent" />
                            <div className="absolute bottom-4 left-4 right-4 bg-white/15 backdrop-blur-md border border-white/25 rounded-xl p-3.5 text-white flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold">Atelier certifié & outillage pro</p>
                                    <p className="text-[11px] text-white/80">Zone Industrielle — Rue de l&apos;Automobile</p>
                                </div>
                                <span className="px-2.5 py-1 rounded-lg bg-primary text-[11px] font-bold">
                                    Dakar
                                </span>
                            </div>
                        </div>

                        <motion.a
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            href="#contact"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                        >
                            Prendre rendez-vous
                            <ChevronRight className="h-4 w-4" />
                        </motion.a>
                    </FadeIn>

                    <FadeIn direction="left" delay={0.1} className="lg:col-span-6 lg:pt-4">
                        <div id="pourquoi" className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_4px_25px_rgb(0,0,0,0.04)] border border-gray-100">
                            <h3 className="text-xl font-black text-gray-900 mb-6">Pourquoi nous choisir ?</h3>
                            <div className="space-y-6">
                                {WHY_US.map((item, idx) => (
                                    <motion.div
                                        key={item.num}
                                        initial={{ opacity: 0, x: 14 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.4, delay: idx * 0.08 }}
                                        className="flex items-start gap-4 group"
                                    >
                                        <span className="text-2xl font-black text-primary/80 group-hover:text-primary transition-colors shrink-0 leading-none pt-0.5">
                                            {item.num}
                                        </span>
                                        <div className="pb-5 border-b border-gray-100 last:border-b-0 last:pb-0 flex-1">
                                            <h4 className="text-sm sm:text-base font-bold text-gray-900 mb-1">
                                                {item.title}
                                            </h4>
                                            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </FadeIn>
                </div>
            </div>
        </section>
    );
}

/* ───────────────────── DARK SECTION: BRANDS LOOP & TESTIMONIALS ───────────────────── */
function DarkShowcaseSection() {
    const reviews = [
        {
            city: "Plateau • Dakar",
            service: "Révision & Freinage",
            name: "Amadou Diallo",
            car: "Toyota Corolla",
            date: "Il y a 2 semaines",
            text: "Service impeccable ! Mon véhicule a été pris en charge rapidement avec un devis respecté au franc près.",
        },
        {
            city: "Almadies • Dakar",
            service: "Diagnostic Électronique",
            name: "Fatou Ndiaye",
            car: "Peugeot 3008",
            date: "Il y a 1 mois",
            text: "Le diagnostic électronique a trouvé la panne en 20 minutes. Équipe sérieuse et atelier très propre.",
        },
        {
            city: "Mermoz • Dakar",
            service: "Vidange & Entretien",
            name: "Ibrahima Sow",
            car: "Mercedes C220",
            date: "Il y a 3 jours",
            text: "Garage de confiance. J'apprécie particulièrement les rappels par email pour mes prochaines vidanges.",
        },
    ];

    const brandLogoNodes = CAR_BRANDS.map((brand) => (
        <div
            key={brand.name}
            className="group flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 hover:border-primary/40 transition-all duration-300"
        >
            <span className="text-white/90 group-hover:text-primary transition-colors">
                {brand.logo}
            </span>
            <span className="text-xs sm:text-sm font-bold tracking-wide">{brand.name}</span>
        </div>
    ));

    return (
        <section className="bg-zinc-900 py-20 lg:py-24 text-white relative overflow-hidden">
            <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[700px] h-72 bg-primary/15 rounded-full blur-[130px] pointer-events-none" />
            <div className="absolute right-0 bottom-0 w-96 h-96 bg-primary/10 rounded-full blur-[130px] pointer-events-none" />

            {/* Full-Width Brand Logo Loop (w-full edge-to-edge) */}
            <div className="w-full pb-14 mb-16 border-b border-white/10 relative z-10">
                <p className="text-center text-xs font-semibold uppercase tracking-widest text-gray-400 mb-6 px-4">
                    Toutes marques entretenues dans notre atelier
                </p>
                <MarqueeLoop
                    customItems={brandLogoNodes}
                    speed={28}
                    reverse
                    showSeparator={false}
                    className="w-full"
                />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Header + Glassmorphic Rating Summary */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                    <div>
                        <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-primary bg-primary/15 border border-primary/25 px-3 py-1 rounded-full">
                            AVIS CLIENTS VÉRIFIÉS
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-black text-white mt-3 tracking-tight">
                            <BlurText text="Ils font confiance à RV 69" />
                        </h2>
                        <p className="text-sm text-gray-400 mt-2 max-w-lg">
                            La satisfaction de nos automobilistes à Dakar est notre meilleure vitrine.
                        </p>
                    </div>

                    {/* Glassmorphic Rating Pill */}
                    <div className="inline-flex items-center gap-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-3.5 self-start md:self-auto">
                        <div>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-white">4.9</span>
                                <span className="text-xs text-gray-400">/ 5</span>
                            </div>
                            <div className="flex gap-0.5 mt-0.5">
                                {Array.from({ length: 5 }).map((_, j) => (
                                    <svg key={j} viewBox="0 0 20 20" className="h-3.5 w-3.5 text-amber-400 fill-current">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                ))}
                            </div>
                        </div>
                        <div className="h-8 w-px bg-white/10" />
                        <div className="text-xs">
                            <p className="font-bold text-white">+5 000 clients</p>
                            <p className="text-gray-400">accompagnés à Dakar</p>
                        </div>
                    </div>
                </div>

                {/* 3 Testimonial Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                    {reviews.map((r, i) => (
                        <FadeIn
                            key={i}
                            delay={i * 0.08}
                            className={i === 2 ? "md:col-span-2 lg:col-span-1" : ""}
                        >
                            <SpotlightCard
                                spotlightColor="rgba(227, 27, 35, 0.24)"
                                className="h-full bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-white/20 rounded-3xl p-7 flex flex-col justify-between transition-colors"
                            >
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between gap-2 mb-5">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary bg-primary/15 px-2.5 py-1 rounded-lg">
                                            {r.service}
                                        </span>
                                        <div className="flex gap-0.5">
                                            {Array.from({ length: 5 }).map((_, j) => (
                                                <svg key={j} viewBox="0 0 20 20" className="h-4 w-4 text-amber-400 fill-current">
                                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                </svg>
                                            ))}
                                        </div>
                                    </div>

                                    <p className="text-sm sm:text-[15px] text-gray-200 leading-relaxed mb-6">
                                        &ldquo;{r.text}&rdquo;
                                    </p>
                                </div>

                                <div className="relative z-10 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-red-700 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md shadow-primary/20">
                                            {r.name.charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-white truncate">{r.name}</p>
                                            <p className="text-xs text-gray-400 truncate">
                                                {r.car} • {r.city}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[11px] text-gray-500 shrink-0">{r.date}</span>
                                </div>
                            </SpotlightCard>
                        </FadeIn>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───────────────────── CONTACT ───────────────────── */
function ContactSection({
    selectedService,
    onServiceChange,
}: {
    selectedService: string;
    onServiceChange: (val: string) => void;
}) {
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 4500);
    };

    const contactCards = [
        {
            icon: MapPoint,
            label: "Adresse du garage",
            value: "Zone Industrielle — Rue de l'Automobile, Dakar",
            href: undefined,
        },
        {
            icon: Phone,
            label: "Téléphone direct",
            value: "+221 33 800 00 00",
            href: "tel:+221338000000",
        },
        {
            icon: Envelope,
            label: "Email professionnel",
            value: "contact@rv69garage.sn",
            href: "mailto:contact@rv69garage.sn",
        },
        {
            icon: Clock,
            label: "Horaires d'ouverture",
            value: "Lun – Ven : 08h – 18h • Sam : 08h – 13h",
            badge: "Ouvert",
            href: undefined,
        },
    ];

    return (
        <section id="contact" className="relative bg-gray-50/70 py-20 lg:py-24 overflow-hidden border-t border-gray-100">
            {/* Subtle background glow */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                    {/* Left Info Column */}
                    <FadeIn direction="right" className="lg:col-span-5 space-y-6">
                        <div>
                            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full">
                                CONTACT & RENDEZ-VOUS
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mt-3 tracking-tight">
                                <BlurText text="Parlons de votre véhicule" />
                            </h2>
                            <p className="text-sm sm:text-base text-gray-500 mt-3 leading-relaxed">
                                Passez directement à l&apos;atelier ou planifiez votre passage en ligne. Devis
                                transparent en F CFA et réponse rapide garantie.
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
                            {contactCards.map((c, idx) => {
                                const Icon = c.icon;
                                const content = (
                                    <div className="group flex items-center gap-4 bg-white rounded-2xl p-4 border border-gray-200/70 shadow-2xs hover:border-primary/30 hover:shadow-md transition-all duration-200">
                                        <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                                    {c.label}
                                                </p>
                                                {c.badge && (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                        {c.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm font-semibold text-gray-900 truncate mt-0.5">
                                                {c.value}
                                            </p>
                                        </div>
                                    </div>
                                );

                                return c.href ? (
                                    <a key={idx} href={c.href} className="block">
                                        {content}
                                    </a>
                                ) : (
                                    <div key={idx}>{content}</div>
                                );
                            })}
                        </div>
                    </FadeIn>

                    {/* Right Glassmorphic RDV Form Card */}
                    <FadeIn direction="left" delay={0.1} className="lg:col-span-7">
                        <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 lg:p-10 border border-gray-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] overflow-hidden">
                            {/* Top red accent bar */}
                            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary via-red-500 to-zinc-900" />

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                                <div>
                                    <h3 className="text-xl font-black text-gray-900">Demande de devis / RDV</h3>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Remplissez ce formulaire, notre réception vous confirme le créneau.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-[11px] font-semibold text-gray-700 shrink-0 self-start">
                                    <Clock className="h-3.5 w-3.5 text-primary" />
                                    Réponse rapide
                                </span>
                            </div>

                            {submitted ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-2.5 my-4"
                                >
                                    <CheckCircle className="h-12 w-12 text-emerald-600 mx-auto" />
                                    <p className="text-base font-bold text-emerald-900">
                                        Demande envoyée avec succès !
                                    </p>
                                    <p className="text-xs sm:text-sm text-emerald-700 max-w-md mx-auto">
                                        Notre équipe de réception vous recontactera très rapidement pour confirmer votre rendez-vous.
                                    </p>
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                                Nom complet *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="Ex : Moussa Diop"
                                                className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                                Téléphone *
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                placeholder="+221 77 123 45 67"
                                                className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                                Service souhaité
                                            </label>
                                            <select
                                                value={selectedService}
                                                onChange={(e) => onServiceChange(e.target.value)}
                                                className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                            >
                                                <option value="">Sélectionner un service...</option>
                                                {SERVICES.map((s) => (
                                                    <option key={s.title} value={s.title}>
                                                        {s.title}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                                Véhicule / Date souhaitée
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Ex : Toyota Hilux • Demain matin"
                                                className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                            Email (optionnel)
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="nom@exemple.sn"
                                            className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                            Détails de votre besoin
                                        </label>
                                        <textarea
                                            rows={3}
                                            placeholder="Décrivez les symptômes, le kilométrage ou l'entretien souhaité..."
                                            className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all resize-none"
                                        />
                                    </div>

                                    <motion.button
                                        whileHover={{ scale: 1.01 }}
                                        whileTap={{ scale: 0.98 }}
                                        type="submit"
                                        className="w-full py-4 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <span>Envoyer ma demande de RDV</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </motion.button>
                                </form>
                            )}
                        </div>
                    </FadeIn>
                </div>
            </div>
        </section>
    );
}

/* ───────────────────── FOOTER ───────────────────── */
function Footer() {
    return (
        <footer className="bg-zinc-950 text-gray-400 border-t border-white/10 relative overflow-hidden">
            <div className="absolute right-0 bottom-0 w-96 h-96 bg-primary/10 rounded-full blur-[130px] pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 relative z-10">
                {/* Top Bold CTA Strip */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-12 mb-12 border-b border-white/10">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                            GARAGE RV 69 • DAKAR
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                            Prêt à prendre soin de votre véhicule ?
                        </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <a
                            href="tel:+221338000000"
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition-colors"
                        >
                            <Phone className="h-4 w-4 text-primary" />
                            +221 33 800 00 00
                        </a>
                        <a
                            href="#contact"
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-colors shadow-lg shadow-primary/20"
                        >
                            Prendre RDV
                            <ChevronRight className="h-4 w-4" />
                        </a>
                    </div>
                </div>

                {/* 4-Column Footer Grid */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-12 border-b border-white/10">
                    <div className="space-y-4">
                                <div className="flex items-center gap-3.5">
                                    <div className="h-14 w-14 rounded-2xl bg-white flex items-center justify-center p-1.5 shadow-sm shrink-0">
                                        <Image
                                            src="/logo.png"
                                            alt="RV 69"
                                            width={48}
                                            height={48}
                                            className="h-full w-full object-contain"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-lg font-black text-white">
                                            RV <span className="text-primary">69</span>
                                        </span>
                                        <p className="text-[11px] text-gray-500">Vente • Achat • Entretien Auto & Moto</p>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-400 leading-relaxed">
                                    Votre atelier mécanique et diagnostic multimarque de référence à Dakar. Service certifié,
                                    transparent et garanti.
                                </p>
                            </div>

                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Prestations</h4>
                                <ul className="space-y-2.5 text-xs">
                                    {SERVICES.slice(0, 5).map((s) => (
                                        <li key={s.title}>
                                            <a href="#services" className="hover:text-white transition-colors">
                                                {s.title}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Navigation</h4>
                                <ul className="space-y-2.5 text-xs">
                                    <li><a href="#accueil" className="hover:text-white transition-colors">Accueil</a></li>
                                    <li><a href="#services" className="hover:text-white transition-colors">Services</a></li>
                                    <li><a href="#apropos" className="hover:text-white transition-colors">À propos</a></li>
                                    <li><a href="#pourquoi" className="hover:text-white transition-colors">Pourquoi nous</a></li>
                                    <li><a href="#contact" className="hover:text-white transition-colors">Contact & RDV</a></li>
                                    <li>
                                        <Link href="/auth/login" className="text-primary hover:underline font-semibold">
                                            Espace Pro
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Atelier & Horaires</h4>
                                <div className="space-y-2.5 text-xs text-gray-400">
                                    <p>Zone Industrielle — Rue de l&apos;Automobile, Dakar</p>
                                    <p className="text-white font-semibold">+221 33 800 00 00</p>
                                    <p>contact@rv69garage.sn</p>
                                    <div className="pt-2 text-[11px] text-gray-500 space-y-1">
                                        <p>Lun – Ven : 08h00 – 18h00</p>
                                        <p>Sam : 08h00 – 13h00</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Legal Bar (padded right so FloatingDock never overlaps it) */}
                        <div className="pt-6 pb-14 sm:pb-4 md:pr-52 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
                            <p>
                                © {new Date().getFullYear()} RV 69 Dakar — NINEA : 123 456 789 00010 • RCCM : SN.DKR.2020.B.12345
                            </p>
                            <p>
                                Propulsé par <span className="text-white font-semibold">CarOps</span>
                            </p>
                        </div>
                    </div>
                </footer>
                );
}

                /* ───────────────────── FLOATING QUICK ACTION DOCK ───────────────────── */
                function FloatingDock() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > 360);
                window.addEventListener("scroll", onScroll, {passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

                return (
                <AnimatePresence>
                    {visible && (
                        <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.92 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 20, scale: 0.92 }}
                            transition={{ duration: 0.25 }}
                            className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 flex items-center gap-1.5 sm:gap-2 bg-zinc-900/90 backdrop-blur-xl border border-white/15 p-1.5 rounded-2xl shadow-2xl"
                        >
                            <a
                                href="tel:+221338000000"
                                title="Appeler le garage"
                                className="h-11 sm:h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                            >
                                <Phone className="h-4 w-4 text-primary" />
                                <span className="hidden sm:inline">Appeler</span>
                            </a>
                            <a
                                href="#contact"
                                className="h-11 sm:h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-primary/25"
                            >
                                <Calendar className="h-4 w-4" />
                                <span>RDV</span>
                            </a>
                            <button
                                type="button"
                                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                                aria-label="Haut de page"
                                title="Haut de page"
                                className="h-11 w-11 sm:h-10 sm:w-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <ChevronRight className="h-4 w-4 -rotate-90" />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
                );
}

                /* ───────────────────── PAGE ───────────────────── */
                export default function VitrinePage() {
    const [selectedService, setSelectedService] = useState("");

                return (
                <div className="min-h-screen bg-white selection:bg-primary/20 selection:text-primary">
                    <Navbar />
                    <HeroSlider />
                    <ServicesSection onSelectService={setSelectedService} />
                    <AboutAndWhySection />
                    <DarkShowcaseSection />
                    <ContactSection
                        selectedService={selectedService}
                        onServiceChange={setSelectedService}
                    />
                    <Footer />
                    <FloatingDock />
                </div>
                );
}
