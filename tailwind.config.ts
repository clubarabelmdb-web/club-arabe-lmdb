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
        "arabic-flow": {
          to: { transform: "translateY(-50%)" },
        },
      },
      animation: {
        "arabic-flow-slow": "arabic-flow 32s linear infinite",
        "arabic-flow-medium": "arabic-flow 25s linear infinite",
        "arabic-flow-fast": "arabic-flow 19s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
