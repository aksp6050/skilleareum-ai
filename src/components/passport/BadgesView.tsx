"use client";

// All 9 badges with their unlock criteria in plain language.
import Link from "next/link";
import { useT } from "@/components/LanguageProvider";

export function BadgesView({
  badges,
}: {
  badges: {
    id: string; name: string; nameEs: string; icon: string;
    criterion: string; criterionEs: string; xp: number;
    earnedAt: string | null; message: string;
  }[];
}) {
  const { t, lang } = useT();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("badgeWall")}</h1>
        <Link href="/career-passport" className="text-sm text-cyan-300 hover:text-white">
          ← {t("passportTitle")}
        </Link>
      </header>
      <div className="space-y-3">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`panel flex items-start gap-4 p-4 ${b.earnedAt ? "border-emerald-700" : "opacity-60"}`}
          >
            <span className={`text-4xl ${b.earnedAt ? "" : "grayscale"}`} aria-hidden>
              {b.icon}
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">{lang === "es" ? b.nameEs : b.name}</h2>
                <span className="text-sm font-bold text-yellow-300">+{b.xp} XP</span>
              </div>
              <p className="text-sm text-slate-300">{lang === "es" ? b.criterionEs : b.criterion}</p>
              {b.earnedAt ? (
                <p className="mt-1 text-xs text-emerald-300">
                  ✅ {t("earnedOn", { date: new Date(b.earnedAt).toLocaleDateString() })}
                  {b.message && <span className="text-slate-400"> — {b.message}</span>}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">🔒 {t("lockedBadge")}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
