export default function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-mark">
      <span className="brand-mark__shield" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-pejuang-cpns.png" alt="" width={64} height={64} />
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
