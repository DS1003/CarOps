"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface DropdownMenuContextType {
    isOpen: boolean;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const DropdownMenuContext = React.createContext<DropdownMenuContextType | undefined>(undefined);

export function DropdownMenu({ children }: { children: React.ReactNode }) {
    const [isOpen, setIsOpen] = React.useState(false);
    const containerRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <DropdownMenuContext.Provider value={{ isOpen, setIsOpen }}>
            <div ref={containerRef} className="relative inline-block text-left">
                {children}
            </div>
        </DropdownMenuContext.Provider>
    );
}

export function DropdownMenuTrigger({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) {
    const context = React.useContext(DropdownMenuContext);
    if (!context) throw new Error("DropdownMenuTrigger must be used within DropdownMenu");

    const handleClick = () => {
        context.setIsOpen((prev) => !prev);
    };

    if (asChild && React.isValidElement(children)) {
        return React.cloneElement(children as React.ReactElement<any>, {
            onClick: handleClick,
            "aria-expanded": context.isOpen,
            className: cn((children.props as any).className, "cursor-pointer"),
        });
    }

    return (
        <button type="button" onClick={handleClick} aria-expanded={context.isOpen} className="cursor-pointer">
            {children}
        </button>
    );
}

export function DropdownMenuContent({
    children,
    align = "center",
    className,
}: {
    children: React.ReactNode;
    align?: "start" | "center" | "end";
    className?: string;
}) {
    const context = React.useContext(DropdownMenuContext);
    if (!context) throw new Error("DropdownMenuContent must be used within DropdownMenu");

    const alignmentClasses = {
        start: "left-0",
        center: "left-1/2 -translate-x-1/2",
        end: "right-0",
    };

    return (
        <AnimatePresence>
            {context.isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className={cn(
                        "absolute z-50 mt-2 min-w-[10rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-200/80 bg-white/95 backdrop-blur-xl p-1 shadow-xl",
                        alignmentClasses[align],
                        className
                    )}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function DropdownMenuItem({
    children,
    className,
    onClick,
}: {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
}) {
    const context = React.useContext(DropdownMenuContext);

    const handleClick = () => {
        if (onClick) onClick();
        context?.setIsOpen(false);
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className={cn(
                "relative flex w-full cursor-pointer select-none items-center rounded-lg px-2.5 min-h-[42px] sm:min-h-[36px] py-2 text-sm text-left outline-none hover:bg-gray-100 active:bg-gray-200/70 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-50 transition-colors",
                className
            )}
        >
            {children}
        </button>
    );
}

export function DropdownMenuSeparator({ className }: { className?: string }) {
    return <div className={cn("-mx-1 my-1 h-px bg-gray-100", className)} />;
}

export function DropdownMenuLabel({ children, className }: { children: React.ReactNode; className?: string }) {
    return <div className={cn("px-2.5 py-1.5 text-sm font-semibold", className)}>{children}</div>;
}
