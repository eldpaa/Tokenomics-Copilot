import { describe, expect, it } from "bun:test";
import {
    DEFAULT_BSC_RPC_URLS,
    DEFAULT_CORS_ORIGINS,
    DEFAULT_OPBNB_RPC_URLS,
    DEFAULT_PROTOCOL_VAULT_ADDRESS,
    getBscRpcUrls,
    getCorsOrigins,
    getGreenfieldConfig,
    getOpBnbRpcUrls,
    getProtocolVaultAddress,
    isAdminRequestAuthorized,
    isCompromisedVaultAddress,
    isMockGreenfield,
} from "../backend/env.ts";

describe("Backend Environment Config (M1)", () => {
    it("parses CORS_ORIGINS, trims trailing slashes, and deduplicates", () => {
        const origins = getCorsOrigins({
            CORS_ORIGINS: " https://app.example.com/ , https://admin.example.com///, https://app.example.com ",
        });
        expect(origins).toEqual([
            "https://app.example.com",
            "https://admin.example.com",
        ]);
    });

    it("falls back to local dev CORS origins when unset", () => {
        expect(getCorsOrigins({})).toEqual([...DEFAULT_CORS_ORIGINS]);
    });

    it("prepends custom BSC_RPC_URL and OPBNB_RPC_URL ahead of public fallbacks", () => {
        const bscUrls = getBscRpcUrls({ BSC_RPC_URL: "https://my-bsc-rpc.example.com/" });
        expect(bscUrls[0]).toBe("https://my-bsc-rpc.example.com");
        expect(bscUrls.slice(1)).toEqual([...DEFAULT_BSC_RPC_URLS]);

        const opBnbUrls = getOpBnbRpcUrls({ OPBNB_RPC_URL: "https://my-opbnb-rpc.example.com/" });
        expect(opBnbUrls[0]).toBe("https://my-opbnb-rpc.example.com");
        expect(opBnbUrls.slice(1)).toEqual([...DEFAULT_OPBNB_RPC_URLS]);
    });

    it("switches Greenfield to LIVE only when MOCK_GREENFIELD is false or 0", () => {
        expect(isMockGreenfield({})).toBe(true);
        expect(isMockGreenfield({ MOCK_GREENFIELD: "true" })).toBe(true);
        expect(isMockGreenfield({ MOCK_GREENFIELD: "false" })).toBe(false);
        expect(isMockGreenfield({ MOCK_GREENFIELD: " FALSE " })).toBe(false);
        expect(isMockGreenfield({ MOCK_GREENFIELD: "0" })).toBe(false);
    });

    it("reads Greenfield bucket/group/numericGroupId and validates PROTOCOL_VAULT_ADDRESS", () => {
        expect(
            getGreenfieldConfig({
                GREENFIELD_BUCKET: "prod-reports",
                GREENFIELD_GROUP_ID: "vip-prod",
                GREENFIELD_NUMERIC_GROUP_ID: "712",
                GREENFIELD_PASSWORD_FILE: "/etc/gnfd/pass.txt",
            })
        ).toEqual({
            bucket: "prod-reports",
            groupId: "vip-prod",
            groupName: "vip-prod",
            numericGroupId: "712",
            passwordFile: "/etc/gnfd/pass.txt",
        });

        expect(getProtocolVaultAddress({ PROTOCOL_VAULT_ADDRESS: "not-an-address" })).toBe(
            DEFAULT_PROTOCOL_VAULT_ADDRESS
        );
        const validVault = "0x000000000000000000000000000000000000dEaD";
        expect(getProtocolVaultAddress({ PROTOCOL_VAULT_ADDRESS: validVault })).toBe(validVault);
    });

    it("detects publicly compromised Hardhat/Anvil vault addresses", () => {
        expect(isCompromisedVaultAddress("0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65")).toBe(true);
        expect(isCompromisedVaultAddress("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")).toBe(true);
        expect(isCompromisedVaultAddress("0x000000000000000000000000000000000000dEaD")).toBe(false);
    });

    it("enforces constant-time ADMIN_API_KEY in live mode", () => {
        expect(isAdminRequestAuthorized(undefined, { MOCK_GREENFIELD: "false" })).toBe(false);
        expect(isAdminRequestAuthorized(undefined, { MOCK_GREENFIELD: "true" })).toBe(true);
        expect(
            isAdminRequestAuthorized("wrong-secret", {
                MOCK_GREENFIELD: "false",
                ADMIN_API_KEY: "real-secret",
            })
        ).toBe(false);
        expect(
            isAdminRequestAuthorized("real-secret", {
                MOCK_GREENFIELD: "false",
                ADMIN_API_KEY: "real-secret",
            })
        ).toBe(true);
    });
});
