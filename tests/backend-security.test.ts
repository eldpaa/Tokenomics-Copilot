import { describe, expect, it } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import { parseEther, type PublicClient } from "viem";
import { checkTokenSecurity, checkFinancialMetrics } from "../backend/anomaly.ts";
import { hitungRiskScore } from "../backend/riskScore.ts";
import { verifyPaymentTransaction } from "../backend/verification.ts";
import {
    validateBucketName,
    validateGroupName,
    validateObjectName,
    validateWalletAddress,
} from "../backend/greenfield.ts";

describe("Token Security Engine (GoPlus & DexScreener)", () => {
    it("should parse security checks for CAKE token", async () => {
        const cakeAddress = "0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82";
        const result = await checkTokenSecurity(cakeAddress);

        expect(result).toBeDefined();
        if (result.available) {
            expect(result.isHoneypot).toBe(false);
            expect(typeof result.buyTaxPercent === "number" || result.buyTaxPercent === null).toBe(true);
            expect(typeof result.sellTaxPercent === "number" || result.sellTaxPercent === null).toBe(true);
            expect(result.note.length).toBeGreaterThan(0);
        }
    });

    it("should fetch financial metrics for CAKE token from DexScreener", async () => {
        const cakeAddress = "0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82";
        const result = await checkFinancialMetrics(cakeAddress, "380000000");

        expect(result).toBeDefined();
        if (result.available) {
            expect(typeof result.priceUsd === "number" || result.priceUsd === null).toBe(true);
            expect(result.fdvUsd === null || (typeof result.fdvUsd === "number" && result.fdvUsd > 0)).toBe(true);
            expect(["LOW", "MODERATE", "HIGH", "UNAVAILABLE"]).toContain(result.dilutionRisk);
        }
    });
});

describe("Risk Score Calculation with Security & Dilution", () => {
    it("should severely penalize honeypot tokens", () => {
        const mockSignals: any = {
            ownership: { available: true, renounced: true },
            liquidityLock: { available: true, v2TotalSecuredPercent: 100 },
            holderConcentration: { available: true, top10Percent: 15 },
            whaleActivity: { available: true, dominantSignal: "ACCUMULATION" },
            securityChecks: {
                available: true,
                isHoneypot: true,
                buyTaxPercent: 0,
                sellTaxPercent: 99,
                isBlacklisted: true,
            },
            financialMetrics: {
                available: true,
                dilutionRisk: "HIGH",
            },
        };

        const score = hitungRiskScore(mockSignals, { isPonziOrRugPull: false, sentimentScore: 5 });
        expect(score.total).toBeLessThanOrEqual(25);
        expect(score.label).toBe("🔴 High Risk");
        expect(score.securityPoints).toBeLessThanOrEqual(-50);
        expect(score.dilutionPoints).toBe(-15);
    });

    it("should award healthy score to safe, verified tokens and guard NaN sentimentScore", () => {
        const mockSignals: any = {
            ownership: { available: true, renounced: true },
            liquidityLock: { available: true, v2TotalSecuredPercent: 95 },
            holderConcentration: { available: true, top10Percent: 15 },
            whaleActivity: { available: true, dominantSignal: "NEUTRAL" },
            securityChecks: {
                available: true,
                isHoneypot: false,
                buyTaxPercent: 0,
                sellTaxPercent: 0,
                isBlacklisted: false,
            },
            financialMetrics: {
                available: true,
                dilutionRisk: "LOW",
            },
        };

        const score = hitungRiskScore(mockSignals, { isPonziOrRugPull: false, sentimentScore: 8 });
        expect(score.total).toBeGreaterThanOrEqual(70);
        expect(score.label).toBe("🟢 Low Risk");

        const nanScore = hitungRiskScore(mockSignals, { isPonziOrRugPull: false, sentimentScore: Number.NaN });
        expect(Number.isFinite(nanScore.total)).toBe(true);
    });
});

describe("On-Chain Payment Verification, Anti-Replay & TOCTOU Protection", () => {
    const sender = "0x1111111111111111111111111111111111111111";
    const vault = "0x2222222222222222222222222222222222222222";
    const minWei = parseEther("0.001");
    const validHash = "0x" + "a".repeat(64);
    const secondHash = "0x" + "b".repeat(64);

    function makeMockClient(overrides?: {
        receiptStatus?: "success" | "reverted";
        from?: string;
        to?: string | null;
        value?: bigint;
        chainId?: number;
        delayMs?: number;
        throwErr?: Error;
    }): PublicClient {
        return {
            waitForTransactionReceipt: async () => {
                if (overrides?.delayMs) {
                    await new Promise((r) => setTimeout(r, overrides.delayMs));
                }
                if (overrides?.throwErr) throw overrides.throwErr;
                return { status: overrides?.receiptStatus ?? "success" } as any;
            },
            getTransaction: async () =>
                ({
                    from: overrides?.from ?? sender,
                    to: overrides?.to === undefined ? vault : overrides.to,
                    value: overrides?.value ?? minWei,
                    chainId: overrides?.chainId ?? 56,
                }) as any,
        } as unknown as PublicClient;
    }

    it("verifies valid BSC (56) & opBNB (204) payments and blocks replay", async () => {
        const tmpFile = path.join(os.tmpdir(), `used-payments-test-${Date.now()}-1.json`);
        try {
            const clients = {
                56: makeMockClient({ chainId: 56 }),
                204: makeMockClient({ chainId: 204 }),
            };

            const first = await verifyPaymentTransaction(validHash, sender, vault, minWei, 56, {
                clientsOverride: clients,
                storageFileOverride: tmpFile,
            });
            expect(first.valid).toBe(true);

            const replay = await verifyPaymentTransaction(validHash.toUpperCase().replace("0X", "0x"), sender, vault, minWei, 56, {
                clientsOverride: clients,
                storageFileOverride: tmpFile,
            });
            expect(replay.valid).toBe(false);
            expect(replay.error).toContain("anti-replay");

            const opBnbOk = await verifyPaymentTransaction(secondHash, sender, vault, minWei, 204, {
                clientsOverride: clients,
                storageFileOverride: tmpFile,
            });
            expect(opBnbOk.valid).toBe(true);
        } finally {
            fs.rmSync(tmpFile, { force: true });
        }
    });

    it("blocks concurrent TOCTOU double-spend and does not burn txHash on release()", async () => {
        const tmpFile = path.join(os.tmpdir(), `used-payments-test-${Date.now()}-2.json`);
        const raceHash = "0x" + "c".repeat(64);
        try {
            const slowClients = { 56: makeMockClient({ chainId: 56, delayMs: 40 }) };

            const [r1, r2] = await Promise.all([
                verifyPaymentTransaction(raceHash, sender, vault, minWei, 56, {
                    commit: false,
                    clientsOverride: slowClients,
                    storageFileOverride: tmpFile,
                }),
                verifyPaymentTransaction(raceHash, sender, vault, minWei, 56, {
                    commit: false,
                    clientsOverride: slowClients,
                    storageFileOverride: tmpFile,
                }),
            ]);

            expect(r1.valid).toBe(true);
            expect(r2.valid).toBe(false);
            expect(r2.error).toContain("in progress");

            // Simulate downstream Greenfield failure -> release without committing
            r1.release?.();

            // Retry must succeed and now commit permanently
            const retryOk = await verifyPaymentTransaction(raceHash, sender, vault, minWei, 56, {
                commit: false,
                clientsOverride: slowClients,
                storageFileOverride: tmpFile,
            });
            expect(retryOk.valid).toBe(true);
            retryOk.commit?.();

            const afterCommit = await verifyPaymentTransaction(raceHash, sender, vault, minWei, 56, {
                clientsOverride: slowClients,
                storageFileOverride: tmpFile,
            });
            expect(afterCommit.valid).toBe(false);
            expect(afterCommit.error).toContain("anti-replay");
        } finally {
            fs.rmSync(tmpFile, { force: true });
        }
    });

    it("rejects unsupported chainId, underpayment, reverted tx, and sanitizes secret RPC URLs", async () => {
        const tmpFile = path.join(os.tmpdir(), `used-payments-test-${Date.now()}-3.json`);
        try {
            const badChain = await verifyPaymentTransaction("0x" + "d".repeat(64), sender, vault, minWei, 97, {
                storageFileOverride: tmpFile,
            });
            expect(badChain.valid).toBe(false);
            expect(badChain.error).toContain("Unsupported chainId");

            const underpaid = await verifyPaymentTransaction("0x" + "e".repeat(64), sender, vault, minWei, 56, {
                clientsOverride: { 56: makeMockClient({ value: parseEther("0.0005") }) },
                storageFileOverride: tmpFile,
            });
            expect(underpaid.valid).toBe(false);

            const secretRpcErr = await verifyPaymentTransaction("0x" + "f".repeat(64), sender, vault, minWei, 56, {
                clientsOverride: {
                    56: makeMockClient({
                        throwErr: new Error("HTTP request failed. URL: https://rpc.ankr.com/bsc/SUPER_SECRET_API_KEY"),
                    }),
                },
                storageFileOverride: tmpFile,
            });
            expect(secretRpcErr.valid).toBe(false);
            expect(secretRpcErr.error).not.toContain("SUPER_SECRET_API_KEY");
        } finally {
            fs.rmSync(tmpFile, { force: true });
        }
    });
});

describe("Greenfield CLI Input Validators (Anti-Injection)", () => {
    it("accepts valid identifiers and rejects shell/flag/traversal payloads", () => {
        expect(() => validateBucketName("tokenomics-reports")).not.toThrow();
        expect(() => validateBucketName("bad;rm -rf /")).toThrow();
        expect(() => validateBucketName("-flag")).toThrow();

        expect(() => validateGroupName("vip-reports")).not.toThrow();
        expect(() => validateGroupName("--addMembers")).toThrow();

        expect(() => validateObjectName("CAKE-audit-report.txt")).not.toThrow();
        expect(() => validateObjectName("../etc/passwd")).toThrow();
        expect(() => validateObjectName("--visibility")).toThrow();

        expect(() => validateWalletAddress("0x000000000000000000000000000000000000dEaD")).not.toThrow();
        expect(() => validateWalletAddress("0x1234")).toThrow();
    });
});
