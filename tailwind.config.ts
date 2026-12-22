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
    },
  },
  plugins: [],
};

export default config;
