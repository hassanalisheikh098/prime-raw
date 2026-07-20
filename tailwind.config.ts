import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Prime Raw brand palette (from logo)
        brand: {
          orange: "#D2542F",
          "orange-dark": "#B8451F",
          teal: "#2A9C8B",
          "teal-dark": "#1F7E70",
          cream: "#FFF9F5",
          ink: "#2B2B2B",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
