export function LogoMark({ size = 30 }: { size?: number }) {
  // A rounded tile holding an "M" made of two peaks and a tag dot.
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <path d="M7 22.5V11l5.2 6.6L17.4 11v11.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.2" cy="20.6" r="2.4" fill="var(--accent)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">
        Montra<span className="text-brand">ID</span>
      </span>
    </span>
  );
}
