import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        marigold: {
          50: "#FFFBEB",
          100: "#FEF3C7",
          200: "#FDE68A",
          300: "#FCD34D",
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706",
          700: "#B45309",
          800: "#92400E",
          900: "#78350F",
        },
        trust: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
        },
        alert: {
          50: "#FEF2F2",
          100: "#FEE2E2",
          200: "#FECACA",
          500: "#EF4444",
          600: "#DC2626",
          700: "#B91C1C",
        },
        indigo: {
          950: "#0A0E1A",
          900: "#111827",
          850: "#131A2D",
          800: "#1E293B",
        },
        parchment: {
          50: "#FFFFFF",
          100: "#FAF7F2",
          200: "#F3EFE6",
          300: "#E8E2D5",
        }
      },
      boxShadow: {
        "neo-sm": "2px 2px 0px 0px #111827",
        "neo": "4px 4px 0px 0px #111827",
        "neo-lg": "6px 6px 0px 0px #111827",
        "neo-xl": "8px 8px 0px 0px #111827",
        "neo-dark-sm": "2px 2px 0px 0px #F8FAFC",
        "neo-dark": "4px 4px 0px 0px #F8FAFC",
        "neo-dark-lg": "6px 6px 0px 0px #F8FAFC",
        "neo-marigold": "4px 4px 0px 0px #D97706",
        "neo-trust": "4px 4px 0px 0px #059669",
        "neo-alert": "4px 4px 0px 0px #DC2626",
      },
      borderWidth: {
        "neo": "2.5px",
        "neo-thick": "3.5px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        heading: ["var(--font-heading)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      keyframes: {
        pulseRing: {
          "0%": { transform: "scale(0.95)", opacity: "0.8" },
          "50%": { transform: "scale(1.05)", opacity: "0.4" },
          "100%": { transform: "scale(0.95)", opacity: "0.8" },
        },
        radarSweep: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "pulse-ring": "pulseRing 3s ease-in-out infinite",
        "radar-sweep": "radarSweep 8s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
