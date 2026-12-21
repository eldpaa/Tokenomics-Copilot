type Section = {
  title: string;
  badge: string;
  lines: string[];
};

function getSectionMeta(title: string): { badge: string; cleanTitle: string } {
  const upper = title.toUpperCase();
  const cleanTitle = title.replace(/^[IVXLC]+\.\s*/, "").replace(/[*#_`]/g, "").trim();

  if (upper.includes("EXECUTIVE SUMMARY")) return { badge: "SUMMARY", cleanTitle };
  if (upper.includes("INFRASTRUCTURE") || upper.includes("INFRASTRUKTUR")) return { badge: "INFRASTRUCTURE", cleanTitle };
  if (upper.includes("FUNDAMENTAL") || upper.includes("ENTITAS")) return { badge: "FUNDAMENTALS", cleanTitle };
  if (upper.includes("TOKENOMICS") || upper.includes("BEDAH TOKENOMICS")) return { badge: "TOKENOMICS", cleanTitle };
  if (upper.includes("VERDICT") || upper.includes("KESIMPULAN")) return { badge: "FINAL VERDICT", cleanTitle };

  return { badge: "ANALYSIS", cleanTitle: cleanTitle || "Audit Section" };
}

function renderAuditLine(line: string, idx: number) {
  if (/^\d+\.\s/.test(line)) {
    const colonIndex = line.indexOf(":");
    if (colonIndex !== -1) {
      const label = line.substring(0, colonIndex + 1);
      const rest = line.substring(colonIndex + 1);
      return (
        <p key={idx} className="text-[#A1A1AA] mt-3 first:mt-0 text-left leading-relaxed tabular-nums">
          <span className="font-semibold text-[#F4F4F5]">{label}</span>
          {rest}
        </p>
      );
    }
    return (
      <p key={idx} className="font-semibold text-[#F4F4F5] mt-3 first:mt-0 text-left leading-relaxed tabular-nums">
        {line}
      </p>
    );
  }

  if (/^[A-Z\s&:]{10,}$/.test(line) && line.length > 5 && !line.startsWith("-")) {
    return (
      <p key={idx} className="font-semibold text-[#F4F4F5] mt-3 first:mt-0 tracking-wide text-left leading-relaxed">
        {line}
      </p>
    );
  }

  if (/^\s*[-*]\s+/.test(line)) {
    const normalized = line.replace(/^\s*[-*]\s+/, "");
    const bracketMatch = normalized.match(/^\[(.*?)\]\s*(.*)/);
    if (bracketMatch) {
      return (
        <div key={idx} className="mt-2.5 first:mt-0 flex flex-col items-start gap-1">
          <span className="inline-block px-2 py-0.5 bg-[#242426] text-[#F4F4F5] border border-white/[0.08] rounded text-[10px] uppercase tracking-wider">
            {bracketMatch[1]}
          </span>
          <p className="text-[#A1A1AA] text-left leading-relaxed tabular-nums">{bracketMatch[2]}</p>
        </div>
      );
    }

    const colonIndex = normalized.indexOf(":");
    if (colonIndex !== -1 && colonIndex < 48) {
      const label = normalized.substring(0, colonIndex + 1);
      const rest = normalized.substring(colonIndex + 1);
      return (
        <p key={idx} className="text-[#A1A1AA] text-left leading-relaxed pl-3 border-l border-white/[0.08] tabular-nums">
          <span className="font-medium text-[#F4F4F5]">{label}</span>
          {rest}
        </p>
      );
    }

    return (
      <p key={idx} className="text-[#A1A1AA] text-left leading-relaxed pl-3 border-l border-white/[0.08] tabular-nums">
        {normalized}
      </p>
    );
  }

  return (
    <p key={idx} className="text-[#A1A1AA] text-left leading-relaxed tabular-nums">
      {line}
    </p>
  );
}

export function FormattedAuditText({ text }: { text: string }) {
  const cleanedText = text.replace(/^(\s*={3,}\s*)+/, "").trim();
  const rawLines = cleanedText.split("\n");

  const sections: Section[] = [];
  let currentSection: Section = { title: "EXECUTIVE SUMMARY", badge: "SUMMARY", lines: [] };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line || /^={3,}$/.test(line) || /^-{3,}$/.test(line)) continue;
    if (line.toUpperCase().startsWith("EXECUTIVE SUMMARY: AUDIT REPORT")) continue;

    if (/^[IVXLC]+\.\s/.test(line) || /^FINAL VERDICT/i.test(line)) {
      if (currentSection.lines.length > 0) {
        sections.push(currentSection);
      }
      const meta = getSectionMeta(line);
      currentSection = { title: meta.cleanTitle, badge: meta.badge, lines: [] };
    } else {
      currentSection.lines.push(line);
    }
  }

  if (currentSection.lines.length > 0) {
    sections.push(currentSection);
  }

  if (sections.length === 0 && cleanedText) {
    sections.push({
      title: "Executive Audit Analysis",
      badge: "SUMMARY",
      lines: rawLines.map((l) => l.trim()).filter((l) => l && !/^={3,}$/.test(l)),
    });
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {sections.map((section, idx) => {
        const isWide =
          section.badge === "FINAL VERDICT" ||
          section.lines.length >= 6 ||
          (sections.length % 2 === 1 && idx === sections.length - 1);

        return (
          <section
            key={idx}
            className={`min-w-0 overflow-hidden p-4 sm:p-5 rounded-xl bg-[#1A1A1C] border border-white/[0.08] flex flex-col gap-3 ${
              isWide ? "md:col-span-2" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
              <h3 className="min-w-0 text-xs sm:text-sm font-semibold text-[#F4F4F5] tracking-tight text-left break-words">
                {section.title}
              </h3>
              <span className="px-2 py-0.5 rounded bg-[#242426] border border-white/[0.08] text-[10px] text-[#A1A1AA] whitespace-nowrap shrink-0">
                {section.badge}
              </span>
            </div>

            <div className="min-w-0 space-y-2 text-xs sm:text-sm break-words [overflow-wrap:anywhere]">
              {section.lines.map((line, i) => renderAuditLine(line, i))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
