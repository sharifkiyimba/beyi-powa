import { APP_NAME } from "@/lib/config";

/** The BEYI POWA mark: a price tag on green. Used in the header, welcome screen and app icon. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={APP_NAME}>
      <rect width="48" height="48" rx="11" fill="#14543f" />
      <path d="M14 13h22a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H14L7 24z" fill="#ffc72c" />
      <circle cx="15" cy="24" r="2.6" fill="#14543f" />
      <path d="M22 28l3.2 3.2L32 22.5" fill="none" stroke="#0a2e25" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className = "text-lg", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={`font-display font-extrabold tracking-tight ${tone === "light" ? "text-white" : "text-blue-700"} ${className}`}>
      {APP_NAME}
    </span>
  );
}
