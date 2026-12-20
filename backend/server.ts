import {
    DEFAULT_CORS_ORIGINS,
    getCorsOrigins,
    getGreenfieldConfig,
    getProtocolVaultAddress,
    isAdminRequestAuthorized,
    isCompromisedVaultAddress,
    isMockGreenfield,
} from "./env.ts";

import { Hono } from "hono";
import { cors } from "hono/cors";
import { isAddress, parseEther } from "viem";
import { SUPPORTED_PAYMENT_CHAIN_IDS, verifyPaymentTransaction } from "./verification.ts";
import {
    daftarToken,
    auditSatuToken,
    muatProgress,
    muatTierList,
    jalankanBatchLengkap,
    upsertAuditResult,
} from "./core.ts";
import { addGroupMember } from "./greenfield.ts";

const app = new Hono();

const configuredOrigins = getCorsOrigins();
const allowedOrigins =
    process.env.NODE_ENV === "production"
        ? configuredOrigins
        : Array.from(new Set([...configuredOrigins, ...DEFAULT_CORS_ORIGINS]));

app.use(
    "*",
    cors({
        origin: allowedOrigins,
        allowMethods: ["GET", "POST", "OPTIONS"],
    })
);

let batchStatus: "idle" | "processing" | "done" | "error" = "idle";
let batchError: string | null = null;

app.get("/", (c) => {
    const vaultAddress = getProtocolVaultAddress();
    const compromised = isCompromisedVaultAddress(vaultAddress);
    return c.json({
        status: "ok",
        message: "Tokenomics Copilot API",
        vaultAddress,
        ...(compromised ? { vaultWarning: true } : {}),
    });
});

const findTokenIndex = (results: ReturnType<typeof muatProgress>, symbol: string) =>
    results.findIndex(
        (item) => item.symbol.toUpperCase() === symbol || item.tokenKey.toUpperCase() === symbol
    );

// GET /audit/:symbol — cek cache batch-result.json (hanya yang status === "success"), atau live audit
app.get("/audit/:symbol", async (c) => {
    const symbol = c.req.param("symbol").toUpperCase();

    if (!daftarToken[symbol]) {
        return c.json(
            { error: `Token '${symbol}' tidak ada di database`, available: Object.keys(daftarToken) },
            404
        );
    }

    const forceFresh = c.req.query("fresh") === "true";
    if (forceFresh && !isAdminRequestAuthorized(c.req.header("x-admin-key"))) {
        return c.json(
            { error: "Unauthorized fresh audit request. Provide a valid x-admin-key header." },
            401
        );
    }

    if (!forceFresh) {
        const cachedResults = muatProgress();
        const idx = findTokenIndex(cachedResults, symbol);
        if (idx >= 0 && cachedResults[idx]?.status === "success") {
            return c.json(cachedResults[idx]);
        }
    }

    try {
        const hasil = await auditSatuToken(symbol);
        upsertAuditResult(hasil);
        return c.json(hasil);
    } catch (err: any) {
        const cachedResults = muatProgress();
        const fallbackIdx = findTokenIndex(cachedResults, symbol);
        if (fallbackIdx >= 0 && cachedResults[fallbackIdx]?.status === "success") {
            return c.json(cachedResults[fallbackIdx]);
        }
        return c.json({ error: err.message || "Audit failed" }, 500);
    }
});

// GET /results — return isi batch-result.json + tier list terakhir
app.get("/results", (c) => {
    const hasil = muatProgress();
    const { tierList, updatedAt } = muatTierList();
    return c.json({ count: hasil.length, results: hasil, tierList, tierListUpdatedAt: updatedAt });
});

// GET /results/status — pure/idempotent status check
app.get("/results/status", (c) => {
    return c.json({ status: batchStatus, error: batchError });
});

// POST /audit/batch — trigger batch run semua token di background (guarded by x-admin-key in live mode)
app.post("/audit/batch", async (c) => {
    if (!isAdminRequestAuthorized(c.req.header("x-admin-key"))) {
        return c.json({ error: "Unauthorized batch audit trigger. Provide a valid x-admin-key header." }, 401);
    }

    if (batchStatus === "processing") {
        return c.json({ message: "Batch audit sedang berjalan, cek progress di GET /results/status" }, 409);
    }

    const body = await c.req.json().catch(() => ({}));
    const resume = body?.resume !== false;

    batchStatus = "processing";
    batchError = null;

    (async () => {
        try {
            await jalankanBatchLengkap(resume);
            batchStatus = "done";
        } catch (err: any) {
            batchStatus = "error";
            batchError = err.message;
        }
    })();

    return c.json({
        message: "Batch audit dimulai di background. Poll GET /results/status untuk progress, GET /results untuk hasil.",
    });
});

app.post("/api/premium/unlock", async (c) => {
    try {
        const body = await c.req.json().catch(() => null);
        if (!body) {
            return c.json({ error: "Invalid JSON body" }, 400);
        }
        const { walletAddress, tokenSymbol, paymentTxHash, chainId } = body;

        if (!walletAddress || !tokenSymbol) {
            return c.json({ error: "walletAddress and tokenSymbol are required" }, 400);
        }

        if (typeof walletAddress !== "string" || !isAddress(walletAddress)) {
            return c.json({ error: "Invalid EVM wallet address format" }, 400);
        }

        const resolvedChainId =
            chainId !== undefined && chainId !== null && chainId !== "" ? Number(chainId) : 56;
        if (!Number.isInteger(resolvedChainId) || !SUPPORTED_PAYMENT_CHAIN_IDS.has(resolvedChainId)) {
            return c.json(
                { error: "Unsupported chainId. Only BSC (56) and opBNB (204) are supported." },
                400
            );
        }

        const TX_HASH_REGEX = /^0x[0-9a-fA-F]{64}$/;
        if (!paymentTxHash || typeof paymentTxHash !== "string" || !TX_HASH_REGEX.test(paymentTxHash)) {
            return c.json(
                { error: "Invalid or missing paymentTxHash. Must be a valid 0x-prefixed 64-char hex transaction hash." },
                403
            );
        }

        const vaultAddress = getProtocolVaultAddress();
        if (
            !isMockGreenfield() &&
            isCompromisedVaultAddress(vaultAddress) &&
            process.env.ALLOW_TEST_VAULT !== "true"
        ) {
            return c.json(
                {
                    error: "Server configuration error: PROTOCOL_VAULT_ADDRESS is set to a public Hardhat test account in live mode.",
                },
                503
            );
        }

        const MIN_AMOUNT = parseEther("0.001");

        const verification = await verifyPaymentTransaction(
            paymentTxHash,
            walletAddress,
            vaultAddress,
            MIN_AMOUNT,
            resolvedChainId,
            { commit: false }
        );

        if (!verification.valid) {
            return c.json({ error: verification.error || "Payment verification failed" }, 403);
        }

        try {
            const { groupName } = getGreenfieldConfig();
            await addGroupMember(groupName, walletAddress);
            verification.commit?.();
        } catch (gfErr) {
            verification.release?.();
            throw gfErr;
        }

        return c.json({
            status: "success",
            message: "VIP Access Granted",
            walletAddress,
            tokenSymbol,
        });
    } catch (err: any) {
        return c.json({ error: err.message || "Internal server error" }, 500);
    }
});

const ALLOWED_WALLET_EVENTS = new Set(["connected", "changed", "disconnected"]);

// POST /api/wallet/event — Log aktivitas wallet yang sudah divalidasi (anti ANSI/log injection)
app.post("/api/wallet/event", async (c) => {
    try {
        const body = await c.req.json().catch(() => null);
        if (!body || typeof body !== "object") {
            return c.json({ error: "Invalid body" }, 400);
        }

        const { walletAddress, event, previousAddress } = body;
        if (typeof event !== "string" || !ALLOWED_WALLET_EVENTS.has(event)) {
            return c.json({ error: "Invalid wallet event type" }, 400);
        }
        if (walletAddress && (typeof walletAddress !== "string" || !isAddress(walletAddress))) {
            return c.json({ error: "Invalid walletAddress format" }, 400);
        }
        if (previousAddress && (typeof previousAddress !== "string" || !isAddress(previousAddress))) {
            return c.json({ error: "Invalid previousAddress format" }, 400);
        }

        const timestamp = new Date().toLocaleTimeString();

        if (event === "changed") {
            console.log(
                `[Wallet Terminal] 🔄 [${timestamp}] User Ganti Address: ${previousAddress || "unknown"} ➔ ${walletAddress || "unknown"}`
            );
        } else if (event === "connected") {
            console.log(`[Wallet Terminal] 🔌 [${timestamp}] Wallet Terhubung: ${walletAddress || "unknown"}`);
        } else if (event === "disconnected") {
            console.log(
                `[Wallet Terminal] ❌ [${timestamp}] Wallet Diputuskan: ${previousAddress || walletAddress || "unknown"}`
            );
        }

        return c.json({ status: "ok", received: { event, walletAddress: walletAddress || "" } });
    } catch (err: any) {
        return c.json({ error: err.message || "Internal server error" }, 500);
    }
});

const port = Number(process.env.PORT) || 3000;
const activeVault = getProtocolVaultAddress();

console.log(`🚀 Tokenomics Copilot API jalan di http://localhost:${port}`);
console.log(`   CORS Origins : ${allowedOrigins.join(", ")}`);
console.log(`   Greenfield   : ${isMockGreenfield() ? "MOCK" : "LIVE (gnfd-cmd)"}`);
if (isCompromisedVaultAddress(activeVault)) {
    console.warn(
        `⚠️  WARNING: PROTOCOL_VAULT_ADDRESS (${activeVault}) is a public Hardhat test account! Update backend/.env before accepting mainnet payments.`
    );
}

export default {
    port,
    idleTimeout: 255,
    maxRequestBodySize: 64 * 1024,
    fetch: app.fetch,
};
