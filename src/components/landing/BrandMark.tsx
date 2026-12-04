export default function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-mark">
      <span className="brand-mark__shield" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none" role="img" aria-label="">
          <defs>
            <linearGradient id="shield-gradient" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="55%" stopColor="#065F46" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="gold-gradient" x1="16" y1="12" x2="48" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path d="M32 4 10 13v17c0 14.5 9.4 26.2 22 30 12.6-3.8 22-15.5 22-30V13L32 4Z" fill="url(#shield-gradient)" stroke="url(#gold-gradient)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M18 44h7v-6h7v-6h7v12H18Z" fill="url(#gold-gradient)" opacity="0.92" />
          <g className="brand-mark__rocket">
            <path className="brand-mark__exhaust" d="m32 33-2.5 6 2.5-1.8 2.5 1.8-2.5-6Z" fill="#FDE68A" />
            <path d="M32 13s5 6 5 13.5c0 3-1.5 5.5-1.5 5.5h-7S27 29.5 27 26.5C27 19 32 13 32 13Z" fill="url(#gold-gradient)" />
            <path d="m27 27-3.5 4.5H28L27 27Zm10 0 3.5 4.5H36l1-4.5Z" fill="#F59E0B" />
            <circle cx="32" cy="23" r="2.2" fill="#0F172A" />
          </g>
        </svg>
      </span>
      {!compact && (
        <span className="brand-mark__text">
          <span>90 Langkah Lolos</span>
          <small>CPNS 2026</small>
        </span>
      )}
    </span>
  );
}
