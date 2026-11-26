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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            {/* Backdrop */}
            <div
                onClick={onClose}
                className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
            />

            {/* Content */}
            <div
                className={cn(
                    "relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-gray-200/80 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150",
                    className
                )}
            >
                <div className="flex items-start justify-between px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-gray-100 shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 tracking-tight">{title}</h3>
                        {description && (
                            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
                        )}
                    </div>
                    {showClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
                            aria-label="Fermer"
                        >
                            <CloseCircle className="h-5 w-5" />
                        </button>
                    )}
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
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
                "flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-gray-100 mt-5",
                className
            )}
        >
            {children}
        </div>
    );
}
