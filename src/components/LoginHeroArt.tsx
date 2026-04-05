/** Line-art style hero (inspired by logistics / insurance landing refs), adapted for medical cold chain. */
export function LoginHeroArt() {
  return (
    <div className="login-hero-art" aria-hidden>
      <svg className="login-hero-svg" viewBox="0 0 520 420" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M40 200 Q 120 120 200 180 T 360 160 T 480 200"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 8"
          opacity="0.35"
        />
        <path
          d="M60 280 Q 180 220 280 260 T 460 240"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 8"
          opacity="0.25"
        />
        {/* Truck + cold chain */}
        <g transform="translate(72 228)" stroke="currentColor" strokeWidth="2" fill="none">
          <rect x="4" y="18" width="56" height="32" rx="3" />
          <path d="M60 34h20l8 16H60z" />
          <circle cx="22" cy="54" r="7" fill="#f8fafc" />
          <circle cx="74" cy="54" r="7" fill="#f8fafc" />
          <path d="M12 26h16v12H12z" opacity="0.4" />
        </g>
        <g transform="translate(72 228)" className="login-hero-pulse">
          <path
            d="M-4 8c4-8 12-8 16 0"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            opacity="0.5"
          />
          <path
            d="M4 4c4-6 12-6 16 0"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            opacity="0.35"
          />
        </g>
        {/* Medical cross building */}
        <g transform="translate(300 200)" stroke="currentColor" strokeWidth="2" fill="none">
          <rect x="0" y="20" width="64" height="72" rx="4" />
          <path d="M28 36h8v16h16v8H36v16h-8V60H12v-8h16z" fill="currentColor" opacity="0.15" />
        </g>
        {/* Thermometer */}
        <g transform="translate(200 96)" stroke="currentColor" strokeWidth="2" fill="none">
          <path d="M24 8v52a12 12 0 1 1-8 0V8a4 4 0 0 1 8 0z" />
          <path d="M20 48v12" strokeLinecap="round" opacity="0.5" />
        </g>
        {/* Shield check — trust */}
        <g transform="translate(220 248)" stroke="currentColor" strokeWidth="2" fill="none">
          <path
            d="M40 6 L72 18v28c0 24-16 44-32 52C24 90 8 70 8 46V18z"
            fill="currentColor"
            fillOpacity="0.06"
          />
          <path d="M26 46l10 10 20-22" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {/* Plane */}
        <g transform="translate(360 72)" stroke="currentColor" strokeWidth="1.8" fill="none" opacity="0.7">
          <path d="M8 28 L48 20 L56 24 L32 32 L40 40 L24 36 L8 44z" />
        </g>
        {/* Ship silhouette */}
        <g transform="translate(320 300)" stroke="currentColor" strokeWidth="1.6" fill="none" opacity="0.55">
          <path d="M8 36 L100 36 L92 20 H20z" />
          <rect x="28" y="8" width="14" height="12" rx="1" />
          <rect x="48" y="4" width="14" height="16" rx="1" />
        </g>
      </svg>
    </div>
  )
}
