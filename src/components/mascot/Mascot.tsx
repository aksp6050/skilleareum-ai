"use client";

// Aria — the Skilleareum robot mascot. Blue body, green accents, glowing eyes,
// "ai" on the chest. States: idle (bob), talking (mouth pulses), celebrating
// (arms up + sparkles). Respects prefers-reduced-motion via CSS.

export type MascotState = "idle" | "talking" | "celebrating";

export function Mascot({
  state = "idle",
  size = 96,
  className = "",
}: {
  state?: MascotState;
  size?: number;
  className?: string;
}) {
  const celebrating = state === "celebrating";
  return (
    <div
      className={`mascot mascot-${state} ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Aria, your AI guide"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        {/* antenna */}
        <line x1="60" y1="14" x2="60" y2="24" stroke="#67e8f9" strokeWidth="3" />
        <circle cx="60" cy="11" r="4" fill="#22d3ee">
          <animate attributeName="opacity" values="1;0.4;1" dur="2s" repeatCount="indefinite" />
        </circle>
        {/* arms */}
        <g className="mascot-arm-left" style={{ transformOrigin: "38px 66px" }}>
          <rect x="22" y="60" width="18" height="8" rx="4" fill="#0ea5e9" transform={celebrating ? "rotate(-60 40 64)" : "rotate(15 40 64)"} />
          <circle cx={celebrating ? 22 : 21} cy={celebrating ? 38 : 70} r="6" fill="#4ade80" />
        </g>
        <g className="mascot-arm-right" style={{ transformOrigin: "82px 66px" }}>
          <rect x="80" y="60" width="18" height="8" rx="4" fill="#0ea5e9" transform={celebrating ? "rotate(60 80 64)" : "rotate(-15 80 64)"} />
          <circle cx={celebrating ? 98 : 99} cy={celebrating ? 38 : 70} r="6" fill="#4ade80" />
        </g>
        {/* body */}
        <rect x="38" y="58" width="44" height="34" rx="12" fill="#0c4a6e" stroke="#22d3ee" strokeWidth="2" />
        <text x="60" y="80" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#4ade80" fontFamily="monospace">
          ai
        </text>
        {/* head */}
        <rect x="32" y="24" width="56" height="38" rx="16" fill="#075985" stroke="#22d3ee" strokeWidth="2" />
        <rect x="38" y="30" width="44" height="26" rx="10" fill="#0f172a" />
        {/* eyes */}
        <circle className="mascot-eye" cx="50" cy="42" r="5" fill="#67e8f9" />
        <circle className="mascot-eye" cx="70" cy="42" r="5" fill="#67e8f9" />
        {/* mouth */}
        <path
          className="mascot-mouth"
          d={celebrating ? "M 52 50 Q 60 56 68 50" : "M 53 50 Q 60 53 67 50"}
          stroke="#4ade80"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        {/* ears */}
        <ellipse cx="30" cy="42" rx="5" ry="8" fill="#4ade80" opacity="0.9" />
        <ellipse cx="90" cy="42" rx="5" ry="8" fill="#4ade80" opacity="0.9" />
        {/* base */}
        <path d="M 46 92 L 74 92 L 68 104 L 52 104 Z" fill="#0c4a6e" stroke="#22d3ee" strokeWidth="1.5" />
        {/* sparkles when celebrating */}
        {celebrating && (
          <g>
            {[
              [18, 20], [100, 16], [12, 80], [108, 78], [60, 4],
            ].map(([x, y], i) => (
              <text key={i} x={x} y={y} fontSize="10" fill="#facc15" className="mascot-sparkle" style={{ animationDelay: `${i * 0.15}s` }}>
                ✦
              </text>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
