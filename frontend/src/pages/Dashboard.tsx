// src/pages/Dashboard.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { AiAnalysisIndicator } from "@/components/dashboard/AiAnalysisIndicator";
import { DisclaimerModal } from "@/components/shared/DisclaimerModal";
import { WalletGateModal } from "@/components/shared/WalletGateModal";
import { useWallet } from "@/lib/walletContext";
import { ShieldAlert, ShieldCheck, Lock, Database } from "lucide-react";

export function Dashboard() {
    const navigate = useNavigate();
    const { walletConnected } = useWallet();
    const [searchSymbol, setSearchSymbol] = useState<string>("");
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [disclaimerTarget, setDisclaimerTarget] = useState<any | null>(null);
    const [walletGateTarget, setWalletGateTarget] = useState<any | null>(null);

    const { data: auditData, isLoading, isError, error } = useQuery({
        queryKey: ["audit", searchSymbol],
        queryFn: () => api.getAudit(searchSymbol),
        enabled: !!searchSymbol,
        staleTime: Infinity,
    });

    useEffect(() => {
        if (auditData) {
            const timer = setTimeout(() => {
                handleViewAudit(auditData);
            }, 160);
            return () => clearTimeout(timer);
        }
    }, [auditData]);

    const handleViewAudit = (token: any) => {
        if (!walletConnected) {
            setWalletGateTarget(token);
            return;
        }
        setDisclaimerTarget(token);
    };

    const handleWalletGateConnected = () => {
        const target = walletGateTarget;
        setWalletGateTarget(null);
        if (target) {
            setDisclaimerTarget(target);
        }
    };

    const handleDisclaimerAccept = async () => {
        if (disclaimerTarget) {
            const { addRecentSearch } = await import("@/lib/recentSearches");
            addRecentSearch(disclaimerTarget.symbol);
            navigate(`/audit/${disclaimerTarget.symbol}`, { state: { tokenData: disclaimerTarget } });
            setDisclaimerTarget(null);
        }
    };

    return (
        <div className="relative flex-1 flex flex-col justify-center overflow-hidden bg-[#121212]">
            {/* Focus Dimming Scrim */}
            <div
                className={`fixed inset-0 bg-black/50 backdrop-blur-[4px] z-20 pointer-events-none transition-opacity ease-apple-out ${
                    isSearchFocused ? "duration-140 opacity-100" : "duration-110 opacity-0"
                }`}
            />

            <div className="page-transition relative z-30 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col items-center">
                {/* Hero Header */}
                <div className="relative z-50 max-w-2xl w-full text-center space-y-5 flex flex-col items-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1A1A1C] border border-white/[0.08] text-[11px] uppercase tracking-[0.12em] text-[#A1A1AA] select-none">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#A1A1AA]" />
                        BNB Chain • BSC &amp; opBNB
                    </div>

                    <h1 className="not-italic text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.03em] text-[#F4F4F5] leading-[1.08]">
                        Audit any BNB token
                        <span className="block text-[#A1A1AA] font-medium mt-1 tabular-nums">in under 30 seconds.</span>
                    </h1>

                    <p
                        className={`text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-lg mx-auto transition-opacity duration-140 ease-apple-out ${
                            isSearchFocused ? "opacity-25" : "opacity-100"
                        }`}
                    >
                        Instant smart contract security, LP lock verification, whale flow signals, and AI fundamental scoring.
                    </p>

                    {/* Frosted Glass Search Bar */}
                    <div className="w-full max-w-xl pt-2">
                        <SearchBar
                            onSearch={setSearchSymbol}
                            isLoading={isLoading}
                            onFocusChange={setIsSearchFocused}
                        />
                    </div>
                </div>

                {isError && (
                    <div className="mt-8 w-full max-w-xl p-3.5 rounded-xl bg-white text-black flex items-center gap-3 animate-in fade-in duration-150">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <p className="text-xs sm:text-sm font-semibold text-left">
                            Failed to load on-chain telemetry: {error instanceof Error ? error.message : "Check your network connection"}
                        </p>
                    </div>
                )}

                <AiAnalysisIndicator isLoading={isLoading} targetSymbol={searchSymbol} />

                {/* Minimal Monochrome 3-Card Capability Strip */}
                {!isLoading && (
                    <div
                        className={`mt-14 sm:mt-16 w-full grid grid-cols-1 sm:grid-cols-3 gap-3 transition-opacity duration-140 ${
                            isSearchFocused ? "opacity-20 pointer-events-none" : "opacity-100"
                        }`}
                    >
                        <div className="rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] p-4 space-y-1.5 text-left transition-colors">
                            <div className="flex items-center gap-2 text-[#F4F4F5]">
                                <ShieldCheck className="w-4 h-4 stroke-[1.5] text-[#A1A1AA]" />
                                <h2 className="text-xs font-semibold tracking-tight">Honeypot &amp; Tax Scan</h2>
                            </div>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed">
                                Real-time GoPlus simulation for sell locks, buy/sell taxes, minting, and blacklists.
                            </p>
                        </div>

                        <div className="rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] p-4 space-y-1.5 text-left transition-colors">
                            <div className="flex items-center gap-2 text-[#F4F4F5]">
                                <Lock className="w-4 h-4 stroke-[1.5] text-[#A1A1AA]" />
                                <h2 className="text-xs font-semibold tracking-tight">LP Lock &amp; Whale Flow</h2>
                            </div>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed tabular-nums">
                                Viem RPC checks across PancakeSwap V2/V3 lockers and recent 500-block whale transfers.
                            </p>
                        </div>

                        <div className="rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] p-4 space-y-1.5 text-left transition-colors">
                            <div className="flex items-center gap-2 text-[#F4F4F5]">
                                <Database className="w-4 h-4 stroke-[1.5] text-[#A1A1AA]" />
                                <h2 className="text-xs font-semibold tracking-tight">Greenfield VIP Dossier</h2>
                            </div>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed tabular-nums">
                                Unlock full AI tokenomics reports &amp; PDF exports via 0.001 BNB on BSC or opBNB.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <DisclaimerModal
                isOpen={!!disclaimerTarget}
                onAccept={handleDisclaimerAccept}
                onCancel={() => setDisclaimerTarget(null)}
            />

            <WalletGateModal
                isOpen={Boolean(walletGateTarget)}
                tokenSymbol={walletGateTarget?.symbol}
                onClose={() => setWalletGateTarget(null)}
                onConnected={handleWalletGateConnected}
            />
        </div>
    );
}
