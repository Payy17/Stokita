export function RescueBag3D({ className = "w-64 h-64" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-label="Tas bakery Stokita 3D">
      <defs>
        <linearGradient id="bagFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#14b882" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id="bagSide" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#043326" />
        </linearGradient>
        <linearGradient id="croissantGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="bunGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="55%" stopColor="#fdba74" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#064e3b" floodOpacity="0.24" />
        </filter>
      </defs>

      <ellipse cx="130" cy="226" rx="76" ry="14" fill="#064e3b" opacity="0.12" />

      <g filter="url(#softShadow)">
        <path
          d="M90 82C90 50 108 38 130 38C152 38 170 50 170 82"
          fill="none"
          stroke="#064e3b"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <path
          d="M72 90C68 72 86 58 102 62C116 66 122 80 118 94Z"
          fill="url(#croissantGrad)"
        />
        <ellipse cx="144" cy="78" rx="28" ry="20" fill="url(#bunGrad)" />
        <ellipse cx="138" cy="70" rx="12" ry="6" fill="#fff7ed" opacity="0.65" />
        <circle cx="176" cy="82" r="16" fill="#86efac" />
        <circle cx="172" cy="76" r="7" fill="#dcfce7" opacity="0.7" />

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
          stroke="#a7f3d0"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.65"
        />

        <circle cx="124" cy="148" r="28" fill="#ffffff" opacity="0.18" />
        <path
          d="M104 146C104 134 115 127 124 134C133 127 144 134 144 146C144 159 124 170 124 170C124 170 104 159 104 146Z"
          fill="#fffdf8"
          opacity="0.95"
        />
        <text
          x="124"
          y="192"
          textAnchor="middle"
          fill="#ecfdf5"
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

export function BreadBasket3D({ className = "w-44 h-44" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Keranjang roti hangat 3D">
      <defs>
        <linearGradient id="basketBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="loafGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="60%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <filter id="basketShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#92400e" floodOpacity="0.2" />
        </filter>
      </defs>

      <ellipse cx="100" cy="166" rx="64" ry="12" fill="#064e3b" opacity="0.1" />
      <g filter="url(#basketShadow)">
        <ellipse cx="78" cy="90" rx="34" ry="26" transform="rotate(-18 78 90)" fill="url(#loafGrad)" />
        <ellipse cx="70" cy="80" rx="14" ry="6" transform="rotate(-18 70 80)" fill="#fff7ed" opacity="0.6" />
        <path
          d="M104 98C104 72 132 62 150 76C162 86 160 106 144 114H108Z"
          fill="url(#basketBody)"
        />
        <ellipse cx="128" cy="82" rx="12" ry="6" transform="rotate(14 128 82)" fill="#fef9c3" opacity="0.7" />
        <path
          d="M36 106Q36 96 48 96H152Q164 96 164 106L150 152Q146 164 134 164H66Q54 164 50 152Z"
          fill="url(#basketBody)"
        />
        <rect x="42" y="102" width="116" height="14" rx="7" fill="#fef3c7" />
        <path d="M62 126H138M68 142H132" stroke="#b45309" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
      </g>
    </svg>
  );
}

export function StockBox3D({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="boxTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="boxLeft" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id="boxRight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <polygon points="32,8 54,20 32,32 10,20" fill="url(#boxTop)" />
      <polygon points="10,20 32,32 32,56 10,44" fill="url(#boxLeft)" />
      <polygon points="54,20 32,32 32,56 54,44" fill="url(#boxRight)" />
      <path d="M22 14L42 26" stroke="#ecfdf5" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function MiniCoin3D({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="coinFace" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="34" r="22" fill="#b45309" />
      <circle cx="32" cy="30" r="22" fill="url(#coinFace)" />
      <circle cx="32" cy="30" r="15" fill="none" stroke="#fef9c3" strokeWidth="2.5" opacity="0.8" />
      <path d="M24 31L30 37L41 24" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MiniFlame3D({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="flameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>
      <path
        d="M34 8C34 20 20 24 20 38C20 48 26 56 34 56C44 56 50 48 50 38C50 28 42 22 40 16C38 22 36 22 34 8Z"
        fill="url(#flameGrad)"
      />
      <path
        d="M33 30C33 36 28 38 28 44C28 48 31 51 35 51C39 51 42 48 42 44C42 38 37 36 33 30Z"
        fill="#fef08a"
      />
    </svg>
  );
}
