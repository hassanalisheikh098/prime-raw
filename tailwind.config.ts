import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Prime Raw brand palette (from logo)
        brand: {
          orange: "#BF5630",        // Terracotta — primary accent / CTAs / headings
          "orange-dark": "#9E4526",
          teal: "#5E7A68",          // Sage green — secondary / success accents
          "teal-dark": "#42594B",
          cream: "#F9F7F4",         // Warm off-white — page background
          mist: "#F9F7F4",
          line: "#EBE8E2",          // Faint warm divider
          ink: "#1C2421",           // Charcoal — text / headings (never pure black)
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
