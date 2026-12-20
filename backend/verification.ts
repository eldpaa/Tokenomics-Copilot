import { isAddress, createPublicClient, http, fallback, type PublicClient } from "viem";
import { opBNB } from "viem/chains";
import fs from "fs";
import path from "path";
import { getOpBnbRpcUrls } from "./env.ts";
import { bscClient } from "./utils.ts";

const opBnbClient = createPublicClient({
    chain: opBNB,
    transport: fallback(getOpBnbRpcUrls().map((url) => http(url))),
});

export const SUPPORTED_PAYMENT_CHAIN_IDS = new Set<number>([56, 204]);

const defaultClients: Record<number, PublicClient> = {
    56: bscClient,
    204: opBnbClient,
};

const TX_HASH_REGEX = /^0x[0-9a-fA-F]{64}$/;

// Persistent Anti-Replay Store (PRD: backend/data/used-payments.json)
const STORAGE_FILE = path.join(import.meta.dir, "data", "used-payments.json");
let usedHashes = new Set<string>();
const verifyingHashes = new Set<string>();

function loadHashSetFromDisk(storagePath: string): Set<string> {
    const dir = path.dirname(storagePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(storagePath)) {
        return new Set<string>();
    }
    try {
        const raw = fs.readFileSync(storagePath, "utf-8");
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            throw new Error("Expected JSON array of transaction hashes");
        }
        return new Set(parsed.map((item) => String(item).trim().toLowerCase()).filter(Boolean));
    } catch (err) {
        const quarantinePath = `${storagePath}.corrupt.${Date.now()}`;
        console.error(`CRITICAL: Failed to parse ${storagePath}; quarantining to ${quarantinePath}`, err);
        try {
            fs.renameSync(storagePath, quarantinePath);
        } catch (renameErr) {
            console.error("Failed to quarantine corrupt anti-replay store:", renameErr);
        }
        return new Set<string>();
    }
}

function persistHashToDisk(lowerHash: string, storagePath: string, targetSet: Set<string>): void {
    const dir = path.dirname(storagePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    const nextList = Array.from(new Set([...targetSet, lowerHash]));
    const tmpPath = `${storagePath}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(nextList, null, 2), "utf-8");
    fs.renameSync(tmpPath, storagePath);
    targetSet.add(lowerHash);
}

// Initial load for primary store
usedHashes = loadHashSetFromDisk(STORAGE_FILE);

export type VerifyPaymentOptions = {
    commit?: boolean;
    clientsOverride?: Record<number, PublicClient>;
    storageFileOverride?: string;
};

export type VerifyPaymentResult = {
    valid: boolean;
    error?: string;
    commit?: () => void;
    release?: () => void;
};

export async function verifyPaymentTransaction(
    txHash: string,
    senderAddress: string,
    expectedVault: string,
    minAmountWei: bigint,
    chainId: number = 56,
    options?: VerifyPaymentOptions
): Promise<VerifyPaymentResult> {
    if (!txHash || !TX_HASH_REGEX.test(txHash)) {
        return { valid: false, error: "Invalid transaction hash format." };
    }
    if (!isAddress(senderAddress) || !isAddress(expectedVault)) {
        return { valid: false, error: "Invalid sender or vault address." };
    }
    if (!Number.isInteger(chainId) || !SUPPORTED_PAYMENT_CHAIN_IDS.has(chainId)) {
        return { valid: false, error: "Unsupported chainId. Only BSC (56) and opBNB (204) are supported." };
    }

    const activeClients = options?.clientsOverride ?? defaultClients;
    const targetClient = activeClients[chainId];
    if (!targetClient) {
        return { valid: false, error: "Unsupported chainId. Only BSC (56) and opBNB (204) are supported." };
    }

    const storagePath = options?.storageFileOverride ?? STORAGE_FILE;
    const activeHashSet =
        storagePath === STORAGE_FILE ? usedHashes : loadHashSetFromDisk(storagePath);

    const lowerHash = txHash.toLowerCase();

    if (activeHashSet.has(lowerHash)) {
        return { valid: false, error: "Transaction hash already used (anti-replay)." };
    }
    if (verifyingHashes.has(lowerHash)) {
        return { valid: false, error: "Transaction verification already in progress." };
    }

    verifyingHashes.add(lowerHash);
    let keepLockedForCallerCommit = false;

    try {
        const receipt = await targetClient.waitForTransactionReceipt({
            hash: lowerHash as `0x${string}`,
            timeout: 25_000,
        });

        if (!receipt) {
            return { valid: false, error: "Transaction receipt not found." };
        }
        if (receipt.status !== "success") {
            return { valid: false, error: "Transaction failed on-chain (reverted)." };
        }

        const tx = await targetClient.getTransaction({ hash: lowerHash as `0x${string}` });
        if (!tx) {
            return { valid: false, error: "Transaction details not found." };
        }

        if (tx.chainId !== undefined && Number(tx.chainId) !== chainId) {
            return { valid: false, error: "Transaction chainId mismatch." };
        }

        if (tx.from.toLowerCase() !== senderAddress.toLowerCase()) {
            return { valid: false, error: "Transaction sender does not match requesting wallet." };
        }

        if (!tx.to || tx.to.toLowerCase() !== expectedVault.toLowerCase()) {
            return { valid: false, error: "Transaction recipient does not match protocol vault." };
        }

        if (tx.value < minAmountWei) {
            return { valid: false, error: "Transaction value is less than the required minimum." };
        }

        if (options?.commit === false) {
            keepLockedForCallerCommit = true;
            return {
                valid: true,
                commit: () => {
                    try {
                        persistHashToDisk(lowerHash, storagePath, activeHashSet);
                    } finally {
                        verifyingHashes.delete(lowerHash);
                    }
                },
                release: () => {
                    verifyingHashes.delete(lowerHash);
                },
            };
        }

        persistHashToDisk(lowerHash, storagePath, activeHashSet);
        return { valid: true };
    } catch (err: unknown) {
        console.error("Verification error:", err);
        return { valid: false, error: "RPC verification failed or transaction receipt timed out." };
    } finally {
        if (!keepLockedForCallerCommit) {
            verifyingHashes.delete(lowerHash);
        }
    }
}
