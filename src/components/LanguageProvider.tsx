"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { translate, type Lang, type StringKey } from "@/lib/i18n";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<Ctx>({
  lang: "en",
  setLang: () => {},
  t: (k) => translate(k, "en"),
});

export function LanguageProvider({
  children,
  initialLang,
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang ?? "en");

  useEffect(() => {
    if (!initialLang) {
      const stored = localStorage.getItem("skill-lang");
      if (stored === "en" || stored === "es") setLangState(stored);
    }
  }, [initialLang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("skill-lang", l);
    // Persist to profile when logged in; harmless 401 otherwise.
    fetch("/api/profile/lang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: l }),
    }).catch(() => {});
  }, []);

  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => translate(key, lang, vars),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useT() {
  return useContext(LanguageContext);
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useContext(LanguageContext);
  return (
    <div
      className={`inline-flex rounded-full border border-cyan-700/50 bg-slate-900/60 p-0.5 text-xs font-bold ${className}`}
      role="group"
      aria-label="Language / Idioma"
    >
      {(["en", "es"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-label={l === "en" ? "English" : "Español"}
          aria-pressed={lang === l}
          className={`min-h-[32px] rounded-full px-3 uppercase transition-colors ${
            lang === l ? "bg-cyan-500 text-slate-950" : "text-cyan-300 hover:text-white"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
