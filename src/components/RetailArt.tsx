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

        <path d="M66 90H182" stroke="#cbe6d8" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <circle cx="124" cy="148" r="28" fill="#ffffff" opacity="0.16" />
        <path
          d="M108 140H140L136 162H112L108 140ZM116 140V135C116 131 119 128 124 128C129 128 132 131 132 135V140"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="124" y="192" textAnchor="middle" fill="#fcfbf9" fontSize="13" fontWeight="800" letterSpacing="2.4">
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
  accentDark: string;
  secondary: string;
  shape: "pouch" | "sack" | "tin" | "box" | "carton" | "bottle" | "jar" | "jug" | "tissue";
  tag: string;
};

function resolveVisual(name: string, category: Category): VisualSpec {
  const n = name.toLowerCase();
  if (n.includes("minyak")) return { bg: "#f7f3ec", accent: "#d99226", accentDark: "#a86b12", secondary: "#f5d487", shape: "pouch", tag: "1L" };
  if (n.includes("beras")) return { bg: "#f3f4ef", accent: "#2c6443", accentDark: "#1c432c", secondary: "#dfd0b4", shape: "sack", tag: "5KG" };
  if (n.includes("kopi")) return { bg: "#f5f0ea", accent: "#4e3121", accentDark: "#331e13", secondary: "#cfa376", shape: "pouch", tag: "200G" };
  if (n.includes("gula")) return { bg: "#f3f5f7", accent: "#396a88", accentDark: "#24475e", secondary: "#cde0ec", shape: "sack", tag: "1KG" };
  if (n.includes("biskuit")) return { bg: "#f7f1ec", accent: "#b84a24", accentDark: "#873315", secondary: "#ecc19d", shape: "tin", tag: "350G" };
  if (n.includes("sereal")) return { bg: "#f7f2e8", accent: "#c77a1e", accentDark: "#96580f", secondary: "#f3cb78", shape: "box", tag: "300G" };
  if (n.includes("mie")) return { bg: "#f7efec", accent: "#b33829", accentDark: "#802318", secondary: "#f0be7a", shape: "box", tag: "5 PACK" };
  if (n.includes("kacang")) return { bg: "#f5f0e8", accent: "#8c5929", accentDark: "#613c19", secondary: "#e3c69d", shape: "jar", tag: "250G" };
  if (n.includes("susu") || n.includes("uht")) return { bg: "#eff4f1", accent: "#066839", accentDark: "#044726", secondary: "#bde0cd", shape: "carton", tag: "1L" };
  if (n.includes("teh")) return { bg: "#f5f1e7", accent: "#7c5b21", accentDark: "#543c12", secondary: "#dcc07f", shape: "bottle", tag: "450ML" };
  if (n.includes("yogurt")) return { bg: "#f7eff2", accent: "#a63860", accentDark: "#782443", secondary: "#ebb5c9", shape: "bottle", tag: "250ML" };
  if (n.includes("cokelat") || n.includes("malt")) return { bg: "#f4eee8", accent: "#6b3e26", accentDark: "#472716", secondary: "#d9b090", shape: "bottle", tag: "240ML" };
  if (n.includes("deterjen")) return { bg: "#eef3f6", accent: "#1e5d86", accentDark: "#123e5c", secondary: "#a6cfe6", shape: "jug", tag: "800ML" };
  if (n.includes("sabun")) return { bg: "#eff5f1", accent: "#1e784b", accentDark: "#125232", secondary: "#a8deb9", shape: "pouch", tag: "750ML" };
  if (n.includes("tisu")) return { bg: "#f1f4f2", accent: "#3d6b58", accentDark: "#26473a", secondary: "#c8dfd4", shape: "tissue", tag: "250 SH" };
  if (n.includes("lantai") || n.includes("pembersih")) return { bg: "#eef4f2", accent: "#0f6b51", accentDark: "#094735", secondary: "#a5d8c7", shape: "jug", tag: "780ML" };

  if (category === "KEBUTUHAN_HARIAN") return { bg: "#f5f1ea", accent: "#2c6443", accentDark: "#1c432c", secondary: "#d9c8a9", shape: "sack", tag: "HARIAN" };
  if (category === "MAKANAN_KEMASAN") return { bg: "#f7f1ec", accent: "#b84a24", accentDark: "#873315", secondary: "#ecc19d", shape: "box", tag: "SNACK" };
  if (category === "MINUMAN_DAIRY") return { bg: "#eff4f1", accent: "#066839", accentDark: "#044726", secondary: "#bde0cd", shape: "carton", tag: "MINUMAN" };
  return { bg: "#eef3f5", accent: "#1e5d86", accentDark: "#123e5c", secondary: "#b2d3e3", shape: "jug", tag: "RUMAH" };
}

export function ProductVisual({
  name,
  category,
  compact = false,
  className = "w-full h-full",
}: {
  name: string;
  category: Category;
  compact?: boolean;
  className?: string;
}) {
  const v = resolveVisual(name, category);
  const gradId = `pv-${v.shape}-${v.tag.replace(/\s+/g, "")}`;
  const frameBg = compact ? "#efeae0" : v.bg;
  return (
    <svg
      viewBox="0 0 320 220"
      className={className}
      role="img"
      aria-label={`Ilustrasi kemasan ${name}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={v.accent} />
          <stop offset="100%" stopColor={v.accentDark} />
        </linearGradient>
      </defs>

      <rect width="320" height="220" fill={frameBg} />
      <rect x="0" y="176" width="320" height="44" fill="#1c1b18" opacity="0.04" />
      <ellipse cx="160" cy="184" rx="64" ry="9" fill="#1c1b18" opacity="0.16" />

      {v.shape === "pouch" && (
        <g>
          <path d="M114 48H206L215 170C215 177 210 182 203 182H117C110 182 105 177 105 170L114 48Z" fill={`url(#${gradId})`} />
          <path d="M122 52L116 174" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="6" strokeLinecap="round" />
          <rect x="136" y="36" width="48" height="14" rx="5" fill={v.secondary} />
          <rect x="122" y="88" width="76" height="56" rx="10" fill="#fcfbf9" opacity="0.96" />
          <rect x="134" y="102" width="52" height="7" rx="3.5" fill={v.accent} />
          <rect x="142" y="116" width="36" height="5" rx="2.5" fill={v.secondary} />
          <rect x="148" y="128" width="24" height="4" rx="2" fill="#1c1b18" opacity="0.15" />
        </g>
      )}

      {v.shape === "sack" && (
        <g>
          <path d="M118 46H202L214 166C215 176 208 182 198 182H122C112 182 105 176 106 166L118 46Z" fill={`url(#${gradId})`} />
          <path d="M116 46L134 33H186L204 46Z" fill={v.secondary} />
          <path d="M124 54L118 172" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="6" strokeLinecap="round" />
          <circle cx="160" cy="116" r="31" fill="#fcfbf9" opacity="0.96" />
          <path d="M160 97C168 107 168 124 160 135C152 124 152 107 160 97Z" fill={v.accent} />
        </g>
      )}

      {v.shape === "tin" && (
        <g>
          <rect x="92" y="74" width="136" height="106" rx="14" fill={`url(#${gradId})`} />
          <rect x="86" y="60" width="148" height="22" rx="9" fill={v.secondary} />
          <rect x="102" y="88" width="8" height="80" rx="4" fill="#ffffff" opacity="0.16" />
          <circle cx="160" cy="130" r="29" fill="#fcfbf9" opacity="0.96" />
          <circle cx="160" cy="130" r="17" fill={v.secondary} />
          <circle cx="154" cy="126" r="2.5" fill={v.accentDark} />
          <circle cx="166" cy="128" r="2.5" fill={v.accentDark} />
          <circle cx="159" cy="136" r="2.5" fill={v.accentDark} />
        </g>
      )}

      {v.shape === "box" && (
        <g>
          <rect x="106" y="40" width="108" height="142" rx="10" fill={`url(#${gradId})`} />
          <rect x="112" y="48" width="8" height="126" rx="4" fill="#ffffff" opacity="0.16" />
          <rect x="122" y="60" width="76" height="72" rx="8" fill="#fcfbf9" opacity="0.96" />
          <circle cx="160" cy="96" r="21" fill={v.secondary} />
          <rect x="132" y="146" width="56" height="8" rx="4" fill={v.secondary} />
        </g>
      )}

      {v.shape === "jar" && (
        <g>
          <rect x="114" y="64" width="92" height="118" rx="22" fill={`url(#${gradId})`} />
          <rect x="124" y="44" width="72" height="22" rx="7" fill={v.secondary} />
          <rect x="124" y="96" width="72" height="52" rx="8" fill="#fcfbf9" opacity="0.96" />
          <rect x="138" y="112" width="44" height="7" rx="3.5" fill={v.accent} />
          <rect x="144" y="126" width="32" height="5" rx="2.5" fill={v.secondary} />
        </g>
      )}

      {v.shape === "carton" && (
        <g>
          <polygon points="118,66 160,36 202,66" fill={v.secondary} />
          <rect x="118" y="66" width="84" height="116" rx="8" fill={`url(#${gradId})`} />
          <rect x="126" y="72" width="6" height="102" rx="3" fill="#ffffff" opacity="0.18" />
          <rect x="130" y="92" width="60" height="58" rx="8" fill="#fcfbf9" opacity="0.96" />
          <path d="M160 104C169 116 172 124 172 130C172 137 166.6 142 160 142C153.4 142 148 137 148 130C148 124 151 116 160 104Z" fill={v.accent} />
        </g>
      )}

      {v.shape === "bottle" && (
        <g>
          <rect x="144" y="32" width="32" height="15" rx="4" fill={v.secondary} />
          <path d="M142 47H178L193 84V172C193 178 188 182 182 182H138C132 182 127 178 127 172V84L142 47Z" fill={`url(#${gradId})`} />
          <rect x="134" y="88" width="6" height="84" rx="3" fill="#ffffff" opacity="0.18" />
          <rect x="127" y="100" width="66" height="48" fill="#fcfbf9" opacity="0.96" />
          <rect x="140" y="114" width="40" height="7" rx="3.5" fill={v.accent} />
          <rect x="146" y="128" width="28" height="5" rx="2.5" fill={v.secondary} />
        </g>
      )}

      {v.shape === "jug" && (
        <g>
          <rect x="140" y="34" width="34" height="15" rx="4" fill={v.secondary} />
          <path d="M126 50H188C202 50 212 62 212 78V172C212 178 207 182 201 182H119C113 182 108 178 108 172V72C108 60 116 50 126 50Z" fill={`url(#${gradId})`} />
          <rect x="180" y="72" width="18" height="42" rx="9" fill={frameBg} />
          <rect x="118" y="104" width="54" height="52" rx="8" fill="#fcfbf9" opacity="0.96" />
          <circle cx="145" cy="130" r="14" fill={v.secondary} />
        </g>
      )}

      {v.shape === "tissue" && (
        <g>
          <path d="M140 84C144 54 156 46 164 60C172 46 184 56 186 84Z" fill="#fcfbf9" />
          <rect x="86" y="84" width="148" height="96" rx="14" fill={`url(#${gradId})`} />
          <rect x="134" y="84" width="52" height="10" rx="5" fill={v.secondary} />
          <rect x="112" y="114" width="96" height="40" rx="8" fill="#fcfbf9" opacity="0.96" />
          <rect x="128" y="128" width="64" height="7" rx="3.5" fill={v.accent} />
        </g>
      )}

      {!compact && (
        <>
          <rect x="16" y="178" width="64" height="24" rx="12" fill="#fcfbf9" opacity="0.92" />
          <text x="48" y="194" textAnchor="middle" fill="#1c1b18" fontSize="10" fontWeight="700" letterSpacing="0.8">
            {v.tag}
          </text>
        </>
      )}
    </svg>
  );
}
