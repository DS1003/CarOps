"use client";

import { AlertCircle } from "reicon-react";

export function FieldError({ message }: { message?: string }) {
    if (!message) return null;

    return (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600 animate-in fade-in slide-in-from-top-0.5 duration-150">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{message}</span>
        </p>
    );
}
