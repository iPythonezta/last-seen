import type { ReactNode } from "react";

/** Header icons: one outline style (24px grid, 1.8 stroke, round ends) so every button matches. */
function Line({ size = 22, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export const SearchIcon = () => (
  <Line><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Line>
);

export const SoundIcon = ({ on }: { on: boolean }) => (
  <Line>
    <path d="M11 5 6.5 9H3.5v6h3L11 19z" />
    {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
  </Line>
);

export const ShareIcon = () => (
  <Line>
    <circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" />
    <path d="m8.2 13.2 7.6 4.1M15.8 6.7l-7.6 4.1" />
  </Line>
);

export const MoreIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
    <circle cx="12" cy="5.5" r="1.7" fill="currentColor" /><circle cx="12" cy="12" r="1.7" fill="currentColor" /><circle cx="12" cy="18.5" r="1.7" fill="currentColor" />
  </svg>
);

export const SkipIcon = ({ size = 18 }: { size?: number }) => (
  <Line size={size}><path d="M5 5.5v13l9-6.5z" /><path d="M18.5 5.5v13" /></Line>
);

export const MoonIcon = () => (
  <Line><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></Line>
);

export const SunIcon = () => (
  <Line>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Line>
);
