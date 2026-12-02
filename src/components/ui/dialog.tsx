"use client";

import * as React from "react";
import { CloseCircle } from "reicon-react";
import { cn } from "@/lib/utils";

interface DialogProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    className?: string;
    showClose?: boolean;
}

export function Dialog({
    isOpen,
    onClose,
    title,
    description,
    children,
    className,
    showClose = true,
}: DialogProps) {
    React.useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };

        if (isOpen) {
            document.body.style.overflow = "hidden";
            window.addEventListener("keydown", handleEscape);
        }

        return () => {
            document.body.style.overflow = "unset";
            window.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const hasCustomWidth = /\bmax-w-/.test(className || "");

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 md:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            {/* Backdrop */}
            <div
                onClick={onClose}
                className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
            />

            {/* Content: bottom-sheet style on small phones, centered modal on tablet/desktop */}
            <div
                className={cn(
                    "relative w-full bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-gray-200/80 max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-150",
                    !hasCustomWidth && "sm:max-w-lg",
                    className
                )}
            >
                <div className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-6 pb-3.5 sm:pb-4 border-b border-gray-100 shrink-0">
                    <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight truncate">
                            {title}
                        </h3>
                        {description && (
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{description}</p>
                        )}
                    </div>
                    {showClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 w-10 sm:h-9 sm:w-9 -mr-1.5 -mt-1 flex items-center justify-center text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors shrink-0 cursor-pointer"
                            aria-label="Fermer"
                        >
                            <CloseCircle className="h-5 w-5" />
                        </button>
                    )}
                </div>

                <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5">
                    {children}
                </div>
            </div>
        </div>
    );
}

export function DialogFooter({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div
            className={cn(
                "flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-gray-100 mt-5 [&>button]:min-h-[44px] sm:[&>button]:min-h-[40px]",
                className
            )}
        >
            {children}
        </div>
    );
}
