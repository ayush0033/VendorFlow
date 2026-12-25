import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#14213D",
          50: "#EEF1F7",
          100: "#D5DCEB",
          200: "#AAB8D5",
          300: "#7F93BF",
          400: "#546FA9",
          500: "#2F4A85",
          600: "#1F3360",
          700: "#14213D",
          800: "#0E172B",
          900: "#080E1B",
        },
        brand: {
          DEFAULT: "#625BFF",
          50: "#F0EFFF",
          100: "#E1DFFF",
          200: "#C3BFFF",
          300: "#A49EFF",
          400: "#857CFF",
          500: "#625BFF",
          600: "#4A42EB",
          700: "#3730C4",
          800: "#272294",
          900: "#1B1868",
        },
        teal: {
          DEFAULT: "#16B8A6",
          50: "#ECFCFA",
          100: "#D1F7F2",
          200: "#A4EFE5",
          300: "#6CE2D3",
          400: "#35CEBB",
          500: "#16B8A6",
          600: "#0F9485",
          700: "#0E7469",
          800: "#105C54",
          900: "#114B46",
        },
        canvas: "#F7F8FC",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#172033",
          muted: "#727B8D",
          subtle: "#9AA3B2",
        },
        line: {
          DEFAULT: "#E6E9F0",
          strong: "#D2D7E2",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(20, 33, 61, 0.04)",
        card: "0 1px 3px rgba(20, 33, 61, 0.05), 0 1px 2px rgba(20, 33, 61, 0.03)",
        elevated: "0 8px 24px -4px rgba(20, 33, 61, 0.08), 0 2px 6px -1px rgba(20, 33, 61, 0.04)",
        modal: "0 20px 50px -12px rgba(20, 33, 61, 0.2)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      animation: {
        "pulse-soft": "pulseSoft 2.4s ease-in-out infinite",
      },
      keyframes: {
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
