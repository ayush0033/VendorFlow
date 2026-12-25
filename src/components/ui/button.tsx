"use client";

import React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "brand" | "secondary" | "ghost" | "danger" | "outline";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-navy text-white hover:bg-navy-600 shadow-subtle active:scale-[0.99]",
  brand: "bg-brand text-white hover:bg-brand-600 shadow-subtle active:scale-[0.99]",
  secondary: "bg-slate-100 text-ink hover:bg-slate-200/80",
  outline: "bg-surface text-ink border border-line hover:bg-slate-50 hover:border-line-strong",
  ghost: "bg-transparent text-ink-muted hover:text-ink hover:bg-slate-100/80",
  danger: "bg-rose-600 text-white hover:bg-rose-700 shadow-subtle",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-9.5 py-2 px-4 text-sm gap-2",
  lg: "h-11 px-6 text-sm gap-2",
  icon: "h-9 w-9 p-0 justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", pill = true, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
          pill ? "rounded-full" : "rounded-lg",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
