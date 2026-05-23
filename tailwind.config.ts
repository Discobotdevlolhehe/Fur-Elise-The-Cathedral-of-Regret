import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Victorian parchment palette
        parchment: {
          50:  "#fdf8f0",
          100: "#f9edd8",
          200: "#f2d9b0",
          300: "#e8c07e",
          400: "#d9a24e",
          500: "#c4852d",
          600: "#a06820",
          700: "#7d4f18",
          800: "#5c3912",
          900: "#3d250c",
        },
        ink: {
          50:  "#f0ede8",
          100: "#d8d0c4",
          200: "#b8ac9a",
          300: "#917f6b",
          400: "#6b5a44",
          500: "#4a3c2a",
          600: "#352a1c",
          700: "#221a10",
          800: "#130e07",
          900: "#080503",
        },
        crimson: {
          DEFAULT: "#8b1a1a",
          light: "#c4372a",
          dark: "#5c0f0f",
        },
        gold: {
          DEFAULT: "#c9a84c",
          light: "#e8cc80",
          dark: "#8b6914",
          muted: "#a08040",
        },
        ash: {
          DEFAULT: "#2a2520",
          light: "#3d3830",
          dark: "#141210",
        },
        candle: {
          flame: "#ffb347",
          glow:  "#ff8c00",
          halo:  "rgba(255,180,60,0.12)",
        },
      },
      fontFamily: {
        // Loaded via Google Fonts in layout
        display: ["'IM Fell English'", "Georgia", "serif"],
        body:    ["'Cormorant Garamond'", "Garamond", "Georgia", "serif"],
        cursive: ["'UnifrakturMaguntia'", "cursive"],
        mono:    ["'Courier Prime'", "Courier New", "monospace"],
      },
      fontSize: {
        "2xs": ["0.65rem",  { lineHeight: "1rem" }],
        xs:    ["0.75rem",  { lineHeight: "1.125rem" }],
        sm:    ["0.875rem", { lineHeight: "1.375rem" }],
        base:  ["1rem",     { lineHeight: "1.75rem" }],
        lg:    ["1.125rem", { lineHeight: "1.875rem" }],
        xl:    ["1.25rem",  { lineHeight: "2rem" }],
        "2xl": ["1.5rem",   { lineHeight: "2.25rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.5rem" }],
        "4xl": ["2.25rem",  { lineHeight: "2.75rem" }],
        "5xl": ["3rem",     { lineHeight: "1.2" }],
        "6xl": ["3.75rem",  { lineHeight: "1.1" }],
        "7xl": ["4.5rem",   { lineHeight: "1.05" }],
        "8xl": ["6rem",     { lineHeight: "1" }],
        "9xl": ["8rem",     { lineHeight: "1" }],
      },
      spacing: {
        "scene": "100vh",
        "half-scene": "50vh",
      },
      animation: {
        "candle-flicker": "candleFlicker 3s ease-in-out infinite",
        "ink-spread":     "inkSpread 2s ease-out forwards",
        "dust-float":     "dustFloat 8s ease-in-out infinite",
        "vignette-pulse": "vignettePulse 4s ease-in-out infinite",
        "fade-in-slow":   "fadeIn 2s ease-out forwards",
        "text-reveal":    "textReveal 1.5s cubic-bezier(0.22, 1, 0.36, 1) forwards",
      },
      keyframes: {
        candleFlicker: {
          "0%, 100%": { opacity: "0.9",  transform: "scaleY(1) translateX(0)" },
          "25%":      { opacity: "0.75", transform: "scaleY(0.95) translateX(-1px)" },
          "50%":      { opacity: "1",    transform: "scaleY(1.02) translateX(1px)" },
          "75%":      { opacity: "0.85", transform: "scaleY(0.98) translateX(-0.5px)" },
        },
        inkSpread: {
          "0%":   { clipPath: "inset(0 100% 0 0)" },
          "100%": { clipPath: "inset(0 0% 0 0)" },
        },
        dustFloat: {
          "0%, 100%": { transform: "translateY(0) translateX(0) rotate(0deg)",   opacity: "0.3" },
          "33%":      { transform: "translateY(-20px) translateX(8px) rotate(120deg)", opacity: "0.6" },
          "66%":      { transform: "translateY(10px) translateX(-5px) rotate(240deg)", opacity: "0.2" },
        },
        vignettePulse: {
          "0%, 100%": { opacity: "0.7" },
          "50%":      { opacity: "0.9" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        textReveal: {
          "0%":   { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)",    opacity: "1" },
        },
      },
      backgroundImage: {
        "parchment-texture": "url('/assets/parchment.png')",
        "vignette": "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.85) 100%)",
        "candle-radial": "radial-gradient(ellipse at 50% 30%, rgba(255,180,60,0.15) 0%, transparent 70%)",
      },
      boxShadow: {
        "parchment": "0 4px 32px rgba(0,0,0,0.6), inset 0 0 80px rgba(0,0,0,0.2)",
        "candle":    "0 0 60px 20px rgba(255,160,50,0.08)",
        "letter":    "0 20px 80px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5)",
        "glow-gold": "0 0 30px rgba(201,168,76,0.3)",
      },
      transitionTimingFunction: {
        "cinematic":  "cubic-bezier(0.76, 0, 0.24, 1)",
        "theatrical": "cubic-bezier(0.22, 1, 0.36, 1)",
        "slow-burn":  "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      transitionDuration: {
        "slow":   "800ms",
        "slower": "1200ms",
        "crawl":  "2000ms",
      },
      zIndex: {
        "below":    "-1",
        "base":     "0",
        "elevated": "10",
        "overlay":  "20",
        "modal":    "30",
        "toast":    "40",
        "cursor":   "50",
      },
    },
  },
  plugins: [],
};

export default config;
