import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        skyclub: "#00BFFD",
        electric: "#007FFF",
        blueclub: "#0000FF",
        navyclub: "#003185",
        blueclubLight: "#C3E6F9",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        soft: "0 12px 32px rgba(0, 49, 133, 0.08)",
        hover: "0 20px 44px rgba(0, 49, 133, 0.16)",
      },
      keyframes: {
        "glyph-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(-8deg)" },
          "50%": { transform: "translate3d(0, -22px, 0) rotate(8deg)" },
        },
        "glyph-drift": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(7deg)" },
          "50%": { transform: "translate3d(12px, -16px, 0) rotate(-7deg)" },
        },
      },
      animation: {
        "glyph-float": "glyph-float 9s ease-in-out infinite",
        "glyph-drift": "glyph-drift 12s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
