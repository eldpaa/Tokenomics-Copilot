// src/pages/AuditDetailPage.tsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { api } from "@/lib/api";
import { getModalMotion, getPopoverMotion, MODAL_BACKDROP_TRANSITION } from "@/lib/motion";
import { FormattedAuditText } from "@/components/shared/FormattedAuditText";
import { useWallet } from "@/lib/walletContext";
import { formatCurrency, formatPercent } from "@/lib/format";
import { getExplorerTokenUrl } from "@/lib/chains";
import { sendMicroPayment, MICROPAYMENT_AMOUNT_BNB } from "@/lib/payment";
import { exportAuditReportPdf } from "@/lib/pdfExport";
import {
    ShieldCheck,
    ShieldAlert,
    Lock,
    Unlock,
    Waves,
    ArrowLeft,
    Activity,
    Copy,
    Check,
    ExternalLink,
    Download,
    Share2,
    FileText,
    CheckCircle2,
    AlertCircle,
    AlertTriangle,
    BarChart3,
    Loader2,
    Info,
    Wallet,
    X,
} from "lucide-react";

function AnimatedRadialScore({ score, isDanger }: { score: number; isDanger: boolean }) {
    const [displayScore, setDisplayScore] = useState(0);

    useEffect(() => {
        const duration = 520;
        const fps = 60;
        const totalFrames = (duration / 1000) * fps;
        let frame = 0;
        const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

        const timer = setInterval(() => {
            frame++;
            setDisplayScore(Math.min(score, Math.round(score * easeOut(frame / totalFrames))));
            if (frame >= totalFrames) {
                clearInterval(timer);
                setDisplayScore(score);
            }
        }, 1000 / fps);

        return () => clearInterval(timer);
    }, [score]);

    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (displayScore / 100) * circumference;

    return (
        <div className="flex flex-col items-center justify-center relative w-32 h-32 mx-auto select-none">
            <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="0 0 100 100">
                <circle className="stroke-white/[0.08]" strokeWidth="7" cx="50" cy="50" r={radius} fill="transparent" />
                <circle
                    className={isDanger ? "stroke-white" : "stroke-[#A1A1AA]"}
                    strokeWidth="7"
                    strokeLinecap="round"
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: "stroke-dashoffset 520ms cubic-bezier(0.23, 1, 0.32, 1)" }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-[#F4F4F5]">
                    {displayScore}
                </span>
                <span className="text-[10px] text-[#A1A1AA] tracking-[0.14em] uppercase mt-0.5 tabular-nums">
                    RISK / 100
                </span>
            </div>
        </div>
    );
}

interface SecurityCheckItemProps {
    id: string;
    label: string;
    value: string;
    isDanger: boolean;
    tooltipTitle: string;
    tooltipDesc: string;
    activeTooltip: string | null;
    onToggle: (id: string) => void;
    align?: "left" | "center" | "right";
}

function SecurityCheckItem({
    id,
    label,
    value,
    isDanger,
    tooltipTitle,
    tooltipDesc,
    activeTooltip,
    onToggle,
    align = "left",
}: SecurityCheckItemProps) {
    const reducedMotion = useReducedMotion();
    const popoverMotion = getPopoverMotion(reducedMotion);
    const posClass =
        align === "right"
            ? "right-0 origin-bottom-right"
            : align === "center"
            ? "right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 origin-bottom-right sm:origin-bottom"
            : "right-0 sm:left-0 sm:right-auto origin-bottom-right sm:origin-bottom-left";

    return (
        <div className="flex items-center justify-between sm:justify-start gap-2 relative">
            <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#A1A1AA] whitespace-nowrap">{label}:</span>
                {isDanger ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white text-black font-semibold text-[11px] truncate">
                        <AlertTriangle className="w-3 h-3 shrink-0 stroke-[2]" />
                        <span className="truncate tabular-nums">{value}</span>
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#A1A1AA] truncate tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 stroke-[1.5]" />
                        <span className="truncate">{value}</span>
                    </span>
                )}
            </div>
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle(id);
                }}
                className="-m-2 p-2 rounded-md hover:bg-[#242426] text-[#A1A1AA] hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label={`${label} details`}
            >
                <Info className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>

            <AnimatePresence>
                {activeTooltip === id && (
                    <motion.div
                        key={`tooltip-${id}`}
                        {...popoverMotion}
                        onClick={(e) => e.stopPropagation()}
                        className={`absolute bottom-full ${posClass} mb-2.5 w-64 max-w-[calc(100vw-2.5rem)] p-3.5 raycast-elevated rounded-lg text-xs z-50`}
                    >
                        <p className="font-semibold text-[#F4F4F5] mb-1 flex items-center gap-1.5">
                            {isDanger ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0" />
                            ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" />
                            )}
                            {tooltipTitle}
                        </p>
                        <p className="text-[#A1A1AA] text-[11px] leading-relaxed">{tooltipDesc}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

const safeGetSession = (key: string): string | null => {
    try {
        return typeof window !== "undefined" && window.sessionStorage ? window.sessionStorage.getItem(key) : null;
    } catch {
        return null;
    }
};

const safeSetSession = (key: string, value: string) => {
    try {
        if (typeof window !== "undefined" && window.sessionStorage) {
            window.sessionStorage.setItem(key, value);
        }
    } catch {
        // ignore
    }
};

export function AuditDetailPage() {
    const { symbol } = useParams<{ symbol: string }>();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        walletAddress,
        walletConnected,
        connectWallet,
        connectDemoWallet,
        isConnecting: isConnectingWallet,
        connectionFailed,
        connectionErrorMsg,
        activeChain,
        chainId,
    } = useWallet();

    const [copied, setCopied] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
    const [showLangModal, setShowLangModal] = useState(false);
    const reducedMotion = useReducedMotion();
    const modalMotion = getModalMotion(reducedMotion);
    const popoverMotion = getPopoverMotion(reducedMotion);

    const normalizedSymbol = (symbol || "UNKNOWN").toUpperCase();
    const activeWallet = walletAddress || safeGetSession("walletAddress") || "guest";
    const sessionKey = `premiumUnlocked_${normalizedSymbol}_${activeWallet.toLowerCase()}`;
    const [premiumUnlocked, setPremiumUnlocked] = useState<boolean>(false);

    useEffect(() => {
        setPremiumUnlocked(safeGetSession(sessionKey) === "true");
    }, [sessionKey]);

    const [isUnlocking, setIsUnlocking] = useState(false);
    const [unlockStep, setUnlockStep] = useState<"idle" | "requesting_signature" | "confirming_tx" | "granted">("idle");
    const [unlockError, setUnlockError] = useState<string | null>(null);
    const [isSimulatingAI, setIsSimulatingAI] = useState(true);

    useEffect(() => {
        setIsSimulatingAI(true);
        const timer = setTimeout(() => setIsSimulatingAI(false), 300);
        return () => clearTimeout(timer);
    }, [symbol]);

    useEffect(() => {
        const closeTooltip = () => setActiveTooltip(null);
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setShowLangModal(false);
                setActiveTooltip(null);
            }
        };
        window.addEventListener("click", closeTooltip);
        window.addEventListener("keydown", handleEscape);
        return () => {
            window.removeEventListener("click", closeTooltip);
            window.removeEventListener("keydown", handleEscape);
        };
    }, []);

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [symbol]);

    const preloadedData = location.state?.tokenData;

    const { data: token, isLoading, isError } = useQuery({
        queryKey: ["audit", symbol?.toUpperCase()],
        queryFn: () => api.getAudit(symbol!.toUpperCase()),
        initialData: preloadedData?.auditText ? preloadedData : undefined,
        enabled: Boolean(symbol) && walletConnected,
        staleTime: 1000 * 60 * 5,
    });

    if (!walletConnected) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 page-transition">
                <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4 stroke-[1.5]" />
                    <span>Back to Search</span>
                </button>

                <div className="raycast-elevated rounded-xl p-6 sm:p-8 text-center flex flex-col items-center space-y-5">
                    <div
                        data-testid="security-lock-badge"
                        className="w-12 h-12 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center text-[#F4F4F5]"
                    >
                        <Lock className="w-5 h-5 stroke-[1.5]" />
                    </div>

                    <div className="space-y-2 max-w-lg">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] uppercase tracking-wider bg-[#242426] text-[#A1A1AA] border border-white/[0.08]">
                            Gated Audit Access
                        </span>
                        <h1 className="text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                            Wallet Connection Required
                        </h1>
                        <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
                            Connect your Web3 wallet to inspect on-chain telemetry, honeypot checks, and BNB Greenfield records for{" "}
                            <span className="font-semibold text-white uppercase">${symbol}</span>.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full text-left text-xs">
                        <div className="raycast-card rounded-lg p-3.5 space-y-1">
                            <p className="font-semibold text-[#F4F4F5] flex items-center gap-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-[#A1A1AA]" />
                                On-Chain Signals
                            </p>
                            <p className="text-[11px] text-[#A1A1AA]">Honeypot tests, taxes &amp; LP lock.</p>
                        </div>
                        <div className="raycast-card rounded-lg p-3.5 space-y-1">
                            <p className="font-semibold text-[#F4F4F5] flex items-center gap-1.5">
                                <Activity className="w-3.5 h-3.5 text-[#A1A1AA]" />
                                Risk Telemetry
                            </p>
                            <p className="text-[11px] text-[#A1A1AA]">Algorithmic score &amp; whale flow.</p>
                        </div>
                        <div className="raycast-card rounded-lg p-3.5 space-y-1">
                            <p className="font-semibold text-[#F4F4F5] flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-[#A1A1AA]" />
                                Greenfield Dossier
                            </p>
                            <p className="text-[11px] text-[#A1A1AA]">Decentralized storage &amp; PDF export.</p>
                        </div>
                    </div>

                    {connectionFailed && (
                        <div className="p-3 rounded-lg bg-white text-black flex items-center gap-2 text-xs font-semibold">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{connectionErrorMsg}</span>
                        </div>
                    )}

                    <div className="flex flex-col gap-2 pt-1 w-full sm:w-auto items-center">
                        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => navigate("/")}
                                className="h-10 px-5 rounded-lg border border-white/[0.08] bg-[#242426] hover:bg-white/[0.12] text-[#A1A1AA] hover:text-white text-xs font-medium active-press cursor-pointer"
                            >
                                Back to Search
                            </button>
                            <button
                                type="button"
                                onClick={connectWallet}
                                disabled={isConnectingWallet}
                                className="h-10 px-6 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold flex items-center justify-center gap-2 active-press cursor-pointer disabled:opacity-60"
                            >
                                {isConnectingWallet ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Connecting...</span>
                                    </>
                                ) : (
                                    <>
                                        <Wallet className="w-4 h-4 stroke-[1.75]" />
                                        <span>Connect Wallet</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={connectDemoWallet}
                            className="min-h-[38px] px-3 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                        >
                            Or connect with Demo Wallet for instant preview →
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (isLoading || isSimulatingAI) {
        return (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5">
                <div className="flex justify-between items-center">
                    <div className="h-4 w-28 rounded bg-[#1A1A1C] animate-pulse" />
                    <div className="flex gap-2">
                        <div className="h-9 w-24 rounded-lg bg-[#1A1A1C] animate-pulse" />
                        <div className="h-9 w-32 rounded-lg bg-[#1A1A1C] animate-pulse" />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-5 h-52 rounded-xl bg-[#1A1A1C] animate-pulse" />
                    <div className="md:col-span-7 h-52 rounded-xl bg-[#1A1A1C] animate-pulse" />
                </div>
            </div>
        );
    }

    if (isError || !token) {
        return (
            <div className="flex items-center justify-center min-h-[60vh] px-4">
                <div className="raycast-card rounded-xl p-6 text-center space-y-3 max-w-sm w-full">
                    <AlertCircle className="w-7 h-7 text-[#F4F4F5] mx-auto stroke-[1.5]" />
                    <p className="text-sm font-semibold text-[#F4F4F5]">Failed to load audit data</p>
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="h-9 px-4 rounded-lg bg-white text-black text-xs font-semibold cursor-pointer"
                    >
                        ← Back to Search
                    </button>
                </div>
            </div>
        );
    }

    const totalScore = token.riskScore?.total ?? (Number((token as any).riskScore) || 0);
    const rawRiskLabel = token.riskScore?.label ?? (token as any).riskTier ?? "Unknown";
    const cleanRiskLabel = rawRiskLabel.replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim() || rawRiskLabel;
    const isHighRisk = totalScore < 40 || /high\s*risk/i.test(rawRiskLabel);

    const isLpLocked = Boolean(
        (token.onChainSignals?.liquidityLock?.v2TotalSecuredPercent !== undefined &&
            (token.onChainSignals?.liquidityLock?.v2TotalSecuredPercent ?? 0) > 0) ||
            token.onChainSignals?.liquidityLock?.pairFound ||
            (token as any).onChain?.lpLockPercent > 0
    );
    const whaleSignal = token.onChainSignals?.whaleActivity?.dominantSignal || (token as any).onChain?.whaleActivity || "Neutral";
    const isWhaleDanger = /DUMP_PRESSURE/i.test(String(whaleSignal));
    const ownershipRenounced = token.onChainSignals?.ownership?.renounced ?? (token as any).onChain?.ownershipRenounced ?? false;
    const tokenAddress = token.address || "0x0000000000000000000000000000000000000000";

    const sec = token.onChainSignals?.securityChecks;
    const fin = token.onChainSignals?.financialMetrics;
    const isHoneypot = sec?.isHoneypot === true;
    const honeypotPassed = sec?.isHoneypot === false;
    const buyTax = sec?.buyTaxPercent ?? 0;
    const sellTax = sec?.sellTaxPercent ?? 0;
    const isBlacklisted = sec?.isBlacklisted === true;

    const handleCopy = () => {
        if (tokenAddress) {
            navigator.clipboard.writeText(tokenAddress);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        }
    };

    const handleDownloadReport = (lang: "en" | "id") => {
        setShowLangModal(false);
        setIsExporting(true);
        setTimeout(() => {
            exportAuditReportPdf({
                token,
                lang,
                tokenAddress,
                totalScore,
                riskLabel: cleanRiskLabel,
                isLpLocked,
                whaleSignal,
                ownershipRenounced,
            });
            setIsExporting(false);
        }, 350);
    };

    const handleShareX = () => {
        const text = `Verified Tokenomics Audit for $${token.symbol} on Tokenomics Copilot!\n\nRisk Score: ${totalScore}/100 (${cleanRiskLabel})\nLP Status: ${isLpLocked ? "Locked" : "Unlocked"}\nWhale Signal: ${whaleSignal}`;
        window.open(
            `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`,
            "_blank"
        );
    };

    const handleUnlockPremium = async () => {
        const walletAddr = walletAddress || safeGetSession("walletAddress");
        if (!walletAddr) {
            setUnlockError("Please connect your wallet first.");
            return;
        }
        setIsUnlocking(true);
        setUnlockStep("requesting_signature");
        setUnlockError(null);
        try {
            const isDemoWallet =
                walletAddr.toLowerCase() === "0x71C6793F1e10417385973715A3674682343fD498".toLowerCase() ||
                (typeof window !== "undefined" && !window.ethereum);

            if (isDemoWallet) {
                await new Promise((res) => setTimeout(res, 750));
                setUnlockStep("confirming_tx");
                await new Promise((res) => setTimeout(res, 900));
                setUnlockStep("granted");
                safeSetSession(sessionKey, "true");
                setTimeout(() => {
                    setPremiumUnlocked(true);
                    setIsUnlocking(false);
                    setUnlockStep("idle");
                }, 500);
                return;
            }

            const realTxHash = await sendMicroPayment(walletAddr);
            setUnlockStep("confirming_tx");
            await api.unlockPremium(walletAddr, symbol?.toUpperCase() || "", realTxHash, chainId || 56);
            setUnlockStep("granted");
            safeSetSession(sessionKey, "true");
            setTimeout(() => {
                setPremiumUnlocked(true);
                setIsUnlocking(false);
                setUnlockStep("idle");
            }, 500);
        } catch (err: any) {
            setUnlockError(err.message || "Failed to unlock premium report.");
            setIsUnlocking(false);
            setUnlockStep("idle");
        }
    };

    return (
        <div className="page-transition bg-[#121212]">
            {typeof document !== "undefined" &&
                createPortal(
                    <AnimatePresence>
                        {showLangModal && (
                            <motion.div
                                key="export-pdf-backdrop"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={MODAL_BACKDROP_TRANSITION}
                                onClick={() => setShowLangModal(false)}
                                className="fixed inset-0 z-[999] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                            >
                                <motion.div
                                    key="export-pdf-dialog"
                                    {...modalMotion}
                                    role="dialog"
                                    aria-modal="true"
                                    aria-labelledby="export-pdf-modal-title"
                                    onClick={(e) => e.stopPropagation()}
                                    className="raycast-elevated w-full max-w-md rounded-xl p-6 space-y-5 text-[#F4F4F5]"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center shrink-0">
                                                <FileText className="w-4 h-4 stroke-[1.5]" />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 id="export-pdf-modal-title" className="font-semibold text-sm text-[#F4F4F5] truncate">
                                                    Export Audit Report (PDF)
                                                </h3>
                                                <p className="text-xs text-[#A1A1AA]">Select report language</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowLangModal(false)}
                                            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-[#242426] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] hover:text-white active-press cursor-pointer shrink-0"
                                            aria-label="Close modal"
                                        >
                                            <X className="w-4 h-4 stroke-[1.5]" />
                                        </button>
                                    </div>

                                    <div className="space-y-2.5">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadReport("en")}
                                            className="w-full p-3.5 rounded-lg border border-white/[0.08] bg-[#121212] hover:bg-[#242426] flex items-center justify-between text-left active-press cursor-pointer"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-xl select-none">🇬🇧</span>
                                                <div>
                                                    <p className="text-xs font-semibold text-[#F4F4F5]">English Version</p>
                                                    <p className="text-[11px] text-[#A1A1AA]">Full institutional dossier in English</p>
                                                </div>
                                            </div>
                                            <Download className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDownloadReport("id")}
                                            className="w-full p-3.5 rounded-lg border border-white/[0.08] bg-[#121212] hover:bg-[#242426] flex items-center justify-between text-left active-press cursor-pointer"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-xl select-none">🇮🇩</span>
                                                <div>
                                                    <p className="text-xs font-semibold text-[#F4F4F5]">Bahasa Indonesia</p>
                                                    <p className="text-[11px] text-[#A1A1AA]">Laporan audit terjemahan Indonesia</p>
                                                </div>
                                            </div>
                                            <Download className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                                        </button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )}

            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-4">
                {/* Top Action Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                        <button
                            type="button"
                            onClick={() => navigate("/")}
                            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4 stroke-[1.5]" />
                            <span>Back</span>
                        </button>

                        <span className="text-white/20 hidden sm:inline">/</span>

                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#F4F4F5]">
                                {(token as any).name || token.symbol}
                            </h1>
                            <span className="text-xs px-2 py-0.5 rounded bg-[#1A1A1C] border border-white/[0.08] font-medium text-[#A1A1AA] uppercase">
                                {token.symbol}
                            </span>
                            <button
                                type="button"
                                onClick={handleCopy}
                                className="px-2 py-0.5 rounded bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1.5 cursor-pointer tabular-nums"
                                title="Copy contract address"
                            >
                                <span>
                                    {tokenAddress.length > 12
                                        ? `${tokenAddress.slice(0, 6)}...${tokenAddress.slice(-4)}`
                                        : tokenAddress}
                                </span>
                                {copied ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3" />}
                            </button>
                            <a
                                href={getExplorerTokenUrl(chainId, tokenAddress)}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-0.5 rounded bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1"
                            >
                                <span>{activeChain?.shortName ? `${activeChain.shortName}Scan` : "BscScan"}</span>
                                <ExternalLink className="w-3 h-3" />
                            </a>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={handleShareX}
                            className="min-h-[44px] sm:min-h-0 sm:h-9 px-3.5 rounded-lg bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] text-xs font-medium text-[#A1A1AA] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer active-press"
                        >
                            <Share2 className="w-3.5 h-3.5 stroke-[1.5]" />
                            <span>Share</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowLangModal(true)}
                            disabled={isExporting}
                            className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0 sm:h-9 px-4 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer active-press"
                        >
                            {isExporting ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Exporting...</span>
                                </>
                            ) : (
                                <>
                                    <Download className="w-3.5 h-3.5 stroke-[1.75]" />
                                    <span>Export PDF</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Top 2-Column Overview (Left: Risk Score | Right: LP / Whale / Ownership) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Left Column: Risk Score */}
                    <div className="md:col-span-5 rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-5 flex flex-col items-center justify-center gap-3">
                        <AnimatedRadialScore score={totalScore} isDanger={isHighRisk} />

                        <div className="flex flex-wrap items-center justify-center gap-2">
                            {isHighRisk ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-xs font-semibold">
                                    <ShieldAlert className="w-3.5 h-3.5 stroke-[2]" />
                                    <span>{cleanRiskLabel}</span>
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#242426] border border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                                    <ShieldCheck className="w-3.5 h-3.5 stroke-[1.5]" />
                                    <span>{cleanRiskLabel}</span>
                                </span>
                            )}

                            {fin?.dilutionRisk && fin.dilutionRisk !== "UNAVAILABLE" && (
                                <span className="text-[11px] text-[#A1A1AA] px-2.5 py-1 rounded-full bg-[#121212] border border-white/[0.08] tabular-nums">
                                    Dilution: {fin.dilutionRisk}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Right Column: LP Lock, Whale Signal, Contract Ownership */}
                    <div className="md:col-span-7 flex flex-col justify-between gap-2.5">
                        {/* LP Status */}
                        <div className="flex-1 rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A1A1AA]">
                                    {isLpLocked ? <Lock className="w-4 h-4 stroke-[1.5]" /> : <Unlock className="w-4 h-4 stroke-[1.5]" />}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] text-[#A1A1AA]">LP Lock Status</p>
                                    <p className="text-xs font-medium text-[#F4F4F5] truncate">Liquidity Pool Security</p>
                                </div>
                            </div>
                            {isLpLocked ? (
                                <span className="text-xs font-medium text-[#A1A1AA] shrink-0">Locked / Secured</span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-black text-xs font-semibold shrink-0">
                                    <AlertTriangle className="w-3.5 h-3.5 stroke-[2]" />
                                    <span>Unlocked</span>
                                </span>
                            )}
                        </div>

                        {/* Whale Signal */}
                        <div className="flex-1 rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A1A1AA]">
                                    <Waves className="w-4 h-4 stroke-[1.5]" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] text-[#A1A1AA]">Whale Signal</p>
                                    <p className="text-xs font-medium text-[#F4F4F5] truncate">Large Transfer Activity</p>
                                </div>
                            </div>
                            {isWhaleDanger ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-black text-xs font-semibold shrink-0">
                                    <AlertTriangle className="w-3.5 h-3.5 stroke-[2]" />
                                    <span>{whaleSignal}</span>
                                </span>
                            ) : (
                                <span className="text-xs font-medium text-[#A1A1AA] shrink-0">{whaleSignal}</span>
                            )}
                        </div>

                        {/* Contract Ownership */}
                        <div className="flex-1 rounded-xl bg-[#1A1A1C] hover:bg-[#242426] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A1A1AA]">
                                    <ShieldCheck className="w-4 h-4 stroke-[1.5]" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] text-[#A1A1AA]">Contract Ownership</p>
                                    <p className="text-xs font-medium text-[#F4F4F5] truncate">Admin Privilege Check</p>
                                </div>
                            </div>
                            <span className="text-xs font-medium text-[#A1A1AA] shrink-0">
                                {ownershipRenounced ? "Renounced" : "Active Owner"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 4-Metric Market Valuation Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-3.5 space-y-1">
                        <span className="text-[11px] text-[#A1A1AA]">Price (USD)</span>
                        <p className="font-semibold text-sm text-[#F4F4F5] tabular-nums">{formatCurrency(fin?.priceUsd)}</p>
                    </div>
                    <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-3.5 space-y-1">
                        <span className="text-[11px] text-[#A1A1AA]">Market Cap</span>
                        <p className="font-semibold text-sm text-[#F4F4F5] tabular-nums">{formatCurrency(fin?.marketCapUsd)}</p>
                    </div>
                    <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-3.5 space-y-1">
                        <span className="text-[11px] text-[#A1A1AA]">FDV</span>
                        <p className="font-semibold text-sm text-[#F4F4F5] tabular-nums">{formatCurrency(fin?.fdvUsd)}</p>
                    </div>
                    <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-3.5 space-y-1 relative">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] text-[#A1A1AA]">Circulating Float</span>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveTooltip((prev) => (prev === "dilution" ? null : "dilution"));
                                }}
                                className="-m-2 p-2 text-[#A1A1AA] hover:text-white cursor-pointer"
                                aria-label="Dilution float details"
                            >
                                <Info className="w-3 h-3" />
                            </button>
                        </div>
                        <p className="font-semibold text-sm text-[#F4F4F5] tabular-nums">{formatPercent(fin?.dilutionRatio)}</p>

                        <AnimatePresence>
                            {activeTooltip === "dilution" && (
                                <motion.div
                                    key="tooltip-dilution"
                                    {...popoverMotion}
                                    onClick={(e) => e.stopPropagation()}
                                    className="origin-bottom-right absolute bottom-full right-0 mb-2 w-64 max-w-[calc(100vw-2.5rem)] p-3.5 raycast-elevated rounded-lg text-xs z-50"
                                >
                                    <p className="font-semibold text-[#F4F4F5] mb-1 flex items-center gap-1.5">
                                        <BarChart3 className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" />
                                        Circulating Float
                                    </p>
                                    <p className="text-[#A1A1AA] text-[11px] leading-relaxed tabular-nums">
                                        Percentage of total supply actively circulating. Tokens below 30% carry high unlock dilution risk.
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Security Matrix Bar */}
                <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] p-4 text-xs grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <SecurityCheckItem
                        id="honeypot"
                        label="Honeypot"
                        value={isHoneypot ? "FAILED (Honeypot!)" : honeypotPassed ? "Passed" : "Unverifiable"}
                        isDanger={isHoneypot}
                        tooltipTitle={isHoneypot ? "Critical Honeypot Risk" : "Honeypot Free"}
                        tooltipDesc={
                            isHoneypot
                                ? "On-chain simulation indicates buyers cannot sell this token on DEX."
                                : "Token can be traded freely without covert sell locks."
                        }
                        activeTooltip={activeTooltip}
                        onToggle={(id) => setActiveTooltip((prev) => (prev === id ? null : id))}
                        align="left"
                    />
                    <SecurityCheckItem
                        id="tax"
                        label="Transfer Tax"
                        value={sec?.available ? `${buyTax}% Buy / ${sellTax}% Sell` : "0% / 0%"}
                        isDanger={sellTax > 10 || buyTax > 10}
                        tooltipTitle={sellTax > 10 || buyTax > 10 ? "High Tax Detected" : "Standard Tax"}
                        tooltipDesc={
                            sellTax > 10 || buyTax > 10
                                ? `High transfer tax (${sellTax}% sell). A portion of trade proceeds goes to contract.`
                                : "Standard transfer fees (healthy range 0%–10%)."
                        }
                        activeTooltip={activeTooltip}
                        onToggle={(id) => setActiveTooltip((prev) => (prev === id ? null : id))}
                        align="center"
                    />
                    <SecurityCheckItem
                        id="blacklist"
                        label="Blacklist"
                        value={isBlacklisted ? "Active Detected" : "None Detected"}
                        isDanger={isBlacklisted}
                        tooltipTitle={isBlacklisted ? "Blacklist Active" : "No Blacklist"}
                        tooltipDesc={
                            isBlacklisted
                                ? "Contract owner can restrict specific wallet addresses from trading."
                                : "Contract has no active wallet blacklist privilege."
                        }
                        activeTooltip={activeTooltip}
                        onToggle={(id) => setActiveTooltip((prev) => (prev === id ? null : id))}
                        align="right"
                    />
                </div>

                {/* VIP Unlock Gate OR Full Report */}
                {!premiumUnlocked ? (
                    <div className="raycast-elevated rounded-xl p-6 sm:p-8 text-center flex flex-col items-center space-y-5">
                        <div className="w-12 h-12 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center text-[#F4F4F5]">
                            {unlockStep === "requesting_signature" ? (
                                <Wallet className="w-5 h-5 animate-pulse stroke-[1.5]" />
                            ) : unlockStep === "confirming_tx" ? (
                                <Loader2 className="w-5 h-5 animate-spin stroke-[1.5]" />
                            ) : (
                                <Lock className="w-5 h-5 stroke-[1.5]" />
                            )}
                        </div>

                        <div className="space-y-2 max-w-md">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] bg-[#242426] text-[#A1A1AA] border border-white/[0.08] tabular-nums">
                                <span>BNB Greenfield VIP</span>
                                <span className="text-white/25">•</span>
                                <span className="text-white font-semibold">{MICROPAYMENT_AMOUNT_BNB} BNB</span>
                                <span className="text-white/25">•</span>
                                <span>{activeChain?.shortName || "BSC"}</span>
                            </div>
                            <h2 className="text-xl font-semibold text-[#F4F4F5] tracking-tight">
                                Unlock Executive Audit Dossier
                            </h2>
                            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
                                Access the complete AI fundamental analysis &amp; decentralized BNB Greenfield VIP dossier.
                            </p>
                        </div>

                        {unlockError && (
                            <div className="p-3 rounded-lg bg-white text-black flex items-center gap-2 text-xs font-semibold max-w-md w-full text-left">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{unlockError}</span>
                            </div>
                        )}

                        {isUnlocking && (
                            <div className="w-full max-w-sm p-3 rounded-lg bg-[#121212] border border-white/[0.08] flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums">
                                <span className="flex items-center gap-1.5 text-[#F4F4F5]">
                                    {unlockStep === "requesting_signature" ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#A1A1AA]" />
                                    )}
                                    1. Sign Tx
                                </span>
                                <span className="flex items-center gap-1.5 text-[#F4F4F5]">
                                    {unlockStep === "confirming_tx" ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : unlockStep === "granted" ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#A1A1AA]" />
                                    ) : (
                                        <span className="w-3.5 h-3.5 rounded-full border border-white/25 inline-block" />
                                    )}
                                    2. Verify On-Chain
                                </span>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleUnlockPremium}
                            disabled={isUnlocking}
                            className="h-10 px-6 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold flex items-center gap-2 cursor-pointer active-press disabled:opacity-60 tabular-nums"
                        >
                            {unlockStep === "requesting_signature" ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Confirm in Wallet...</span>
                                </>
                            ) : unlockStep === "confirming_tx" ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Verifying On-Chain...</span>
                                </>
                            ) : unlockStep === "granted" ? (
                                <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Access Granted</span>
                                </>
                            ) : (
                                <>
                                    <Unlock className="w-4 h-4 stroke-[1.75]" />
                                    <span>Unlock Full Report • {MICROPAYMENT_AMOUNT_BNB} BNB</span>
                                </>
                            )}
                        </button>
                    </div>
                ) : (
                    <div className="rounded-xl bg-[#1A1A1C] border border-white/[0.08] overflow-hidden text-sm animate-in fade-in duration-150">
                        <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] bg-[#1A1A1C] flex items-center justify-between gap-3">
                            <h2 className="min-w-0 text-xs sm:text-sm font-semibold flex items-center gap-2 text-[#F4F4F5] leading-snug">
                                <FileText className="w-4 h-4 text-[#A1A1AA] stroke-[1.5] shrink-0" />
                                <span className="truncate sm:whitespace-normal">Executive Fundamental Audit Report</span>
                            </h2>
                            <span className="whitespace-nowrap shrink-0 text-[11px] font-medium text-[#A1A1AA] px-2.5 py-1 rounded-md bg-[#242426] border border-white/[0.08]">
                                VIP Unlocked
                            </span>
                        </div>
                        <div className="p-3.5 sm:p-5 bg-[#121212]">
                            <FormattedAuditText text={token.auditText || ""} />
                        </div>
                    </div>
                )}

                {/* Footer Disclaimer */}
                <div className="border-t border-white/[0.08] pt-5 text-center space-y-1">
                    <p className="text-[11px] text-[#A1A1AA]">
                        Automated audit generated via on-chain RPC telemetry and AI fundamental synthesis.
                    </p>
                    <p className="text-[11px] text-[#A1A1AA]/70">
                        Not financial advice. Always verify contracts directly on BscScan / opBNBScan.
                    </p>
                </div>
            </div>
        </div>
    );
}
