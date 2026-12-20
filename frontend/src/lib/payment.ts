import { api } from "@/lib/api";

const DEFAULT_FALLBACK_VAULT = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65";
const ENV_VAULT = import.meta.env.VITE_PROTOCOL_VAULT_ADDRESS?.trim();
const EVM_ADDRESS_REGEX = /^0x[0-9a-fA-F]{40}$/;

export const PROTOCOL_VAULT_ADDRESS =
    ENV_VAULT && EVM_ADDRESS_REGEX.test(ENV_VAULT) ? ENV_VAULT : DEFAULT_FALLBACK_VAULT;
export const MICROPAYMENT_AMOUNT_BNB = "0.001";
export const MICROPAYMENT_AMOUNT_WEI = BigInt("1000000000000000"); // 0.001 BNB in Wei

export type PaymentState = "idle" | "requesting_signature" | "confirming_tx" | "granted" | "error";

async function resolveVaultAddress(): Promise<string> {
    if (ENV_VAULT && EVM_ADDRESS_REGEX.test(ENV_VAULT)) {
        return ENV_VAULT;
    }
    try {
        const cfg = await api.getServerConfig();
        if (cfg.vaultAddress && EVM_ADDRESS_REGEX.test(cfg.vaultAddress)) {
            return cfg.vaultAddress;
        }
    } catch {
        // Fallback to compile-time constant if server config probe fails
    }
    return PROTOCOL_VAULT_ADDRESS;
}

function getActiveEthereumProvider() {
    if (typeof window === "undefined") return undefined;
    const eth = window.ethereum;
    if (!eth) return (window as any).trustwallet || (window as any).binance || undefined;
    if (Array.isArray(eth.providers) && eth.providers.length > 0) {
        return eth.providers.find((p: any) => p.isMetaMask) || eth.providers[0];
    }
    return eth;
}

/**
 * Dispatch real native BNB micro-payment via connected Web3 wallet.
 */
export async function sendMicroPayment(fromAddress: string): Promise<string> {
    const provider = getActiveEthereumProvider();
    if (!provider) {
        throw new Error("No Web3 wallet detected. Please install MetaMask or Trust Wallet.");
    }

    const vaultAddress = await resolveVaultAddress();

    try {
        const hexValue = "0x" + MICROPAYMENT_AMOUNT_WEI.toString(16);
        const txHash = await provider.request({
            method: "eth_sendTransaction",
            params: [
                {
                    from: fromAddress,
                    to: vaultAddress,
                    value: hexValue,
                },
            ],
        });

        if (!txHash || typeof txHash !== "string") {
            throw new Error("Wallet did not return a valid transaction hash.");
        }

        return txHash;
    } catch (err: any) {
        // EIP-1193 user rejection code 4001
        if (err?.code === 4001 || err?.message?.toLowerCase().includes("user rejected") || err?.message?.toLowerCase().includes("denied")) {
            throw new Error("Transaction signature was rejected by user in wallet.");
        }
        if (err?.message?.toLowerCase().includes("insufficient funds") || err?.code === -32000) {
            throw new Error("Insufficient BNB balance to pay 0.001 BNB + gas.");
        }
        throw new Error(err?.message || "Payment transaction failed.");
    }
}
