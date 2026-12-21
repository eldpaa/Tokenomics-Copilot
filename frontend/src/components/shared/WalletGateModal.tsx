// src/components/shared/WalletGateModal.tsx
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Wallet, ShieldCheck, X, Loader2, ArrowRight, AlertCircle, Database, Lock } from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { getModalMotion, MODAL_BACKDROP_TRANSITION } from "@/lib/motion";

interface WalletGateModalProps {
    isOpen: boolean;
    tokenSymbol?: string;
    onClose: () => void;
    onConnected: () => void;
}

export function WalletGateModal({ isOpen, tokenSymbol, onClose, onConnected }: WalletGateModalProps) {
    const { connectWallet, connectDemoWallet, isConnecting, connectionFailed, connectionErrorMsg } = useWallet();
    const reducedMotion = useReducedMotion();
    const modalMotion = getModalMotion(reducedMotion);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose]);

    if (typeof document === "undefined") return null;

    const handleConnect = async () => {
        const success = await connectWallet();
        if (success) {
            onConnected();
        }
    };

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="wallet-gate-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={MODAL_BACKDROP_TRANSITION}
                    onClick={onClose}
                    className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                >
                    <motion.div
                        key="wallet-gate-dialog"
                        {...modalMotion}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="wallet-gate-title"
                        onClick={(e) => e.stopPropagation()}
                        className="raycast-elevated relative w-full max-w-md rounded-xl p-6 space-y-5 text-[#F4F4F5]"
                    >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-3.5 right-3.5 w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-[#242426] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] hover:text-white active-press cursor-pointer"
                    aria-label="Close modal"
                >
                    <X className="w-4 h-4 stroke-[1.5]" />
                </button>

                <div className="flex flex-col items-center text-center space-y-3 pt-1">
                    <div
                        data-testid="security-lock-badge"
                        className="w-12 h-12 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center text-[#F4F4F5]"
                    >
                        <Lock className="w-5 h-5 stroke-[1.5]" />
                    </div>
                    <div className="space-y-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] uppercase tracking-wider bg-[#242426] text-[#A1A1AA] border border-white/[0.08]">
                            Verified Audit Gate
                        </span>
                        <h3 id="wallet-gate-title" className="text-lg font-semibold tracking-tight text-[#F4F4F5]">
                            Connect Your Wallet
                        </h3>
                        <p className="text-xs text-[#A1A1AA] max-w-sm leading-relaxed">
                            Connect your BNB Chain wallet to inspect on-chain telemetry &amp; Greenfield records for{" "}
                            <span className="font-semibold text-white uppercase">
                                {tokenSymbol ? `$${tokenSymbol}` : "this token"}
                            </span>.
                        </p>
                    </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#121212] border border-white/[0.08] space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5 text-[#A1A1AA]">
                        <ShieldCheck className="w-4 h-4 text-[#F4F4F5] shrink-0 mt-0.5 stroke-[1.5]" />
                        <span>Real-time on-chain anomaly signals, honeypot detection &amp; tax scanner.</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-[#A1A1AA]">
                        <Database className="w-4 h-4 text-[#F4F4F5] shrink-0 mt-0.5 stroke-[1.5]" />
                        <span>Fundamental audit dossier stored decentralized on BNB Greenfield.</span>
                    </div>
                </div>

                {connectionFailed && (
                    <div className="p-3 rounded-lg bg-white text-black flex items-center gap-2 text-xs font-semibold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{connectionErrorMsg}</span>
                    </div>
                )}

                <div className="flex flex-col gap-2 pt-1">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="sm:w-1/3 h-10 rounded-lg border border-white/[0.08] bg-[#242426] hover:bg-white/[0.12] text-[#A1A1AA] hover:text-white text-xs font-medium active-press cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConnect}
                            disabled={isConnecting}
                            className="sm:w-2/3 h-10 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold flex items-center justify-center gap-2 active-press cursor-pointer disabled:opacity-50"
                        >
                            {isConnecting ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Connecting...</span>
                                </>
                            ) : (
                                <>
                                    <Wallet className="w-4 h-4 stroke-[1.75]" />
                                    <span>Connect Wallet</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </>
                            )}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            connectDemoWallet();
                            onConnected();
                        }}
                        className="w-full min-h-[40px] flex items-center justify-center text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                    >
                        Or connect with Demo Wallet for instant preview →
                    </button>
                </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
