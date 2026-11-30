import { useId } from "react";

/** Italic serif M with a cyan dot, as in ".montra", on an Elysium navy tile. Same art as public/icon.svg. */
const M_PATH = "M25.90-1Q25.40-1 25-1.30Q24.60-1.60 24.60-2.60L23.60-63.60Q23.60-64.30 23.15-64.30Q22.70-64.30 22.50-63.70L7.80-8.60Q7.10-5.80 7.75-4.35Q8.40-2.90 10.80-2.50L12-2.30Q13.20-2.20 13.20-1.20Q13.20 0 11.30 0L-2.80 0Q-4.30 0-4.30-1Q-4.30-2.10-2.70-2.30L-1.30-2.50Q1.40-2.90 2.70-4.35Q4-5.80 4.70-8.60L19.80-65.40Q20.30-67.50 19.80-68.20Q19.30-68.90 17.10-69.30L15.40-69.60Q13.80-69.90 13.80-70.90Q13.80-72 15.60-72L27.60-72Q30.50-72 30.50-69L31.10-19.30Q31.10-18.60 31.55-18.55Q32-18.50 32.30-19.10L56.50-69.50Q57.70-72 60.30-72L72.40-72Q73.60-72 73.60-71Q73.60-70 71.90-69.70L69.50-69.30Q67.30-68.90 66.50-68.20Q65.70-67.50 65.20-65.40L53.60-6.60Q53.20-4.50 53.65-3.80Q54.10-3.10 56.10-2.70L57.80-2.40Q58.80-2.30 59.10-1.95Q59.40-1.60 59.40-1.20Q59.40 0 57.60 0L39.80 0Q38.40 0 38.40-1Q38.40-2 40-2.30L42.40-2.70Q44.60-3.10 45.45-3.80Q46.30-4.50 46.70-6.60L58-63.30Q58.20-64 57.70-64.15Q57.20-64.30 56.90-63.70L27.70-2.60Q27.30-1.60 26.85-1.30Q26.40-1 25.90-1";

export function LogoMark({ size = 30 }: { size?: number }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0e3a45" />
          <stop offset="1" stopColor="#04181c" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill={`url(#${id})`} />
      <rect x=".75" y=".75" width="62.5" height="62.5" rx="16.25" fill="none" stroke="#6fcde8" strokeOpacity=".35" strokeWidth="1.5" />
      <path transform="translate(10.87 48.5) scale(0.4583)" d={M_PATH} fill="#fff" />
      <circle cx="51.85" cy="44.25" r="4.25" fill="#34b7dd" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="display text-[23px] leading-none">
        Montra<span className="display-i">ID</span>
      </span>
    </span>
  );
}
