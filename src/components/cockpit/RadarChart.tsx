"use client";

// Pentagonal skill radar on HTML5 canvas — 5 AI domains with live fill.
import { useEffect, useRef } from "react";
import { useT } from "@/components/LanguageProvider";

const DOMAIN_KEYS = ["ml", "nlp", "vision", "tools", "ethics"] as const;

export function RadarChart({ skills, size = 240 }: { skills: Record<string, number>; size?: number }) {
  const { t } = useT();
  const ref = useRef<HTMLCanvasElement>(null);

  const labels = [t("domainMl"), t("domainNlp"), t("domainVision"), t("domainTools"), t("domainEthics")];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 34;
    const n = DOMAIN_KEYS.length;
    const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

    // grid rings
    ctx.strokeStyle = "rgba(34,211,238,0.18)";
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const r = (radius * ring) / 4;
        const x = cx + r * Math.cos(angle(i));
        const y = cy + r * Math.sin(angle(i));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // spokes
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + radius * Math.cos(angle(i)), cy + radius * Math.sin(angle(i)));
      ctx.stroke();
    }

    // data polygon
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const v = Math.max(0, Math.min(100, skills[DOMAIN_KEYS[i % n]] ?? 0)) / 100;
      const x = cx + radius * v * Math.cos(angle(i));
      const y = cy + radius * v * Math.sin(angle(i));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(74,222,128,0.25)";
    ctx.fill();
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.stroke();

    // labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < n; i++) {
      const x = cx + (radius + 20) * Math.cos(angle(i));
      const y = cy + (radius + 20) * Math.sin(angle(i));
      ctx.fillText(labels[i], x, y + 3);
    }
  }, [skills, size, labels]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      role="img"
      aria-label={labels.map((l, i) => `${l}: ${skills[DOMAIN_KEYS[i]] ?? 0}%`).join(", ")}
    />
  );
}
