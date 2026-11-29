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
        floof: {
          cream: "#FFF1D2",
          ivory: "#FFF8E8",
          paper: "#FFFDF7",
          red: "#E94B35",
          orange: "#F28C28",
          blue: "#3155A6",
          brown: "#38241E",
          pink: "#F4B9B1",
          plum: "#4E1234",
          plumDeep: "#360A23",
          yellow: "#F8C324",
          lavender: "#D6B4DF",
          mint: "#8ED1B2",
        },
      },
      fontFamily: {
        display: ["'Shrikhand'", "'Fraunces'", "Georgia", "serif"],
        editorial: ["'Fraunces'", "Georgia", "serif"],
        sans: ["'Plus Jakarta Sans'", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'Space Mono'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        retro: "5px 5px 0px #38241E",
        "retro-sm": "3px 3px 0px #38241E",
        "retro-lg": "8px 8px 0px #38241E",
        "retro-plum": "6px 6px 0px #4E1234",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
    },
  },
  plugins: [],
};

export default config;
