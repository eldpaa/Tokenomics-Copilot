import * as child_process from "child_process";
import { promisify } from "util";
import { existsSync } from "fs";
import { writeFile, mkdir } from "fs/promises";
import { isMockGreenfield, getGreenfieldConfig } from "./env.ts";

const execFileAsync = promisify(child_process.execFile);
const GNFD_TIMEOUT_MS = 30_000;
const OUTPUT_DIR = import.meta.dir + "/output";

const processingWallets = new Set<string>();

// ─── Input Validation Helpers (Exported for Security Unit Testing) ──────────

export function validateWalletAddress(walletAddress: string): void {
    if (!/^0x[0-9a-fA-F]{40}$/.test(walletAddress)) {
        throw new Error("Invalid wallet address format");
    }
}

export function validateGroupName(groupName: string): void {
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_-]{0,63}$/.test(groupName)) {
        throw new Error("Invalid group name format");
    }
}

export function validateBucketName(bucketName: string): void {
    if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucketName) || bucketName.includes("--")) {
        throw new Error("Invalid Greenfield bucket name format");
    }
}

export function validateObjectName(objectName: string): void {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(objectName) || objectName.includes("..")) {
        throw new Error("Invalid object name format");
    }
}

function buildGnfdArgs(subArgs: string[], passwordFile: string): string[] {
    return passwordFile ? ["--passwordfile", passwordFile, ...subArgs] : subArgs;
}

// ─── Jalur A: Access Control (Group Membership) ─────────────────────────────

export async function addGroupMember(groupName: string, walletAddress: string): Promise<boolean> {
    validateWalletAddress(walletAddress);
    validateGroupName(groupName);

    const walletKey = walletAddress.toLowerCase();
    if (processingWallets.has(walletKey)) {
        throw new Error("This wallet is already being processed. Please wait.");
    }

    processingWallets.add(walletKey);
    try {
        if (isMockGreenfield()) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            console.log(`[Mock Greenfield] ✅ Added ${walletAddress} to group gnfd://${groupName}`);
            return true;
        }
        const { passwordFile } = getGreenfieldConfig();
        await execFileAsync(
            "gnfd-cmd",
            buildGnfdArgs(["group", "update", "--addMembers", walletAddress, `gnfd://${groupName}`], passwordFile),
            { timeout: GNFD_TIMEOUT_MS }
        );
        return true;
    } finally {
        processingWallets.delete(walletKey);
    }
}

// ─── Jalur B: Upload Audit Report to Greenfield ─────────────────────────────

export async function uploadObject(
    tokenSymbol: string,
    auditText: string,
    riskScore: number,
    timestamp: string
): Promise<{ objectName: string; localPath: string }> {
    const { bucket: greenfieldBucket, passwordFile } = getGreenfieldConfig();
    validateBucketName(greenfieldBucket);

    const safeSymbol = tokenSymbol.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (!safeSymbol) {
        throw new Error("Invalid token symbol for report upload");
    }
    const objectName = `${safeSymbol}-audit-report.txt`;
    validateObjectName(objectName);
    const localPath = `${OUTPUT_DIR}/${objectName}`;

    const reportContent = [
        `═══════════════════════════════════════════════════════`,
        `  TOKENOMICS COPILOT — EXECUTIVE AUDIT REPORT`,
        `  Token: ${safeSymbol}`,
        `  Risk Score: ${riskScore}/100`,
        `  Generated: ${timestamp}`,
        `  Storage: BNB Greenfield (gnfd://${greenfieldBucket}/${objectName})`,
        `═══════════════════════════════════════════════════════`,
        ``,
        auditText,
        ``,
        `═══════════════════════════════════════════════════════`,
        `  END OF REPORT — Stored on BNB Greenfield`,
        `  Bucket: ${greenfieldBucket}`,
        `  Visibility: Private (VIP Group Access Only)`,
        `═══════════════════════════════════════════════════════`,
    ].join("\n");

    if (!existsSync(OUTPUT_DIR)) await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(localPath, reportContent, "utf-8");

    if (isMockGreenfield()) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        console.log(`[Mock Greenfield] 📄 Uploaded ${objectName} to gnfd://${greenfieldBucket}/${objectName} (private)`);
        console.log(`[Mock Greenfield]    Local file saved: ${localPath}`);
    } else {
        await execFileAsync(
            "gnfd-cmd",
            buildGnfdArgs(
                ["object", "put", "--visibility", "private", localPath, `gnfd://${greenfieldBucket}/${objectName}`],
                passwordFile
            ),
            { timeout: GNFD_TIMEOUT_MS }
        );
        console.log(`[Greenfield] 📄 Uploaded ${objectName} to gnfd://${greenfieldBucket}/${objectName}`);
    }

    return { objectName, localPath };
}

// ─── Jalur B: Grant Read Access to VIP Group ────────────────────────────────

export async function grantObjectAccess(
    objectName: string,
    groupName: string = getGreenfieldConfig().groupName
): Promise<boolean> {
    const { bucket: greenfieldBucket, numericGroupId, passwordFile } = getGreenfieldConfig();
    validateBucketName(greenfieldBucket);
    validateObjectName(objectName);
    validateGroupName(groupName);

    if (isMockGreenfield()) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        console.log(`[Mock Greenfield] 🔓 Granted READ access on gnfd://${greenfieldBucket}/${objectName} to group "${groupName}"`);
        return true;
    }

    if (!/^\d+$/.test(numericGroupId)) {
        throw new Error(
            "GREENFIELD_NUMERIC_GROUP_ID (numeric uint64) is required in .env for live gnfd-cmd policy put"
        );
    }

    await execFileAsync(
        "gnfd-cmd",
        buildGnfdArgs(
            ["policy", "put", "--groupId", numericGroupId, "--actions", "get", `grn:o::${greenfieldBucket}/${objectName}`],
            passwordFile
        ),
        { timeout: GNFD_TIMEOUT_MS }
    );
    console.log(`[Greenfield] 🔓 Granted READ access on ${objectName} to group "${groupName}" (#${numericGroupId})`);
    return true;
}
