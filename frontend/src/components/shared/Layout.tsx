// src/components/shared/Layout.tsx
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Wallet, Loader2 } from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { NetworkSwitcher } from "@/components/shared/NetworkSwitcher";
import { TokenomicsLogo } from "@/components/shared/TokenomicsLogo";
import { getModalMotion, getToastMotion, MODAL_BACKDROP_TRANSITION } from "@/lib/motion";

export function Layout({ children }: { children: React.ReactNode }) {
    const navigate = useNavigate();
    const reducedMotion = useReducedMotion();
    const modalMotion = getModalMotion(reducedMotion);
    const toastMotion = getToastMotion(reducedMotion);

    const {
        walletAddress,
        walletConnected,
        isConnecting,
        walletBalance,
        justConnected,
        showNoWalletAlert,
        setShowNoWalletAlert,
        connectionFailed,
        toggleWallet,
        formatAddress,
        connectDemoWallet,
    } = useWallet();

    return (
        <div className="min-h-screen min-h-[100dvh] bg-[#121212] text-[#F4F4F5] font-sans relative overflow-x-clip flex flex-col">
            {/* Sticky Full-Width Frosted Glass Top Bar */}
            <header className="sticky top-0 z-[1000] w-full pt-[env(safe-area-inset-top)] border-b border-white/[0.08] bg-[#121212]/75 backdrop-blur-xl print:hidden">
                <div className="max-w-6xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-2 relative">
                    {/* Connected Toast Overlay */}
                    <AnimatePresence>
                        {justConnected && (
                            <motion.div
                                key="wallet-connected-toast"
                                {...toastMotion}
                                className="absolute inset-x-3 sm:inset-x-6 top-2 h-10 px-3 sm:px-3.5 rounded-lg bg-[#1A1A1C] border border-white/[0.12] shadow-lg flex items-center justify-between gap-2 z-[100]"
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />
                                    <span className="text-xs font-medium text-[#F4F4F5] truncate">
                                        <span className="sm:hidden">Connected</span>
                                        <span className="hidden sm:inline">Wallet Connected</span>
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 sm:gap-2 text-xs tabular-nums shrink-0">
                                    <span className="text-[#A1A1AA]">{formatAddress(walletAddress)}</span>
                                    <span className="px-2 py-0.5 rounded bg-[#242426] border border-white/[0.08] text-[11px] text-[#F4F4F5] tabular-nums">
                                        {walletBalance}
                                    </span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Left: Brand Mark */}
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="flex items-center gap-2.5 cursor-pointer group outline-none select-none active-press min-w-0 shrink-0 text-left"
                    >
                        <TokenomicsLogo size="sm" showGlow={false} className="group-hover:scale-[1.03] transition-transform duration-150" />
                        <div className="hidden sm:flex items-center gap-2 min-w-0">
                            <span className="text-sm font-semibold tracking-tight text-[#F4F4F5] truncate">
                                Tokenomics Copilot
                            </span>
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#1A1A1C] border border-white/[0.08] text-[#A1A1AA] tabular-nums">
                                v1
                            </span>
                        </div>
                    </button>

                    {/* Right: Network Switcher & Wallet CTA */}
                    <div className="flex items-center gap-2 shrink-0">
                        <NetworkSwitcher />
                        {!walletConnected && (
                            <button
                                type="button"
                                onClick={connectDemoWallet}
                                className="h-9 px-2.5 text-xs font-medium rounded-lg bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] text-[#A1A1AA] hover:text-white cursor-pointer active-press transition-colors whitespace-nowrap"
                                title="Preview with Demo Wallet"
                            >
                                Demo
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={toggleWallet}
                            disabled={isConnecting}
                            className={`h-9 px-3 sm:px-3.5 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer active-press transition-colors duration-150 whitespace-nowrap ${
                                walletConnected
                                    ? "bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] text-[#F4F4F5]"
                                    : connectionFailed
                                    ? "bg-white text-black font-semibold"
                                    : "bg-white hover:bg-zinc-200 text-black font-semibold"
                            }`}
                        >
                            {isConnecting ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Connecting...</span>
                                </>
                            ) : walletConnected ? (
                                <>
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#A1A1AA] shrink-0" />
                                    <span className="text-xs tabular-nums">{formatAddress(walletAddress)}</span>
                                    <span className="hidden sm:inline-block text-[11px] px-1.5 py-0.5 rounded bg-[#242426] border border-white/[0.08] text-[#A1A1AA] tabular-nums">
                                        {walletBalance}
                                    </span>
                                </>
                            ) : connectionFailed ? (
                                <>
                                    <Wallet className="w-3.5 h-3.5" />
                                    <span>Try Again</span>
                                </>
                            ) : (
                                <>
                                    <Wallet className="w-3.5 h-3.5 stroke-[1.75]" />
                                    <span className="sm:hidden">Connect</span>
                                    <span className="hidden sm:inline">Connect Wallet</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </header>

            {/* Page Content */}
            <main className="relative flex-1 flex flex-col pb-[env(safe-area-inset-bottom)]">
                {children}
            </main>

            {/* No Wallet Detected Modal */}
            <AnimatePresence>
                {showNoWalletAlert && (
                    <motion.div
                        key="no-wallet-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={MODAL_BACKDROP_TRANSITION}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto overscroll-contain"
                        onClick={() => setShowNoWalletAlert(false)}
                    >
                        <motion.div
                            key="no-wallet-dialog"
                            {...modalMotion}
                            role="dialog"
                            aria-modal="true"
                            className="raycast-elevated rounded-xl p-6 max-w-sm w-full flex flex-col items-center text-center space-y-4"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="w-12 h-12 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center text-white">
                                <Wallet className="w-5 h-5 stroke-[1.5]" />
                            </div>
                            <div className="space-y-1.5">
                                <h3 className="text-base font-semibold text-[#F4F4F5] tracking-tight">Wallet Not Detected</h3>
                                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                                    No Web3 wallet extension found (MetaMask, Rabby, or Trust Wallet). Use Demo Wallet for instant preview or install an EVM extension.
                                </p>
                            </div>
                            <div className="w-full flex flex-col gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        connectDemoWallet();
                                        setShowNoWalletAlert(false);
                                    }}
                                    className="w-full h-10 bg-white text-black hover:bg-zinc-200 active-press text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                >
                                    Connect Demo Wallet
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowNoWalletAlert(false)}
                                    className="w-full h-10 bg-[#242426] hover:bg-white/[0.12] active-press text-[#F4F4F5] text-xs font-medium rounded-lg border border-white/[0.08] transition-colors cursor-pointer"
                                >
                                    Dismiss
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
