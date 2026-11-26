"use client";

import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trash } from "reicon-react";

interface DeleteConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
}

export function DeleteConfirmDialog({ isOpen, onClose, onConfirm, title, description }: DeleteConfirmDialogProps) {
    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            showClose={false}
            className="max-w-md"
        >
            <div className="flex flex-col items-center text-center py-2">
                <div className="h-14 w-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-4">
                    <Trash className="h-7 w-7" />
                </div>
                <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-2">Action irréversible</p>
                <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
            </div>

            <DialogFooter>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={onClose}
                    className="h-10 px-4 rounded-xl text-gray-600 font-semibold"
                >
                    Annuler
                </Button>
                <Button
                    type="button"
                    onClick={() => {
                        onConfirm();
                        onClose();
                    }}
                    className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                    Confirmer la suppression
                </Button>
            </DialogFooter>
        </Dialog>
    );
}
