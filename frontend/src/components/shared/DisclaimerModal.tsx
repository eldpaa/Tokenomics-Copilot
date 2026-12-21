// src/components/shared/DisclaimerModal.tsx
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, X } from "lucide-react";
import { getModalMotion, MODAL_BACKDROP_TRANSITION } from "@/lib/motion";

interface DisclaimerModalProps {
    isOpen: boolean;
    onAccept: () => void;
    onCancel: () => void;
}

export function DisclaimerModal({ isOpen, onAccept, onCancel }: DisclaimerModalProps) {
    const reducedMotion = useReducedMotion();
    const modalMotion = getModalMotion(reducedMotion);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onCancel();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onCancel]);

    if (typeof document === "undefined") return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="disclaimer-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={MODAL_BACKDROP_TRANSITION}
                    onClick={onCancel}
                    className="fixed inset-0 z-[999] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                >
                    <motion.div
                        key="disclaimer-dialog"
                        {...modalMotion}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="disclaimer-modal-title"
                        onClick={(e) => e.stopPropagation()}
                        className="raycast-elevated relative w-full max-w-md rounded-xl p-6 space-y-5 text-[#F4F4F5]"
                    >
                <button
                    type="button"
                    aria-label="Close modal"
                    onClick={onCancel}
                    className="absolute top-3.5 right-3.5 w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-[#242426] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] hover:text-white active-press cursor-pointer"
                >
                    <X className="w-4 h-4 stroke-[1.5]" />
                </button>

                <div className="flex flex-col items-center text-center space-y-3 pt-1">
                    <div className="w-12 h-12 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center text-[#F4F4F5]">
                        <AlertTriangle className="w-5 h-5 stroke-[1.5]" />
                    </div>
                    <div className="space-y-1.5">
                        <h3 id="disclaimer-modal-title" className="text-base font-semibold text-[#F4F4F5] tracking-tight">
                            Risk Disclaimer
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-sm">
                            On-chain telemetry and AI synthesis do not constitute financial advice. Use this audit solely for independent security &amp; tokenomics due diligence.
                        </p>
                    </div>
                </div>

                <div className="flex gap-2.5 pt-1">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 h-10 rounded-lg border border-white/[0.08] bg-[#242426] hover:bg-white/[0.12] text-[#A1A1AA] hover:text-white text-xs font-medium active-press cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onAccept}
                        className="flex-1 h-10 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold active-press cursor-pointer"
                    >
                        I Understand
                    </button>
                </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
