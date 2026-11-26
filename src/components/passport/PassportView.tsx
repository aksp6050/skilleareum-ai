"use client";

// The Career Passport credential card: identity, skill radar, badge wall,
// tool portfolio, blockchain verification, share + print.
import { useState } from "react";
import { Share2, Printer, ShieldCheck } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { RadarChart } from "@/components/cockpit/RadarChart";
import { Mascot } from "@/components/mascot/Mascot";

export type PassportBadge = {
  id: string;
  name: string;
  nameEs: string;
  icon: string;
  criterion: string;
  criterionEs: string;
  xp: number;
  earnedAt: string | null;
};

export function PassportView({
  name,
  programType,
  archetype,
  currentDay,
  completedAt,
  passportHash,
  publicId,
  skills,
  badges,
  tools,
  readOnly = false,
}: {
  name: string;
  programType: string;
  archetype: { en: string; es: string } | null;
  currentDay: number;
  completedAt: string | null;
  passportHash: string | null;
  publicId: string | null;
  skills: Record<string, number>;
  badges: PassportBadge[];
  tools: { name: string; category: string; mastery: number }[];
  readOnly?: boolean;
}) {
  const { t, lang } = useT();
  const [showChainModal, setShowChainModal] = useState(false);
  const [toast, setToast] = useState("");
  const [openBadge, setOpenBadge] = useState<PassportBadge | null>(null);

  const hash = passportHash ?? "0x7a3f9c2e41d8b5a6f0e3c7d2918a4b6c5e2f81d3a9c0b7e4f6a2d8c1b3e5f7a9";

  async function share() {
    const url = `${location.origin}/passport/${publicId ?? ""}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast(t("shareCopied"));
      setTimeout(() => setToast(""), 3000);
    } catch {
      setToast(url);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Identity card */}
      <section className="panel relative overflow-hidden p-6">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-cyan-500/10 blur-2xl" aria-hidden />
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 text-4xl font-extrabold text-slate-950">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold">{name}</h1>
            <p className="font-semibold text-cyan-300">
              {programType === "genesis" ? t("genesisTitle") : t("apprenticeTitle")}
            </p>
            {archetype && <p className="text-sm text-slate-400">{lang === "es" ? archetype.es : archetype.en}</p>}
            <p className="mt-1 text-xs text-slate-500">
              {completedAt
                ? t("passportCompleted", { date: new Date(completedAt).toLocaleDateString() })
                : t("passportInProgress", { n: currentDay })}
            </p>
          </div>
          {!readOnly && (
            <div className="flex gap-2 sm:ml-auto">
              <button
                onClick={share}
                aria-label={t("sharePassport")}
                title={t("sharePassport")}
                className="btn flex items-center gap-2 rounded-full border border-cyan-700 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-950"
              >
                <Share2 className="h-4 w-4" aria-hidden /> {t("sharePassport")}
              </button>
              <button
                onClick={() => window.print()}
                aria-label={t("downloadPdf")}
                title={t("downloadPdf")}
                className="btn flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </div>
        {toast && <p className="mt-3 text-center text-sm text-emerald-300">{toast}</p>}
      </section>

      {/* Skill map */}
      <section className="panel flex flex-col items-center p-6">
        <h2 className="mb-2 self-start text-lg font-bold">{t("skillMap")}</h2>
        <RadarChart skills={skills} size={280} />
      </section>

      {/* Badge wall */}
      <section className="panel p-6">
        <h2 className="mb-4 text-lg font-bold">{t("badgeWall")}</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {badges.map((b) => {
            const earned = !!b.earnedAt;
            return (
              <button
                key={b.id}
                onClick={() => setOpenBadge(b)}
                aria-label={`${lang === "es" ? b.nameEs : b.name}${earned ? "" : " — " + t("lockedBadge")}`}
                className={`panel flex flex-col items-center gap-1 p-3 text-center transition-transform hover:-translate-y-0.5 ${
                  earned ? "border-emerald-700" : "opacity-40 grayscale"
                }`}
              >
                <span className="text-3xl" aria-hidden>{b.icon}</span>
                <span className="text-[11px] font-semibold leading-tight">{lang === "es" ? b.nameEs : b.name}</span>
                <span className="text-[10px] text-slate-500">+{b.xp} XP</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tool portfolio */}
      <section className="panel p-6">
        <h2 className="mb-4 text-lg font-bold">{t("toolPortfolio")}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tools.map((tool) => (
            <div key={tool.name} className="rounded-xl border border-slate-800 p-3">
              <p className="truncate text-sm font-semibold">{tool.name}</p>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${tool.mastery}%` }} />
                </div>
                <span className="text-xs text-slate-400">{tool.mastery}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Blockchain verification */}
      <section className="panel p-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden /> {t("blockchainVerification")}
        </h2>
        <p className="mb-1 break-all rounded-lg bg-slate-900 p-3 font-mono text-xs text-cyan-300">{hash}</p>
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-300">
            {t("issuedByD5Art")}
          </span>
          <button
            onClick={() => setShowChainModal(true)}
            className="compact text-sm text-cyan-300 underline hover:text-white"
          >
            {t("verifyOnChain")}
          </button>
        </div>
      </section>

      {/* Chain modal */}
      {showChainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true">
          <div className="panel flex max-w-sm flex-col items-center gap-4 p-6 text-center">
            <Mascot size={72} state="talking" />
            <p className="text-sm text-slate-300">{t("blockchainSoon")}</p>
            <button
              onClick={() => setShowChainModal(false)}
              className="btn rounded-full bg-cyan-500 px-8 py-2 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {t("close")}
            </button>
          </div>
        </div>
      )}

      {/* Badge detail modal */}
      {openBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true">
          <div className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center">
            <span className="text-6xl" aria-hidden>{openBadge.icon}</span>
            <h3 className="text-lg font-bold">{lang === "es" ? openBadge.nameEs : openBadge.name}</h3>
            <p className="text-sm text-slate-300">{lang === "es" ? openBadge.criterionEs : openBadge.criterion}</p>
            <p className="text-xs text-slate-500">
              {openBadge.earnedAt
                ? t("earnedOn", { date: new Date(openBadge.earnedAt).toLocaleDateString() })
                : t("lockedBadge")}
            </p>
            <p className="text-sm font-bold text-yellow-300">+{openBadge.xp} XP</p>
            <button
              onClick={() => setOpenBadge(null)}
              className="btn rounded-full bg-cyan-500 px-8 py-2 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {t("close")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
