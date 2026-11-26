"use client";

// Full-screen chat with Aria — wired to the Mentor Agent's chat action.
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";

type Msg = { role: "user" | "mentor"; content: string };

export function MentorChat({ initialMessages }: { initialMessages: Msg[] }) {
  const { t } = useT();
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/agents/mentor?action=chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const d = await res.json();
      setMessages((m) => [...m, { role: "mentor", content: d.message ?? t("ariaHiccup") }]);
    } catch {
      setMessages((m) => [...m, { role: "mentor", content: t("ariaHiccup") }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-120px)] max-w-2xl flex-col">
      <header className="mb-3 flex items-center gap-3">
        <Mascot size={48} state={busy ? "talking" : "idle"} />
        <h1 className="text-xl font-bold">{t("mentorTitle")}</h1>
      </header>

      <div className="panel flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="flex items-start gap-3">
            <Mascot size={36} />
            <p className="rounded-2xl rounded-tl-sm bg-slate-800/70 px-4 py-3 text-sm text-slate-200">
              {t("mentorEmpty")}
            </p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[80%] rounded-2xl rounded-tr-sm bg-cyan-600/80 px-4 py-3 text-sm text-white">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={i} className="flex items-start gap-3">
              <Mascot size={36} />
              <p className="max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-800/70 px-4 py-3 text-sm text-slate-200">
                {m.content}
              </p>
            </div>
          )
        )}
        {busy && (
          <div className="flex items-start gap-3">
            <Mascot size={36} state="talking" />
            <p className="rounded-2xl rounded-tl-sm bg-slate-800/70 px-4 py-3 text-sm text-slate-400">
              {t("mentorThinking")}
            </p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("mentorPlaceholder")}
          aria-label={t("mentorPlaceholder")}
          className="min-h-[44px] flex-1 rounded-full border border-slate-700 bg-slate-900 px-5 outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label={t("mentorSend")}
          className="btn flex h-11 w-11 items-center justify-center rounded-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
