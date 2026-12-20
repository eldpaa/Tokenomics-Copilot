// src/components/shared/TokenomicsLogo.tsx
interface TokenomicsLogoProps {
    size?: "xs" | "sm" | "md" | "lg" | "xl";
    className?: string;
    showGlow?: boolean;
}

const SIZE_MAP = {
    xs: "w-5 h-5",
    sm: "w-7 h-7 sm:w-8 sm:h-8",
    md: "w-10 h-10",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
};

/**
 * TokenomicsLogo — Monochrome Apple Squircle + Geometric "TC" Monogram & On-Chain Node
 */
export function TokenomicsLogo({ size = "sm", className = "" }: TokenomicsLogoProps) {
    const sizeClass = SIZE_MAP[size] || SIZE_MAP.sm;

    return (
        <div
            className={`relative flex items-center justify-center shrink-0 select-none transition-transform duration-150 ease-out active:scale-[0.96] ${sizeClass} ${className}`}
        >
            <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
            >
                {/* Apple Squircle Surface (#1A1A1C + subtle 8% white border) */}
                <rect
                    x="1.5"
                    y="1.5"
                    width="45"
                    height="45"
                    rx="12"
                    fill="#1A1A1C"
                    stroke="rgba(255,255,255,0.10)"
                    strokeWidth="1.25"
                />

                {/* Geometric "T" Monogram */}
                <path
                    d="M11 16.5H23M17 16.5V31.5"
                    stroke="#F4F4F5"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Geometric "C" Arc */}
                <path
                    d="M35.5 18.8C34.1 17.3 32.1 16.4 29.8 16.4C25.5 16.4 22.1 19.8 22.1 24C22.1 28.2 25.5 31.6 29.8 31.6C32.1 31.6 34.1 30.7 35.5 29.2"
                    stroke="#F4F4F5"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />

                {/* On-Chain Radar / Node Dot */}
                <circle cx="30.2" cy="24" r="2.6" fill="#A1A1AA" />
            </svg>
        </div>
    );
}
