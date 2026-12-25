import React from "react";
import { Coffee, ExternalLink } from "lucide-react";
import { BUY_ME_A_COFFEE_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface BuyMeACoffeeProps {
  variant?: "button" | "card" | "compact";
  className?: string;
}

export function BuyMeACoffee({ variant = "button", className }: BuyMeACoffeeProps) {
  if (variant === "compact") {
    return (
      <a
        href={BUY_ME_A_COFFEE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100",
          className
        )}
      >
        <Coffee className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        <span>Support VendorFlow ☕</span>
      </a>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-subtle",
          className
        )}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFDD00]/25 border border-[#FFDD00]/50">
            {/* Official-style Buy Me a Coffee cup mark */}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z"
                fill="#FFDD00"
                stroke="#14213D"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <path
                d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"
                stroke="#14213D"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <path d="M8.5 5.5c0-1 1-1.5 1-2.5M12.5 5.5c0-1 1-1.5 1-2.5" stroke="#14213D" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Enjoying VendorFlow?
            </h3>
            <p className="mt-0.5 text-sm text-ink-muted">
              Help support independent open-source development. No subscriptions, no paywalls.
            </p>
          </div>
        </div>
        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#FFDD00] px-5 py-2.5 text-sm font-semibold text-[#14213D] shadow-subtle transition-all hover:bg-[#f5d400] hover:shadow-card"
        >
          <span>Support VendorFlow ☕</span>
          <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <a
      href={BUY_ME_A_COFFEE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-[#FFDD00] px-5 py-2.5 text-sm font-semibold text-[#14213D] shadow-subtle transition-all hover:bg-[#f5d400] hover:shadow-card",
        className
      )}
    >
      <Coffee className="h-4 w-4" aria-hidden="true" />
      <span>Support VendorFlow ☕</span>
    </a>
  );
}
