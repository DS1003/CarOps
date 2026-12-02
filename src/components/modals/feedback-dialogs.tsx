"use client";

import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle, AlertCircle, Loader, ShieldCheck } from "reicon-react";
import { cn } from "@/lib/utils";

interface ActionConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    title: string;
    subtitle?: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: "primary" | "warning" | "danger";
    loading?: boolean;
}

export function ActionConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    title,
    subtitle,
    description,
    confirmLabel = "Confirmer",
    cancelLabel = "Annuler",
    variant = "primary",
    loading = false,
}: ActionConfirmDialogProps) {
    const iconBoxClass =
        variant === "danger"
            ? "bg-rose-50 text-rose-600"
            : variant === "warning"
              ? "bg-amber-50 text-amber-600"
              : "bg-gray-100 text-gray-900";

    const btnClass =
        variant === "danger"
            ? "bg-rose-600 hover:bg-rose-700 text-white"
            : variant === "warning"
              ? "bg-amber-600 hover:bg-amber-700 text-white"
              : "bg-gray-900 hover:bg-black text-white";

    return (
        <Dialog
            isOpen={isOpen}
            onClose={() => !loading && onClose()}
            title={title}
            showClose={false}
            className="max-w-md"
        >
            <div className="flex flex-col items-center text-center py-2">
                <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center mb-4", iconBoxClass)}>
                    {variant === "danger" ? (
                        <AlertTriangle className="h-7 w-7" />
                    ) : variant === "warning" ? (
                        <AlertCircle className="h-7 w-7" />
                    ) : (
                        <ShieldCheck className="h-7 w-7" />
                    )}
                </div>
                {subtitle && (
                    <p
                        className={cn(
                            "text-xs font-bold uppercase tracking-wider mb-1.5",
                            variant === "danger"
                                ? "text-rose-600"
                                : variant === "warning"
                                  ? "text-amber-600"
                                  : "text-gray-500"
                        )}
                    >
                        {subtitle}
                    </p>
                )}
                <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
            </div>

            <DialogFooter>
                <Button
                    type="button"
                    variant="ghost"
                    disabled={loading}
                    onClick={onClose}
                    className="h-10 px-4 rounded-xl text-gray-600 font-semibold"
                >
                    {cancelLabel}
                </Button>
                <Button
                    type="button"
                    disabled={loading}
                    onClick={onConfirm}
                    className={cn("h-10 px-5 rounded-xl font-semibold gap-2", btnClass)}
                >
                    {loading && <Loader className="h-4 w-4 animate-spin" />}
                    {confirmLabel}
                </Button>
            </DialogFooter>
        </Dialog>
    );
}

interface FeedbackDialogProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    message: string | null;
    variant?: "error" | "success" | "info";
}

export function FeedbackDialog({
    isOpen,
    onClose,
    title = "Notification",
    message,
    variant = "error",
}: FeedbackDialogProps) {
    if (!message) return null;

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            className="max-w-md"
        >
            <div className="flex flex-col items-center text-center py-2">
                <div
                    className={cn(
                        "h-14 w-14 rounded-2xl flex items-center justify-center mb-4",
                        variant === "error"
                            ? "bg-rose-50 text-rose-600"
                            : variant === "success"
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-blue-50 text-blue-600"
                    )}
                >
                    {variant === "error" ? (
                        <AlertTriangle className="h-7 w-7" />
                    ) : variant === "success" ? (
                        <CheckCircle className="h-7 w-7" />
                    ) : (
                        <AlertCircle className="h-7 w-7" />
                    )}
                </div>
                <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">{message}</p>
            </div>

            <DialogFooter>
                <Button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold"
                >
                    Compris
                </Button>
            </DialogFooter>
        </Dialog>
    );
}
