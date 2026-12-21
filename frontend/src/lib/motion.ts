// Shared motion tokens derived from docs/DESIGN.md §5 and Emil Kowalski /animate rules.

export const APPLE_LIQUID_EASE = [0.16, 1, 0.3, 1] as const;
export const APPLE_OUT_EASE = [0.23, 1, 0.32, 1] as const;

export const MODAL_TRANSITION = {
    duration: 0.68,
    ease: APPLE_LIQUID_EASE,
} as const;

export const MODAL_BACKDROP_TRANSITION = {
    duration: 0.44,
    ease: APPLE_LIQUID_EASE,
} as const;

export const POPOVER_TRANSITION = {
    duration: 0.18,
    ease: APPLE_OUT_EASE,
} as const;

export const FLUID_PILL_SPRING = {
    type: "spring" as const,
    duration: 0.44,
    bounce: 0.22,
};

export function getModalMotion(reduced: boolean | null) {
    return {
        initial: {
            opacity: 0,
            scale: reduced ? 1 : 0.92,
            y: reduced ? 0 : 8,
        },
        animate: {
            opacity: 1,
            scale: 1,
            y: 0,
        },
        exit: {
            opacity: 0,
            scale: reduced ? 1 : 0.92,
            y: reduced ? 0 : 8,
        },
        transition: reduced ? { duration: 0.16, ease: APPLE_OUT_EASE } : MODAL_TRANSITION,
    };
}

export function getPopoverMotion(reduced: boolean | null) {
    return {
        initial: {
            opacity: 0,
            scale: reduced ? 1 : 0.95,
            y: reduced ? 0 : 4,
        },
        animate: {
            opacity: 1,
            scale: 1,
            y: 0,
        },
        exit: {
            opacity: 0,
            scale: reduced ? 1 : 0.95,
            y: reduced ? 0 : 4,
        },
        transition: reduced ? { duration: 0.12, ease: APPLE_OUT_EASE } : POPOVER_TRANSITION,
    };
}

export function getToastMotion(reduced: boolean | null) {
    return {
        initial: {
            opacity: 0,
            scale: reduced ? 1 : 0.96,
            y: reduced ? 0 : -6,
        },
        animate: {
            opacity: 1,
            scale: 1,
            y: 0,
        },
        exit: {
            opacity: 0,
            scale: reduced ? 1 : 0.96,
            y: reduced ? 0 : -6,
        },
        transition: reduced ? { duration: 0.14, ease: APPLE_OUT_EASE } : FLUID_PILL_SPRING,
    };
}
