import { formatCurrency, formatPercent } from "@/lib/format";
import type { AuditResult } from "@/lib/types";

interface ExportPdfParams {
    token: AuditResult;
    lang: "en" | "id";
    tokenAddress: string;
    totalScore: number;
    riskLabel: string;
    isLpLocked: boolean;
    whaleSignal: string;
    ownershipRenounced: boolean;
}

export function exportAuditReportPdf({
    token,
    lang,
    tokenAddress,
    totalScore,
    riskLabel,
    isLpLocked,
    whaleSignal,
    ownershipRenounced,
}: ExportPdfParams): void {
    const escapePdf = (t: string) =>
        t
            .replace(/\\/g, "\\\\")
            .replace(/\(/g, "\\(")
            .replace(/\)/g, "\\)")
            .replace(/[^\x20-\x7E]/g, " ");

    const cleanRiskLabel = String(riskLabel || "").replace(/[^a-zA-Z0-9\s]/g, "").trim();
    const tokenDisplayName = (token as any).name || token.symbol;
    const sec = token.onChainSignals?.securityChecks;
    const fin = token.onChainSignals?.financialMetrics;
    const isHoneypot = sec?.isHoneypot === true;
    const honeypotPassed = sec?.isHoneypot === false;
    const buyTax = sec?.buyTaxPercent ?? 0;
    const sellTax = sec?.sellTaxPercent ?? 0;
    const isBlacklisted = sec?.isBlacklisted === true;

    type PdfElement = {
        type:
            | "header_title"
            | "header_subtitle"
            | "header_token"
            | "meta"
            | "section"
            | "subheading"
            | "bullet_lead"
            | "bullet_cont"
            | "para_first"
            | "para_cont"
            | "divider"
            | "spacer";
        text?: string;
    };

    const elements: PdfElement[] = [];

    if (lang === "id") {
        elements.push({ type: "header_title", text: "TOKENOMICS COPILOT - LAPORAN AUDIT" });
        elements.push({ type: "header_subtitle", text: "DOKUMEN AKADEMIK" });
    } else {
        elements.push({ type: "header_title", text: "TOKENOMICS COPILOT - AUDIT" });
        elements.push({ type: "header_subtitle", text: "REPORT" });
    }
    elements.push({ type: "header_token", text: `${tokenDisplayName} ($${token.symbol})` });
    elements.push({ type: "spacer" });

    const honeypotTextId = isHoneypot
        ? "Pemindai Honeypot: GAGAL (Terdeteksi Honeypot!)"
        : honeypotPassed
        ? `Pemindai Honeypot: Lulus (Pajak ${buyTax}% Beli / ${sellTax}% Jual, ${isBlacklisted ? "Blacklist Aktif" : "Bebas Blacklist"})`
        : "Pemindai Honeypot: Tidak Dapat Diverifikasi";

    const finTextId = fin?.available
        ? `Valuasi Pasar: MCap ${formatCurrency(fin.marketCapUsd)} | FDV ${formatCurrency(fin.fdvUsd)} | Float Sirkulasi: ${formatPercent(fin.dilutionRatio)} (${fin.dilutionRisk})`
        : "Valuasi Pasar: Data DEX Tidak Tersedia";

    const honeypotTextEn = isHoneypot
        ? "Honeypot Scanner: FAILED (Honeypot Detected!)"
        : honeypotPassed
        ? `Honeypot Scanner: Passed (${buyTax}% Buy / ${sellTax}% Sell Tax, ${isBlacklisted ? "Blacklist Active" : "No Blacklist"})`
        : "Honeypot Scanner: Unverifiable";

    const finTextEn = fin?.available
        ? `Market Valuation: MCap ${formatCurrency(fin.marketCapUsd)} | FDV ${formatCurrency(fin.fdvUsd)} | Float: ${formatPercent(fin.dilutionRatio)} (${fin.dilutionRisk})`
        : "Market Valuation: DEX Data Unavailable";

    if (lang === "id") {
        elements.push({ type: "meta", text: `Alamat Kontrak: ${tokenAddress}` });
        elements.push({ type: "meta", text: `Skor Risiko: ${totalScore}/100 (${cleanRiskLabel})` });
        elements.push({ type: "meta", text: `Status LP: ${isLpLocked ? "Terkunci" : "Peringatan / Tidak Terkunci"}   Sinyal Paus: ${whaleSignal === "Neutral" ? "Netral" : whaleSignal}` });
        elements.push({ type: "meta", text: `Kepemilikan: ${ownershipRenounced ? "Telah Diresignasi" : "Aktif"}` });
        elements.push({ type: "meta", text: honeypotTextId });
        elements.push({ type: "meta", text: finTextId });
        elements.push({ type: "meta", text: `Waktu Verifikasi: ${new Date().toUTCString()}` });
    } else {
        elements.push({ type: "meta", text: `Contract Address: ${tokenAddress}` });
        elements.push({ type: "meta", text: `Risk Score: ${totalScore}/100 (${cleanRiskLabel})` });
        elements.push({ type: "meta", text: `LP Status: ${isLpLocked ? "Locked" : "Warning / Unlocked"}   Whale Signal: ${whaleSignal}` });
        elements.push({ type: "meta", text: `Ownership: ${ownershipRenounced ? "Renounced" : "Active"}` });
        elements.push({ type: "meta", text: honeypotTextEn });
        elements.push({ type: "meta", text: finTextEn });
        elements.push({ type: "meta", text: `Timestamp: ${new Date().toUTCString()}` });
    }
    elements.push({ type: "spacer" });

    const translateHeading = (h: string) => {
        if (lang === "en") return h;
        if (h.includes("DIGITAL INFRASTRUCTURE") || h.includes("INFRASTRUKTUR DIGITAL")) return "I. INFRASTRUKTUR DIGITAL & JEJAK DIGITAL";
        if (h.includes("FUNDAMENTAL & ENTITY") || h.includes("EVALUASI FUNDAMENTAL")) return "II. EVALUASI FUNDAMENTAL & ENTITAS";
        if (h.includes("TOKENOMICS DEEP DIVE") || h.includes("BEDAH TOKENOMICS")) return "III. BEDAH TOKENOMICS (5 PILAR UTAMA)";
        if (h.includes("FINAL VERDICT") || h.includes("KESIMPULAN AUDIT")) return "KESIMPULAN AKHIR (RINGKASAN EKSEKUTIF)";
        if (h.includes("SUPPLY & DEMAND") || h.includes("PENAWARAN & PERMINTAAN")) return "1. DINAMIKA PENAWARAN & PERMINTAAN:";
        if (h.includes("TOKEN DISTRIBUTION") || h.includes("DISTRIBUSI TOKEN")) return "2. DISTRIBUSI TOKEN & ANOMALI ON-CHAIN:";
        if (h.includes("BUSINESS MODEL") || h.includes("MODEL BISNIS")) return "3. MODEL BISNIS & AKUMULASI NILAI:";
        if (h.includes("ECOSYSTEM CONNECTIVITY") || h.includes("KONEKTIVITAS EKOSISTEM")) return "4. KONEKTIVITAS EKOSISTEM & KEMITRAAN:";
        if (h.includes("LIQUIDITY & EXCHANGE") || h.includes("STATUS LIKUIDITAS")) return "5. KESEHATAN LIKUIDITAS & BURSA:";
        if (h.includes("DISTRIBUTION STATUS") || h.includes("STATUS DISTRIBUSI")) return "STATUS DISTRIBUSI :";
        if (h.includes("BUSINESS STATUS") || h.includes("STATUS BISNIS")) return "STATUS BISNIS     :";
        if (h.includes("RED FLAGS")) return "CATATAN MERAH (RED FLAGS) :";
        if (h.includes("TACTICAL NOTE") || h.includes("CATATAN TAKTIS")) return "CATATAN TAKTIS    :";
        return h;
    };

    const rawLines = (token.auditText || "").split("\n");
    for (const rLine of rawLines) {
        const cleaned = rLine.replace(/[*#`_]/g, "").trim();
        if (!cleaned) {
            elements.push({ type: "spacer" });
            continue;
        }
        if (cleaned.toUpperCase().includes("EXECUTIVE SUMMARY: AUDIT REPORT") || cleaned.startsWith("===") || cleaned.startsWith("---")) {
            continue;
        }
        if (/^[IVXLC]+\.\s/.test(cleaned)) {
            elements.push({ type: "section", text: translateHeading(cleaned) });
            continue;
        }
        if (/^\d+\.\s/.test(cleaned) || (/^[A-Z\s&:()]{8,}$/.test(cleaned) && cleaned.length > 5)) {
            elements.push({ type: "subheading", text: translateHeading(cleaned) });
            continue;
        }
        if (cleaned.startsWith("-")) {
            const colonIdx = cleaned.indexOf(":");
            let lead = "";
            let rest = cleaned;
            if (colonIdx !== -1 && colonIdx < 55) {
                lead = cleaned.substring(0, colonIdx + 1);
                rest = cleaned.substring(colonIdx + 1).trim();
            }
            const words = (lead ? `${lead} ${rest}` : cleaned).split(" ");
            let curLine = "";
            let isFirst = true;
            for (const w of words) {
                if ((curLine + " " + w).trim().length > 70) {
                    elements.push({ type: isFirst ? "bullet_lead" : "bullet_cont", text: curLine });
                    isFirst = false;
                    curLine = w;
                } else {
                    curLine = curLine ? curLine + " " + w : w;
                }
            }
            if (curLine) elements.push({ type: isFirst ? "bullet_lead" : "bullet_cont", text: curLine });
            continue;
        }

        const words = cleaned.split(" ");
        let curLine = "";
        let isFirst = true;
        for (const w of words) {
            const maxLen = isFirst ? 65 : 72;
            if ((curLine + " " + w).trim().length > maxLen) {
                elements.push({ type: isFirst ? "para_first" : "para_cont", text: curLine });
                isFirst = false;
                curLine = w;
            } else {
                curLine = curLine ? curLine + " " + w : w;
            }
        }
        if (curLine) elements.push({ type: isFirst ? "para_first" : "para_cont", text: curLine });
    }

    elements.push({ type: "spacer" });
    elements.push({ type: "divider" });
    if (lang === "id") {
        elements.push({ type: "para_cont", text: "Dihasilkan melalui Tokenomics Copilot (Viem RPC & Gemini AI)" });
        elements.push({ type: "para_cont", text: "Penyangkalan: Laporan audit otomatis ini bukan merupakan nasihat keuangan." });
    } else {
        elements.push({ type: "para_cont", text: "Generated via Tokenomics Copilot (Viem RPC & Gemini AI)" });
        elements.push({ type: "para_cont", text: "Disclaimer: This automated audit report does not constitute financial advice." });
    }

    type PageContent = Array<{ font: "/F1" | "/F2"; size: number; x: number; y: number; text: string }>;
    const pages: PageContent[] = [];
    let currentPage: PageContent = [];
    let currentY = 760;
    const bottomMargin = 75;

    const pushLine = (font: "/F1" | "/F2", size: number, x: number, text: string, lineHeight = 18) => {
        if (currentY - lineHeight < bottomMargin) {
            pages.push(currentPage);
            currentPage = [];
            currentY = 770;
        }
        currentPage.push({ font, size, x, y: currentY, text });
        currentY -= lineHeight;
    };

    for (const el of elements) {
        if (el.type === "header_title") pushLine("/F2", 18, 135, escapePdf(el.text || ""), 24);
        else if (el.type === "header_subtitle") pushLine("/F2", 18, 245, escapePdf(el.text || ""), 26);
        else if (el.type === "header_token") pushLine("/F2", 13, 205, escapePdf(el.text || ""), 22);
        else if (el.type === "meta") pushLine("/F1", 11, 72, escapePdf(el.text || ""), 16);
        else if (el.type === "section") {
            currentY -= 8;
            pushLine("/F2", 12, 72, escapePdf(el.text || ""), 20);
        } else if (el.type === "subheading") {
            currentY -= 4;
            pushLine("/F2", 12, 72, escapePdf(el.text || ""), 18);
        } else if (el.type === "bullet_lead") pushLine("/F1", 12, 72, escapePdf(el.text || ""), 18);
        else if (el.type === "bullet_cont") pushLine("/F1", 12, 80, escapePdf(el.text || ""), 18);
        else if (el.type === "para_first") pushLine("/F1", 12, 105, escapePdf(el.text || ""), 18);
        else if (el.type === "para_cont") pushLine("/F1", 12, 72, escapePdf(el.text || ""), 18);
        else if (el.type === "divider") pushLine("/F1", 10, 72, "---------------------------------------------------------------------------------------------------------", 14);
        else if (el.type === "spacer") currentY -= 6;
    }

    if (currentPage.length > 0) pages.push(currentPage);
    const totalPages = pages.length || 1;

    let pdf = `%PDF-1.4\n`;
    const offsets: number[] = [];

    offsets.push(pdf.length);
    pdf += `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;

    const pageObjRefs = Array.from({ length: totalPages }, (_, i) => `${3 + i * 2} 0 R`).join(" ");
    offsets.push(pdf.length);
    pdf += `2 0 obj\n<< /Type /Pages /Kids [${pageObjRefs}] /Count ${totalPages} >>\nendobj\n`;

    for (let p = 0; p < totalPages; p++) {
        const pageObjNum = 3 + p * 2;
        const contentObjNum = 4 + p * 2;

        offsets.push(pdf.length);
        pdf += `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents ${contentObjNum} 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >> >> >> >>\nendobj\n`;

        let streamText = `BT\n`;
        const pageItems = pages[p] || [];
        for (const item of pageItems) {
            streamText += `${item.font} ${item.size} Tf\n1 0 0 1 ${item.x} ${item.y} Tm\n(${item.text}) Tj\n`;
        }
        streamText += `/F1 10 Tf\n1 0 0 1 285 45 Tm\n(${escapePdf(`- ${p + 1} -`)}) Tj\nET\n`;

        offsets.push(pdf.length);
        pdf += `${contentObjNum} 0 obj\n<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream\nendobj\n`;
    }

    const startXref = pdf.length;
    const totalObjects = 2 + totalPages * 2;
    pdf += `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) {
        pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;

    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tokenomics_Audit_${token.symbol}_${lang.toUpperCase()}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
