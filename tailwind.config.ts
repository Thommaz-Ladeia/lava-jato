import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.ts"],
  theme: {
    extend: {
      colors: {
        // Paleta do app: vermelho, preto e branco, com cinzas neutros de apoio.
        tinta: "#141414",
        nevoa: "#5C5C5C",
        vermelho: { DEFAULT: "#D0111B", escuro: "#A30D15", claro: "#FDE8E9" },
        cinza: { DEFAULT: "#F2F2F2", escuro: "#E0E0E0" },
        linha: "#D9D9D9",
      },
      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        placa: ["var(--font-barlow-condensed)", "Arial Narrow", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
