"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface VendorFlowLogoProps {
  className?: string;
  showText?: boolean;
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
}

export function VendorFlowLogo({
  className,
  showText = true,
  tone = "dark",
  size = "md",
}: VendorFlowLogoProps) {
  const iconSize = size === "sm" ? 24 : size === "lg" ? 36 : 28;
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={tone === "dark" ? "#14213D" : "#FFFFFF"}
        />
        {/* Three interlocking flow bars representing suppliers, documents & decisions */}
        <path
          d="M9 13.5C9 12.12 10.12 11 11.5 11H19.5C20.88 11 22 12.12 22 13.5C22 14.88 20.88 16 19.5 16H11.5C10.12 16 9 14.88 9 13.5Z"
          fill="#16B8A6"
        />
        <path
          d="M12.5 18.5C12.5 17.12 13.62 16 15 16H24.5C25.88 16 27 17.12 27 18.5C27 19.88 25.88 21 24.5 21H15C13.62 21 12.5 19.88 12.5 18.5Z"
          fill="#625BFF"
          fillOpacity="0.92"
        />
        <path
          d="M11 23.5C11 22.12 12.12 21 13.5 21H20.5C21.88 21 23 22.12 23 23.5C23 24.88 21.88 26 20.5 26H13.5C12.12 26 11 24.88 11 23.5Z"
          fill={tone === "dark" ? "#FFFFFF" : "#14213D"}
          fillOpacity="0.92"
        />
      </svg>
      {showText && (
        <span
          className={cn(
            "font-semibold tracking-tight leading-none",
            textSize,
            tone === "dark" ? "text-navy" : "text-white"
          )}
        >
          Vendor<span className={tone === "dark" ? "text-brand" : "text-teal-300"}>Flow</span>
        </span>
      )}
    </span>
  );
}
