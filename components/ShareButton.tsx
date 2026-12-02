"use client";

import { useState } from "react";
import { Icon } from "./Icon";

/**
 * Shares a link to a phone or shop. On a phone this opens the normal share
 * menu (WhatsApp, Facebook and so on). Elsewhere it copies the link.
 * Sharing is public advertising; buyer and seller chat still stays in the app.
 */
export function ShareButton({
  title,
  text,
  path,
  className = "",
  label = "Share",
}: {
  title: string;
  text: string;
  path: string;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The person closed the share menu. Nothing to do.
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Share ${title}`}
      className={`inline-flex items-center justify-center gap-1.5 text-sm font-semibold ${className}`}
    >
      <Icon name={copied ? "check" : "share"} className="h-5 w-5" />
      {copied ? "Link copied" : label}
    </button>
  );
}
