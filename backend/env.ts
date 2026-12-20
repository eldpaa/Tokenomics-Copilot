import { config } from "dotenv";
import path from "path";
import { existsSync } from "fs";
import { timingSafeEqual } from "crypto";
import { isAddress } from "viem";

const BACKEND_ENV_PATH = path.resolve(import.meta.dir, ".env");
const ROOT_ENV_PATH = path.resolve(import.meta.dir, "..", ".env");

// Load backend/.env first, then fallback to root .env.
// Keeps real OS/PaaS environment variables intact (dotenv default override: false).
if (existsSync(BACKEND_ENV_PATH)) {
    config({ path: BACKEND_ENV_PATH, quiet: true });
}
if (existsSync(ROOT_ENV_PATH)) {
    config({ path: ROOT_ENV_PATH, quiet: true });
}

export const DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
] as const;

export const DEFAULT_BSC_RPC_URLS = [
    "https://bsc-dataseed.binance.org",
    "https://bsc-dataseed1.defibit.io",
    "https://bsc-dataseed1.ninicoin.io",
    "https://rpc.ankr.com/bsc",
    "https://bsc-rpc.publicnode.com",
] as const;

export const DEFAULT_OPBNB_RPC_URLS = [
    "https://opbnb-mainnet-rpc.bnbchain.org",
    "https://opbnb.publicnode.com",
] as const;

export const DEFAULT_PROTOCOL_VAULT_ADDRESS =
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65";

// First 10 accounts of Hardhat/Foundry public mnemonic ("test test ... junk")
export const KNOWN_COMPROMISED_VAULT_ADDRESSES = new Set([
    "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",
    "0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
    "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc",
    "0x90f79bf6eb2c4f870365e785982e1f101e93b906",
    "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65",
    "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc",
    "0x976ea74026e726554db657fa54763abd0c3a0aa9",
    "0x14dc79964da2c08b23698b3d3cc7ca32193d9955",
    "0x23618e81e3f5cdf7f54c3d65f7fbc0abf5b21e8f",
    "0xa0ee7a142d267c1f36714e4a8f75612f20a79720",
]);

export function isCompromisedVaultAddress(address: string): boolean {
    return KNOWN_COMPROMISED_VAULT_ADDRESSES.has(address.trim().toLowerCase());
}

function parseCsvList(raw: string | undefined): string[] {
    if (!raw) return [];
    return raw
        .split(",")
        .map((item) => item.trim().replace(/\/+$/, ""))
        .filter((item) => item.length > 0);
}

export function getCorsOrigins(
    env: Record<string, string | undefined> = process.env
): string[] {
    const configured = parseCsvList(env.CORS_ORIGINS || env.CORS_ORIGIN);
    if (configured.length > 0) {
        return Array.from(new Set(configured));
    }
    return [...DEFAULT_CORS_ORIGINS];
}

export function getBscRpcUrls(
    env: Record<string, string | undefined> = process.env
): string[] {
    const custom = parseCsvList(env.BSC_RPC_URL);
    return Array.from(new Set([...custom, ...DEFAULT_BSC_RPC_URLS]));
}

export function getOpBnbRpcUrls(
    env: Record<string, string | undefined> = process.env
): string[] {
    const custom = parseCsvList(env.OPBNB_RPC_URL);
    return Array.from(new Set([...custom, ...DEFAULT_OPBNB_RPC_URLS]));
}

export function isMockGreenfield(
    env: Record<string, string | undefined> = process.env
): boolean {
    const raw = env.MOCK_GREENFIELD?.trim().toLowerCase();
    if (raw === "false" || raw === "0") return false;
    return true;
}

export type GreenfieldConfig = {
    bucket: string;
    groupId: string;
    groupName: string;
    numericGroupId: string;
    passwordFile: string;
};

export function getGreenfieldConfig(
    env: Record<string, string | undefined> = process.env
): GreenfieldConfig {
    const bucket = env.GREENFIELD_BUCKET?.trim() || "tokenomics-reports";
    const rawGroupId = env.GREENFIELD_GROUP_ID?.trim() || "";
    const groupName =
        env.GREENFIELD_GROUP_NAME?.trim() ||
        (rawGroupId && !/^\d+$/.test(rawGroupId) ? rawGroupId : "vip-reports");
    const numericGroupId =
        env.GREENFIELD_NUMERIC_GROUP_ID?.trim() ||
        (/^\d+$/.test(rawGroupId) ? rawGroupId : "");
    const passwordFile = env.GREENFIELD_PASSWORD_FILE?.trim() || "";

    return {
        bucket,
        groupId: groupName,
        groupName,
        numericGroupId,
        passwordFile,
    };
}

export function getProtocolVaultAddress(
    env: Record<string, string | undefined> = process.env
): string {
    const candidate = env.PROTOCOL_VAULT_ADDRESS?.trim();
    if (candidate && isAddress(candidate)) {
        return candidate;
    }
    return DEFAULT_PROTOCOL_VAULT_ADDRESS;
}

export function isAdminRequestAuthorized(
    providedKey: string | undefined,
    env: Record<string, string | undefined> = process.env
): boolean {
    const expected = env.ADMIN_API_KEY?.trim();
    if (expected) {
        const candidate = providedKey?.trim();
        if (!candidate) return false;
        const bufExpected = Buffer.from(expected, "utf-8");
        const bufCandidate = Buffer.from(candidate, "utf-8");
        if (bufExpected.length !== bufCandidate.length) return false;
        return timingSafeEqual(bufExpected, bufCandidate);
    }
    // Without ADMIN_API_KEY configured, allow admin triggers only in local mock mode
    return isMockGreenfield(env);
}
