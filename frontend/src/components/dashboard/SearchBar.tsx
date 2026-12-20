import { useState, useEffect, useRef, useMemo } from "react";
import { Search, Loader2, ArrowRight } from "lucide-react";

interface SearchBarProps {
    onSearch: (symbol: string) => void;
    isLoading: boolean;
    onFocusChange?: (focused: boolean) => void;
}

const ALL_BNB_TOKENS = [
    { symbol: "CAKE", name: "PancakeSwap", trend: "+12.5%", isPositive: true },
    { symbol: "BABYDOGE", name: "Baby Doge Coin", trend: "+15.7%", isPositive: true },
    { symbol: "CAT", name: "Simon's Cat", trend: "+24.8%", isPositive: true },
    { symbol: "TWT", name: "Trust Wallet Token", trend: "+3.2%", isPositive: true },
    { symbol: "THE", name: "Thena", trend: "+8.2%", isPositive: true },
    { symbol: "XVS", name: "Venus Protocol", trend: "+5.1%", isPositive: true },
    { symbol: "SFP", name: "SafePal", trend: "+2.4%", isPositive: true },
    { symbol: "BAKE", name: "BakerySwap", trend: "-8.4%", isPositive: false },
    { symbol: "BURGER", name: "BurgerCities", trend: "-12.1%", isPositive: false },
    { symbol: "HOTCROSS", name: "Hot Cross", trend: "-14.6%", isPositive: false },
    { symbol: "FLOKI", name: "Floki Inu", trend: "-6.3%", isPositive: false },
    { symbol: "HOOK", name: "Hooked Protocol", trend: "-9.5%", isPositive: false },
    { symbol: "C98", name: "Coin98", trend: "-4.2%", isPositive: false },
    { symbol: "CHESS", name: "Tranchess", trend: "-5.8%", isPositive: false },
    { symbol: "ALPACA", name: "Alpaca Finance", trend: "-3.7%", isPositive: false },
    { symbol: "BELT", name: "Belt Finance", trend: "-0.8%", isPositive: false },
    { symbol: "HELMET", name: "Helmet Insure", trend: "-4.9%", isPositive: false },
    { symbol: "AUTO", name: "AutoShark", trend: "-18.2%", isPositive: false },
    { symbol: "DVI", name: "Dvision Network", trend: "-6.5%", isPositive: false },
    { symbol: "TKO", name: "Tokocrypto", trend: "+0.4%", isPositive: true },
    { symbol: "BSW", name: "Biswap", trend: "-2.1%", isPositive: false },
    { symbol: "WOM", name: "Wombat Exchange", trend: "+1.3%", isPositive: true },
    { symbol: "BIFI", name: "Beefy Finance", trend: "+0.9%", isPositive: true },
];

function HighlightMatch({ text, query }: { text: string; query: string }) {
    if (!query.trim()) return <span>{text}</span>;
    const q = query.trim().toUpperCase();
    const idx = text.toUpperCase().indexOf(q);
    if (idx === -1) return <span>{text}</span>;
    return (
        <span>
            {text.slice(0, idx)}
            <span className="text-white font-semibold underline decoration-white/40 underline-offset-2">
                {text.slice(idx, idx + q.length)}
            </span>
            {text.slice(idx + q.length)}
        </span>
    );
}

export function SearchBar({ onSearch, isLoading, onFocusChange }: SearchBarProps) {
    const [input, setInput] = useState("");
    const [isFocused, setIsFocused] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isSlashActive, setIsSlashActive] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

    const filteredTokens = useMemo(() => {
        const query = input.trim().toUpperCase();
        if (!query) return ALL_BNB_TOKENS;
        return ALL_BNB_TOKENS.filter(
            (token) =>
                token.symbol.toUpperCase().includes(query) ||
                token.name.toUpperCase().includes(query)
        );
    }, [input]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [input]);

    useEffect(() => {
        if (isFocused && itemRefs.current[selectedIndex]) {
            itemRefs.current[selectedIndex]?.scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        }
    }, [selectedIndex, isFocused]);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key === "/" && document.activeElement !== inputRef.current) {
                e.preventDefault();
                setIsSlashActive(true);
                const scrollX = window.scrollX;
                const scrollY = window.scrollY;
                inputRef.current?.focus({ preventScroll: true });
                window.scrollTo(scrollX, scrollY);
                setIsFocused(true);
                onFocusChange?.(true);
                clearTimeout(timer);
                timer = setTimeout(() => setIsSlashActive(false), 120);
            }
        };
        window.addEventListener("keydown", handleGlobalKeyDown);
        return () => {
            window.removeEventListener("keydown", handleGlobalKeyDown);
            clearTimeout(timer);
        };
    }, [onFocusChange]);

    const handleSlashClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsSlashActive(true);
        inputRef.current?.focus({ preventScroll: true });
        setIsFocused(true);
        onFocusChange?.(true);
        setTimeout(() => setIsSlashActive(false), 120);
    };

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsFocused(false);
                onFocusChange?.(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [onFocusChange]);

    const handleSearch = (symbolToSearch?: string) => {
        const target = (symbolToSearch || input).trim().toUpperCase();
        if (target) {
            setInput(target);
            onSearch(target);
            setIsFocused(false);
            onFocusChange?.(false);
            inputRef.current?.blur();
        }
    };

    const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (filteredTokens.length > 0) {
                setSelectedIndex((prev) => (prev + 1) % filteredTokens.length);
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (filteredTokens.length > 0) {
                setSelectedIndex((prev) => (prev - 1 + filteredTokens.length) % filteredTokens.length);
            }
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (filteredTokens.length > 0 && selectedIndex >= 0 && selectedIndex < filteredTokens.length) {
                handleSearch(filteredTokens[selectedIndex].symbol);
            } else {
                handleSearch();
            }
        } else if (e.key === "Escape") {
            e.preventDefault();
            setIsFocused(false);
            onFocusChange?.(false);
            inputRef.current?.blur();
        }
    };

    const handleFocus = () => {
        setIsFocused(true);
        onFocusChange?.(true);
    };

    return (
        <div ref={containerRef} className="relative w-full h-[52px] z-50">
            {/* Monochrome Apple Frosted Glass Search Bar */}
            <div
                className={`apple-search-container absolute top-0 left-0 right-0 w-full rounded-xl border backdrop-blur-xl ${
                    isFocused
                        ? "bg-[#1A1A1C]/90 border-white/20 shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
                        : "bg-[#1A1A1C]/75 border-white/[0.08] hover:bg-[#242426]/85 hover:border-white/[0.14] shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
                }`}
            >
                <div className="relative flex items-center h-[50px]">
                    <div
                        className={`absolute left-4 flex items-center pointer-events-none transition-colors duration-120 ${
                            isFocused ? "text-[#F4F4F5]" : "text-[#A1A1AA]"
                        }`}
                    >
                        <Search className="w-4 h-4 stroke-[1.75]" />
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search token (e.g. CAKE, FLOKI, TWT)..."
                        className="w-full h-full pl-11 pr-24 text-sm sm:text-base bg-transparent text-[#F4F4F5] placeholder-[#A1A1AA]/60 focus:outline-none uppercase font-medium tracking-wide rounded-xl"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleInputKeyDown}
                        onFocus={handleFocus}
                        disabled={isLoading}
                    />

                    <div
                        className={`absolute right-12 flex items-center select-none transition-opacity duration-100 ${
                            isFocused && !isSlashActive ? "opacity-0 pointer-events-none" : "opacity-100"
                        }`}
                    >
                        <button
                            type="button"
                            tabIndex={-1}
                            onClick={handleSlashClick}
                            className={`hidden sm:inline-flex items-center justify-center h-6 px-2 rounded text-[11px] font-medium select-none cursor-pointer transition-transform duration-100 raycast-keycap ${
                                isSlashActive ? "text-white translate-y-[1px] scale-95" : "text-[#A1A1AA] hover:text-white"
                            }`}
                            title="Quick Search (/)"
                        >
                            /
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => handleSearch()}
                        disabled={isLoading || !input.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white hover:bg-zinc-200 text-black rounded-lg flex items-center justify-center active:scale-[0.97] transition-[transform,background-color] duration-100 ease-apple-out disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                        title="Audit Token"
                        aria-label="Audit Token"
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <ArrowRight className="w-4 h-4 stroke-[2]" />
                        )}
                    </button>
                </div>

                {/* Monochrome Dropdown List */}
                <div className={`apple-search-panel ${isFocused ? "is-open" : ""}`}>
                    <div className="overflow-hidden min-h-0">
                        <div
                            className={`apple-search-content border-t border-white/[0.08] p-1.5 flex flex-col gap-0.5 max-h-[220px] overflow-y-auto overscroll-contain ${
                                isFocused ? "is-open" : ""
                            }`}
                        >
                            {filteredTokens.length > 0 ? (
                                filteredTokens.map((token, idx) => {
                                    const isSelected = idx === selectedIndex;
                                    return (
                                        <div
                                            key={token.symbol}
                                            ref={(el) => {
                                                itemRefs.current[idx] = el;
                                            }}
                                            onMouseEnter={() => setSelectedIndex(idx)}
                                            onClick={() => handleSearch(token.symbol)}
                                            className={`apple-token-item flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer select-none ${
                                                isSelected
                                                    ? "bg-[#242426] text-[#F4F4F5]"
                                                    : "text-[#A1A1AA] hover:bg-[#242426]/60 hover:text-[#F4F4F5]"
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-md flex items-center justify-center font-semibold text-xs border border-white/[0.08] bg-[#121212] text-[#F4F4F5] shrink-0">
                                                    {token.symbol.slice(0, 1)}
                                                </div>
                                                <div className="flex items-baseline gap-2 min-w-0 truncate">
                                                    <span className="font-semibold text-xs sm:text-sm text-[#F4F4F5]">
                                                        $<HighlightMatch text={token.symbol} query={input} />
                                                    </span>
                                                    <span className="text-xs text-[#A1A1AA] truncate">
                                                        <HighlightMatch text={token.name} query={input} />
                                                    </span>
                                                </div>
                                            </div>

                                            <span
                                                className={`text-xs font-medium tabular-nums shrink-0 ml-2 ${
                                                    token.isPositive ? "text-[#F4F4F5]" : "text-[#A1A1AA]"
                                                }`}
                                            >
                                                {token.trend}
                                            </span>
                                        </div>
                                    );
                                })
                            ) : (
                                <div
                                    onClick={() => handleSearch()}
                                    className="px-4 py-4 text-center cursor-pointer hover:bg-[#242426] rounded-lg transition-colors text-[#A1A1AA]"
                                >
                                    <p className="text-sm">
                                        No registry match for{" "}
                                        <span className="font-semibold text-white">
                                            "${input.toUpperCase()}"
                                        </span>
                                    </p>
                                    <p className="text-xs text-[#A1A1AA] mt-1">
                                        Press <span className="text-white">↵ Enter</span> to audit directly
                                    </p>
                                </div>
                            )}

                            {/* Footer Hints */}
                            <div className="flex items-center justify-between px-2.5 pt-2 pb-1 border-t border-white/[0.08] text-[11px] text-[#A1A1AA] select-none mt-1 tabular-nums">
                                <span>
                                    {input.trim()
                                        ? `${filteredTokens.length} match${filteredTokens.length === 1 ? "" : "es"}`
                                        : `${filteredTokens.length} BNB Chain tokens`}
                                </span>
                                <div className="flex items-center gap-3">
                                    <span className="flex items-center gap-1">
                                        <kbd className="h-5 px-1.5 inline-flex items-center justify-center rounded text-[10px] text-[#F4F4F5] raycast-keycap">
                                            ↑
                                        </kbd>
                                        <kbd className="h-5 px-1.5 inline-flex items-center justify-center rounded text-[10px] text-[#F4F4F5] raycast-keycap">
                                            ↓
                                        </kbd>
                                        <span>Navigate</span>
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <kbd className="h-5 px-1.5 inline-flex items-center justify-center rounded text-[10px] text-[#F4F4F5] raycast-keycap">
                                            esc
                                        </kbd>
                                        <span>Close</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
