"use client";

// One-click demo: resets and signs in the demo learner (Juan Ramirez, Day 22,
// accelerated route, 4 badges) and lands on the dashboard.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";

export default function DemoPage() {
  const { t } = useT();
  const router = useRouter();
  const [error, setError] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const reset = await fetch("/api/demo/reset", { method: "POST" });
        if (!reset.ok) throw new Error("demo reset failed");
        const res = await signIn("credentials", {
          email: "juan@demo.skilleareum.ai",
          password: "demo-learner",
          redirect: false,
        });
        if (res?.error) throw new Error(res.error);
        router.push("/dashboard");
      } catch {
        setError(true);
      }
    })();
  }, [router]);

  return (
    <main className="hero-gradient flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <Mascot size={120} state={error ? "idle" : "talking"} />
      {error ? (
        <>
          <p className="text-slate-200">{t("ariaHiccup")}</p>
          <button
            onClick={() => location.reload()}
            className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400"
          >
            {t("retry")}
          </button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">{t("demoMode")}</h1>
          <p className="text-slate-300">{t("loading")}</p>
        </>
      )}
    </main>
  );
}
