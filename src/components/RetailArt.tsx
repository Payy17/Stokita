import type { Category } from "@prisma/client";

export function RescueBag3D({ className = "w-64 h-64" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-label="Tas belanja ritel Stokita">
      <defs>
        <linearGradient id="bagFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#159259" />
          <stop offset="55%" stopColor="#066839" />
          <stop offset="100%" stopColor="#0a1a13" />
        </linearGradient>
        <linearGradient id="bagSide" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1a13" />
          <stop offset="100%" stopColor="#064e2b" />
        </linearGradient>
        <linearGradient id="cartonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="60%" stopColor="#dfb15b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="bottleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="55%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#11221a" floodOpacity="0.28" />
        </filter>
      </defs>

      <ellipse cx="130" cy="226" rx="76" ry="14" fill="#11221a" opacity="0.2" />

      <g filter="url(#softShadow)">
        <path
          d="M90 82C90 50 108 38 130 38C152 38 170 50 170 82"
          fill="none"
          stroke="#064e2b"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <rect x="74" y="48" width="38" height="48" rx="6" transform="rotate(-10 93 72)" fill="url(#cartonGrad)" />
        <rect x="82" y="56" width="22" height="10" rx="3" transform="rotate(-10 93 72)" fill="#fffbeb" opacity="0.7" />
        <rect x="122" y="44" width="34" height="52" rx="10" fill="url(#bottleGrad)" />
        <rect x="131" y="36" width="16" height="10" rx="3" fill="#fed7aa" />
        <circle cx="174" cy="78" r="18" fill="#4fb281" />
        <circle cx="169" cy="72" r="7" fill="#e6f2ec" opacity="0.7" />

        <path
          d="M54 96Q54 84 66 84H182Q194 84 194 96L186 204Q185 216 173 216H75Q63 216 62 204Z"
          fill="url(#bagFront)"
        />
        <path
          d="M188 86L208 98L199 200Q198 210 184 214L192 98Z"
          fill="url(#bagSide)"
        />

        <path
          d="M66 90H182"
          stroke="#cbe6d8"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.6"
        />

        <circle cx="124" cy="148" r="28" fill="#ffffff" opacity="0.16" />
        <path
          d="M108 140H140L136 162H112L108 140ZM116 140V135C116 131 119 128 124 128C129 128 132 131 132 135V140"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="124"
          y="192"
          textAnchor="middle"
          fill="#fcfbf9"
          fontSize="13"
          fontWeight="800"
          letterSpacing="2.4"
        >
          STOKITA
        </text>
      </g>
    </svg>
  );
}

export function StockBox3D({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="32,8 54,20 32,32 10,20" fill="#4fb281" />
      <polygon points="10,20 32,32 32,56 10,44" fill="#066839" />
      <polygon points="54,20 32,32 32,56 54,44" fill="#0d7c49" />
      <path d="M22 14L42 26" stroke="#fcfbf9" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function MiniCoin3D({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="#b45309" />
      <circle cx="32" cy="30" r="22" fill="#dfb15b" />
      <circle cx="32" cy="30" r="15" fill="none" stroke="#fef9c3" strokeWidth="2.5" opacity="0.8" />
      <path d="M24 31L30 37L41 24" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MiniFlame3D({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M34 8C34 20 20 24 20 38C20 48 26 56 34 56C44 56 50 48 50 38C50 28 42 22 40 16C38 22 36 22 34 8Z"
        fill="#c2410c"
      />
      <path
        d="M33 30C33 36 28 38 28 44C28 48 31 51 35 51C39 51 42 48 42 44C42 38 37 36 33 30Z"
        fill="#fef08a"
      />
    </svg>
  );
}

type VisualSpec = {
  bg: string;
  accent: string;
  secondary: string;
  shape: "pouch" | "sack" | "tin" | "box" | "carton" | "bottle" | "jar" | "jug" | "tissue";
  tag: string;
};

function resolveVisual(name: string, category: Category): VisualSpec {
  const n = name.toLowerCase();
  if (n.includes("minyak")) return { bg: "#f8f1dd", accent: "#d99124", secondary: "#f5cf76", shape: "pouch", tag: "1L" };
  if (n.includes("beras")) return { bg: "#eef3ec", accent: "#2f6b47", secondary: "#d8c7a3", shape: "sack", tag: "5KG" };
  if (n.includes("kopi")) return { bg: "#efe9e2", accent: "#4b2e1e", secondary: "#c79a6b", shape: "pouch", tag: "200G" };
  if (n.includes("gula")) return { bg: "#f2f4f7", accent: "#3b6e8c", secondary: "#d4e4ed", shape: "sack", tag: "1KG" };
  if (n.includes("biskuit")) return { bg: "#f7ebe4", accent: "#b85d34", secondary: "#e8b48c", shape: "tin", tag: "350G" };
  if (n.includes("sereal")) return { bg: "#f9f1de", accent: "#c97b1e", secondary: "#f3c76b", shape: "box", tag: "300G" };
  if (n.includes("mie")) return { bg: "#f8eae6", accent: "#b83b2b", secondary: "#f0b86e", shape: "box", tag: "5 PACK" };
  if (n.includes("kacang")) return { bg: "#f4ede2", accent: "#8c5a2b", secondary: "#dfc096", shape: "jar", tag: "250G" };
  if (n.includes("susu") || n.includes("uht")) return { bg: "#e8f2ee", accent: "#066839", secondary: "#b7dec9", shape: "carton", tag: "1L" };
  if (n.includes("teh")) return { bg: "#f3efe2", accent: "#7c5c22", secondary: "#d6b872", shape: "bottle", tag: "450ML" };
  if (n.includes("yogurt")) return { bg: "#f7e9ef", accent: "#a83862", secondary: "#e8adc3", shape: "bottle", tag: "250ML" };
  if (n.includes("cokelat") || n.includes("malt")) return { bg: "#efe8e2", accent: "#6b3e26", secondary: "#d4a684", shape: "bottle", tag: "240ML" };
  if (n.includes("deterjen")) return { bg: "#e6f0f5", accent: "#1e5f8a", secondary: "#9ec9e3", shape: "jug", tag: "800ML" };
  if (n.includes("sabun")) return { bg: "#e9f4ec", accent: "#1f7a4c", secondary: "#a3dbb8", shape: "pouch", tag: "750ML" };
  if (n.includes("tisu")) return { bg: "#eef2f0", accent: "#3f6e5b", secondary: "#c5dcd1", shape: "tissue", tag: "250 SH" };
  if (n.includes("lantai") || n.includes("pembersih")) return { bg: "#e8f3ef", accent: "#0f6e53", secondary: "#9ed4c2", shape: "jug", tag: "780ML" };

  if (category === "KEBUTUHAN_HARIAN") return { bg: "#f3efe6", accent: "#2f6b47", secondary: "#d6c5a3", shape: "sack", tag: "HARIAN" };
  if (category === "MAKANAN_KEMASAN") return { bg: "#f7ede6", accent: "#b85d34", secondary: "#e8be9e", shape: "box", tag: "SNACK" };
  if (category === "MINUMAN_DAIRY") return { bg: "#e8f2ee", accent: "#066839", secondary: "#b2dcc5", shape: "carton", tag: "MINUMAN" };
  return { bg: "#e8f1f3", accent: "#1f5f7a", secondary: "#aed1df", shape: "jug", tag: "RUMAH" };
}

export function ProductVisual({
  name,
  category,
  className = "w-full h-full",
}: {
  name: string;
  category: Category;
  className?: string;
}) {
  const v = resolveVisual(name, category);
  return (
    <svg
      viewBox="0 0 320 220"
      className={className}
      role="img"
      aria-label={`Ilustrasi kemasan ${name}`}
    >
      <rect width="320" height="220" fill={v.bg} />
      <circle cx="268" cy="40" r="64" fill={v.secondary} opacity="0.32" />
      <ellipse cx="160" cy="186" rx="64" ry="10" fill="#11221a" opacity="0.12" />

      {v.shape === "pouch" && (
        <g>
          <path d="M114 48H206L214 172C214 178 209 182 203 182H117C111 182 106 178 106 172L114 48Z" fill={v.accent} />
          <rect x="136" y="38" width="48" height="12" rx="4" fill={v.secondary} />
          <rect x="122" y="88" width="76" height="54" rx="10" fill="#fcfbf9" opacity="0.92" />
          <rect x="134" y="102" width="52" height="8" rx="4" fill={v.accent} opacity="0.85" />
          <rect x="142" y="118" width="36" height="6" rx="3" fill={v.secondary} />
        </g>
      )}

      {v.shape === "sack" && (
        <g>
          <path d="M118 46H202L214 166C215 176 208 182 198 182H122C112 182 105 176 106 166L118 46Z" fill={v.accent} />
          <path d="M116 46L134 34H186L204 46Z" fill={v.secondary} />
          <circle cx="160" cy="116" r="30" fill="#fcfbf9" opacity="0.92" />
          <path d="M160 98C168 108 168 124 160 134C152 124 152 108 160 98Z" fill={v.accent} />
        </g>
      )}

      {v.shape === "tin" && (
        <g>
          <rect x="94" y="76" width="132" height="102" rx="14" fill={v.accent} />
          <rect x="88" y="64" width="144" height="20" rx="8" fill={v.secondary} />
          <circle cx="160" cy="130" r="28" fill="#fcfbf9" opacity="0.92" />
          <circle cx="160" cy="130" r="16" fill={v.secondary} />
          <circle cx="154" cy="126" r="2.5" fill={v.accent} />
          <circle cx="166" cy="128" r="2.5" fill={v.accent} />
          <circle cx="159" cy="136" r="2.5" fill={v.accent} />
        </g>
      )}

      {v.shape === "box" && (
        <g>
          <rect x="108" y="42" width="104" height="140" rx="10" fill={v.accent} />
          <rect x="120" y="62" width="80" height="72" rx="8" fill="#fcfbf9" opacity="0.92" />
          <circle cx="160" cy="98" r="20" fill={v.secondary} />
          <rect x="132" y="148" width="56" height="8" rx="4" fill={v.secondary} />
        </g>
      )}

      {v.shape === "jar" && (
        <g>
          <rect x="116" y="64" width="88" height="118" rx="22" fill={v.accent} />
          <rect x="124" y="46" width="72" height="20" rx="6" fill={v.secondary} />
          <rect x="124" y="96" width="72" height="52" rx="8" fill="#fcfbf9" opacity="0.92" />
          <rect x="138" y="112" width="44" height="8" rx="4" fill={v.accent} />
          <rect x="144" y="126" width="32" height="6" rx="3" fill={v.secondary} />
        </g>
      )}

      {v.shape === "carton" && (
        <g>
          <polygon points="120,66 160,38 200,66" fill={v.secondary} />
          <rect x="120" y="66" width="80" height="116" rx="8" fill={v.accent} />
          <rect x="130" y="92" width="60" height="58" rx="8" fill="#fcfbf9" opacity="0.94" />
          <path d="M160 104C169 116 172 124 172 130C172 137 166.6 142 160 142C153.4 142 148 137 148 130C148 124 151 116 160 104Z" fill={v.accent} />
        </g>
      )}

      {v.shape === "bottle" && (
        <g>
          <rect x="144" y="34" width="32" height="14" rx="4" fill={v.secondary} />
          <path d="M142 48H178L192 84V172C192 178 187 182 181 182H139C133 182 128 178 128 172V84L142 48Z" fill={v.accent} />
          <rect x="128" y="100" width="64" height="48" fill="#fcfbf9" opacity="0.92" />
          <rect x="140" y="114" width="40" height="8" rx="4" fill={v.accent} />
          <rect x="146" y="128" width="28" height="6" rx="3" fill={v.secondary} />
        </g>
      )}

      {v.shape === "jug" && (
        <g>
          <rect x="140" y="36" width="34" height="14" rx="4" fill={v.secondary} />
          <path d="M126 52H188C202 52 212 64 212 80V172C212 178 207 182 201 182H119C113 182 108 178 108 172V74C108 62 116 52 126 52Z" fill={v.accent} />
          <rect x="180" y="74" width="18" height="42" rx="9" fill={v.bg} />
          <rect x="118" y="106" width="54" height="50" rx="8" fill="#fcfbf9" opacity="0.92" />
          <circle cx="145" cy="131" r="14" fill={v.secondary} />
        </g>
      )}

      {v.shape === "tissue" && (
        <g>
          <path d="M140 84C144 54 156 46 164 60C172 46 184 56 186 84Z" fill="#fcfbf9" />
          <rect x="88" y="84" width="144" height="96" rx="14" fill={v.accent} />
          <rect x="134" y="84" width="52" height="10" rx="5" fill={v.secondary} />
          <rect x="112" y="114" width="96" height="40" rx="8" fill="#fcfbf9" opacity="0.92" />
          <rect x="128" y="128" width="64" height="8" rx="4" fill={v.accent} />
        </g>
      )}

      <rect x="16" y="178" width="64" height="24" rx="12" fill="#fcfbf9" opacity="0.88" />
      <text
        x="48"
        y="194"
        textAnchor="middle"
        fill="#11221a"
        fontSize="10"
        fontWeight="700"
        letterSpacing="0.8"
      >
        {v.tag}
      </text>
    </svg>
  );
}
