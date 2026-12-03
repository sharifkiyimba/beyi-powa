import { formatUGX } from "@/lib/format";

/**
 * The price, shown as a yellow shop tag. Price is the heart of this app, so it is the one
 * loud thing on every phone card and phone page.
 */
export function PriceTag({
  amount,
  size = "sm",
  className = "",
  swing = false,
}: {
  amount: number;
  size?: "sm" | "lg";
  className?: string;
  swing?: boolean;
}) {
  const big = size === "lg";
  // The hole is placed inside the tag, so the tag must be a positioned box (unless the caller already made it absolute).
  const position = /\babsolute\b/.test(className) ? "" : "relative";
  const number = formatUGX(amount).replace(/^UGX\s*/, "");
  return (
    <span
      className={`price-tag ${position} inline-flex items-baseline gap-1 bg-signal font-display font-extrabold text-deep ${
        big ? "py-2 pl-7 pr-4 text-2xl" : "py-1 pl-5 pr-2.5 text-[15px]"
      } ${swing ? "tag-swing" : ""} ${className}`}
    >
      <span aria-hidden="true" className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-deep/80 ${big ? "left-3 h-2.5 w-2.5" : "left-2 h-1.5 w-1.5"}`} />
      <span className={`font-bold ${big ? "text-xs" : "text-[10px]"}`}>UGX</span>
      <span>{number}</span>
    </span>
  );
}
