interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mipGoldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fae39c" />
          <stop offset="50%" stopColor="#d1a64b" />
          <stop offset="100%" stopColor="#9a6b13" />
        </linearGradient>
        <linearGradient id="mipNavyGrad" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e4569" />
          <stop offset="100%" stopColor="#0d1f36" />
        </linearGradient>
      </defs>

      {/* Outer Faceted Octagonal Sovereign Crest */}
      <path
        d="M32 4L52 12L56 32L47 50L32 60L17 50L8 32L12 12L32 4Z"
        fill="url(#mipNavyGrad)"
        stroke="url(#mipGoldGrad)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Precision Inner Hairline Frame */}
      <path
        d="M32 9L48 15.5L51 31.5L43.5 46.5L32 54.5L20.5 46.5L13 31.5L16 15.5L32 9Z"
        stroke="#d1a64b"
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Digital Intelligence Horizon Arc */}
      <path
        d="M19 36C21.8 42 26.6 45.5 32 45.5C37.4 45.5 42.2 42 45 36"
        stroke="url(#mipGoldGrad)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Twin Architectural Vanguard Wings */}
      <path
        d="M18.5 29L32 18L45.5 29L42 32.5L32 24.5L22 32.5L18.5 29Z"
        fill="url(#mipGoldGrad)"
      />

      {/* Sovereign Compass Diamond Core */}
      <path
        d="M32 25.5L36.5 33L32 40.5L27.5 33L32 25.5Z"
        fill="#fae39c"
      />
      <circle cx="32" cy="33" r="1.8" fill="#142b4a" />
    </svg>
  );
}
