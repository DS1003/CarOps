import React from "react";

export interface BrandLogoItem {
    name: string;
    logo: React.ReactNode;
}

export const CAR_BRANDS: BrandLogoItem[] = [
    {
        name: "Toyota",
        logo: (
            <svg viewBox="0 0 64 44" className="h-7 w-10 fill-none stroke-current" strokeWidth="2.6">
                <ellipse cx="32" cy="22" rx="28" ry="18" />
                <ellipse cx="32" cy="22" rx="9" ry="17" />
                <ellipse cx="32" cy="14" rx="19" ry="7" />
            </svg>
        ),
    },
    {
        name: "Mercedes-Benz",
        logo: (
            <svg viewBox="0 0 48 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="24" cy="24" r="20" />
                <path d="M24 4v20M24 24l16.5 10M24 24L7.5 34" />
            </svg>
        ),
    },
    {
        name: "BMW",
        logo: (
            <svg viewBox="0 0 48 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="2.5">
                <circle cx="24" cy="24" r="20" />
                <circle cx="24" cy="24" r="13" />
                <path d="M24 11v26M11 24h26" />
                <path d="M24 11a13 13 0 0 1 13 13H24V11z" className="fill-current opacity-80" />
                <path d="M24 37a13 13 0 0 1-13-13h13v13z" className="fill-current opacity-80" />
            </svg>
        ),
    },
    {
        name: "Renault",
        logo: (
            <svg viewBox="0 0 44 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="2.8" strokeLinejoin="round">
                <polygon points="22,3 39,24 22,45 5,24" />
                <polygon points="22,12 31,24 22,36 13,24" />
            </svg>
        ),
    },
    {
        name: "Peugeot",
        logo: (
            <svg viewBox="0 0 48 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 8h28v16c0 10-14 18-14 18S10 34 10 24V8z" />
                <path d="M18 29l4-10 5 3-2 7" />
                <path d="M22 19l4-4 4 3-3 4" />
                <circle cx="24" cy="17" r="1.5" className="fill-current" />
            </svg>
        ),
    },
    {
        name: "Volkswagen",
        logo: (
            <svg viewBox="0 0 48 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="24" cy="24" r="20" />
                <path d="M12 10l12 22L36 10" />
                <path d="M10 18l10 19h8l10-19" />
            </svg>
        ),
    },
    {
        name: "Hyundai",
        logo: (
            <svg viewBox="0 0 64 36" className="h-6 w-10 fill-none stroke-current" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <ellipse cx="32" cy="18" rx="28" ry="14" />
                <path d="M21 26l6-16M37 26l6-16M23 19h17" />
            </svg>
        ),
    },
    {
        name: "Kia",
        logo: (
            <svg viewBox="0 0 76 28" className="h-5 w-12 fill-none stroke-current" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 22V6l14 10L34 6v16" />
                <path d="M44 6v16" />
                <path d="M52 22l10-16 8 16" />
            </svg>
        ),
    },
    {
        name: "Citroën",
        logo: (
            <svg viewBox="0 0 48 48" className="h-7 w-7 fill-none stroke-current" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 24L24 11l14 13" />
                <path d="M10 36L24 23l14 13" />
            </svg>
        ),
    },
    {
        name: "Audi",
        logo: (
            <svg viewBox="0 0 88 30" className="h-5 w-14 fill-none stroke-current" strokeWidth="2.6">
                <circle cx="17" cy="15" r="11" />
                <circle cx="35" cy="15" r="11" />
                <circle cx="53" cy="15" r="11" />
                <circle cx="71" cy="15" r="11" />
            </svg>
        ),
    },
];
