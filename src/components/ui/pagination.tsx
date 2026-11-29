"use client";

import { ArrowLeft, ArrowRight } from "reicon-react";
import { Button } from "@/components/ui/button";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    className?: string;
}

export function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    className = "",
}: PaginationProps) {
    if (totalPages <= 1) return null;

    const getVisiblePages = (): Array<number | "ellipsis"> => {
        if (totalPages <= 5) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages: Array<number | "ellipsis"> = [1];
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        if (start > 2) pages.push("ellipsis");
        for (let i = start; i <= end; i++) pages.push(i);
        if (end < totalPages - 1) pages.push("ellipsis");
        pages.push(totalPages);
        return pages;
    };

    const visiblePages = getVisiblePages();

    return (
        <div
            className={`flex items-center justify-between gap-2 ${className}`}
        >
            <Button
                type="button"
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
                variant="outline"
                size="sm"
                className="h-10 sm:h-9 px-3 rounded-xl gap-1 text-xs font-semibold cursor-pointer"
            >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Précédent</span>
            </Button>

            {/* Mobile compact indicator */}
            <span className="sm:hidden text-xs font-semibold text-gray-600 tabular-nums">
                Page {currentPage} / {totalPages}
            </span>

            {/* Tablet & Desktop truncated page pills */}
            <div className="hidden sm:flex items-center gap-1">
                {visiblePages.map((page, idx) =>
                    page === "ellipsis" ? (
                        <span key={`e-${idx}`} className="px-1.5 text-xs text-gray-400">
                            ...
                        </span>
                    ) : (
                        <button
                            key={page}
                            type="button"
                            onClick={() => onPageChange(page)}
                            className={`h-9 min-w-[36px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                currentPage === page
                                    ? "bg-gray-900 text-white"
                                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                            }`}
                        >
                            {page}
                        </button>
                    )
                )}
            </div>

            <Button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                variant="outline"
                size="sm"
                className="h-10 sm:h-9 px-3 rounded-xl gap-1 text-xs font-semibold cursor-pointer"
            >
                <span className="hidden xs:inline sm:inline">Suivant</span>
                <ArrowRight className="h-3.5 w-3.5" />
            </Button>
        </div>
    );
}
