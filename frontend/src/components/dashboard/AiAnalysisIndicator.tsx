// src/components/dashboard/AiAnalysisIndicator.tsx
import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";

interface AiAnalysisIndicatorProps {
    isLoading: boolean;
    targetSymbol?: string;
}

const ANALYSIS_STEPS = [
    "Synthesizing on-chain signals...",
    "Auditing bytecode & liquidity vectors...",
    "Computing multi-factor risk score...",
];

export function AiAnalysisIndicator({ isLoading, targetSymbol }: AiAnalysisIndicatorProps) {
    const [stepIndex, setStepIndex] = useState(0);

    useEffect(() => {
        if (!isLoading) {
            setStepIndex(0);
            return;
        }
        const interval = setInterval(() => {
            setStepIndex((prev) => (prev + 1) % ANALYSIS_STEPS.length);
        }, 1600);
        return () => clearInterval(interval);
    }, [isLoading]);

    if (!isLoading) return null;

    return (
        <div className="mt-8 flex flex-col items-center justify-center select-none animate-in fade-in duration-150">
            <div className="raycast-elevated rounded-xl px-4 py-3 flex items-center gap-3 w-full max-w-sm">
                <div className="w-8 h-8 rounded-lg bg-[#242426] border border-white/[0.08] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-[#F4F4F5] animate-pulse stroke-[1.5]" />
                </div>
                <div className="flex flex-col text-left min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <span key={stepIndex} className="text-xs font-medium text-[#F4F4F5] truncate animate-apple-step-in">
                            {ANALYSIS_STEPS[stepIndex]}
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0 animate-pulse" />
                    </div>
                    <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider mt-0.5">
                        BNB Intelligence • {targetSymbol ? `$${targetSymbol.toUpperCase()}` : "Contract"}
                    </span>
                </div>
            </div>
        </div>
    );
}
