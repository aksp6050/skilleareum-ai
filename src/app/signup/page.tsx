"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useT, LangToggle } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";

export default function SignupPage() {
  const { t, lang } = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, lang }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error === "email_taken" ? t("emailTaken") : t("signupFailed"));
        setBusy(false);
        return;
      }
      const login = await signIn("credentials", { email, password, redirect: false });
      if (login?.error) {
        setError(t("signupFailed"));
        setBusy(false);
        return;
      }
      router.push("/onboarding/step-1");
    } catch {
      setError(t("signupFailed"));
      setBusy(false);
    }
  }

  return (
    <main className="hero-gradient flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="absolute right-4 top-4">
        <LangToggle />
      </div>
      <Link href="/" className="mb-6 flex items-center gap-2" aria-label={t("appName")}>
        <Mascot size={56} state="talking" />
        <span className="text-xl font-bold text-cyan-300">{t("appName")}</span>
      </Link>
      <form onSubmit={onSubmit} className="panel w-full max-w-md space-y-4 p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{t("signup")}</h1>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-300">{t("yourName")}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
            aria-label={t("yourName")}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-cyan-500"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-300">{t("email")}</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            aria-label={t("email")}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-cyan-500"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-300">
            {t("password")} <span className="text-xs text-slate-500">({t("password8")})</span>
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            aria-label={t("password")}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-cyan-500"
          />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-rose-950/60 px-4 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn w-full rounded-full bg-cyan-500 py-3 text-lg font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
        >
          {busy ? t("loading") : t("createAccount")}
        </button>
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => setToast(t("forgotStub"))}
            className="compact text-slate-400 hover:text-white"
          >
            {t("forgotPassword")}
          </button>
          <Link href="/" className="text-cyan-300 hover:text-white">
            ← {t("appName")}
          </Link>
        </div>
        {toast && <p className="text-center text-sm text-emerald-300">{toast}</p>}
      </form>
    </main>
  );
}
